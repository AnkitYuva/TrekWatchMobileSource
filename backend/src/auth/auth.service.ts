import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { AuthProvider, Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, OAuthDto, RegisterDto } from './dto';
import { FirebaseService } from './firebase.service';

function initialsFromName(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private firebase: FirebaseService,
  ) {}

  private async signTokens(user: User) {
    const accessTtl = Number(process.env.JWT_ACCESS_TTL || 900);
    const refreshTtl = Number(process.env.JWT_REFRESH_TTL || 2592000);

    // Each call gets its own jti so back-to-back signs in the same second
    // never produce identical token strings (which would collide on the
    // RefreshToken.tokenHash unique index).
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role, jti: crypto.randomUUID() },
      { secret: process.env.JWT_ACCESS_SECRET!, expiresIn: accessTtl },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role, jti: crypto.randomUUID() },
      { secret: process.env.JWT_REFRESH_SECRET!, expiresIn: refreshTtl },
    );

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    });

    return { accessToken, refreshToken, expiresIn: accessTtl };
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        provider: AuthProvider.EMAIL,
        profile: {
          create: {
            name: dto.name,
            initials: initialsFromName(dto.name),
            phone: dto.phone,
            bloodGroup: dto.bloodGroup,
          },
        },
      },
      include: { profile: true },
    });

    const tokens = await this.signTokens(user);
    return { user: this.toPublic(user), ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { profile: true },
    });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');
    if (!user.isActive) throw new ForbiddenException('Account disabled');

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const tokens = await this.signTokens(user);
    return { user: this.toPublic(user), ...tokens };
  }

  /**
   * OAuth login.
   * When Firebase Admin is configured, `idToken` is REQUIRED and is verified
   * cryptographically; the email returned by Firebase wins.
   * When Firebase Admin is disabled (dev/demo), we accept the payload as-is.
   */
  async oauth(dto: OAuthDto) {
    let trustedEmail = dto.email;
    let trustedName = dto.name;
    let trustedProviderId = dto.providerId;

    if (this.firebase.isEnabled()) {
      if (!dto.idToken) throw new UnauthorizedException('idToken is required');
      const decoded = await this.firebase.verifyIdToken(dto.idToken);
      if (!decoded) throw new UnauthorizedException('Invalid Firebase ID token');
      if (!decoded.email) throw new UnauthorizedException('ID token missing email');
      trustedEmail = decoded.email;
      trustedName = decoded.name || dto.name || decoded.email.split('@')[0];
      trustedProviderId = decoded.uid;
    }

    let user = await this.prisma.user.findUnique({
      where: { email: trustedEmail },
      include: { profile: true },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: trustedEmail,
          provider: dto.provider,
          providerId: trustedProviderId,
          emailVerified: true,
          profile: {
            create: {
              name: trustedName,
              initials: initialsFromName(trustedName),
              avatarUrl: dto.avatarUrl,
            },
          },
        },
        include: { profile: true },
      });
    } else if (user.provider === AuthProvider.EMAIL) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { provider: dto.provider, providerId: trustedProviderId, emailVerified: true },
        include: { profile: true },
      });
    }

    const tokens = await this.signTokens(user);
    return { user: this.toPublic(user), ...tokens };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET!,
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { profile: true },
    });
    if (!user || !user.isActive) throw new UnauthorizedException();

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    const tokens = await this.signTokens(user);
    return { user: this.toPublic(user), ...tokens };
  }

  async logout(refreshToken: string) {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await this.prisma.refreshToken
      .update({ where: { tokenHash }, data: { revokedAt: new Date() } })
      .catch(() => null);
    return { success: true };
  }

  toPublic(user: User & { profile?: Prisma.ProfileGetPayload<{}> | null }) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      provider: user.provider,
      profile: user.profile
        ? {
            name: user.profile.name,
            initials: user.profile.initials,
            avatarUrl: user.profile.avatarUrl,
            phone: user.profile.phone,
            bloodGroup: user.profile.bloodGroup,
          }
        : null,
    };
  }
}
