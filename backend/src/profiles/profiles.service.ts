import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto';

@Injectable()
export class ProfilesService {
  constructor(private prisma: PrismaService) {}

  async update(userId: string, dto: UpdateProfileDto) {
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Profile not found');

    return this.prisma.profile.update({
      where: { userId },
      data: {
        name: dto.name ?? profile.name,
        phone: dto.phone ?? profile.phone,
        bloodGroup: dto.bloodGroup ?? profile.bloodGroup,
        bio: dto.bio ?? profile.bio,
        experience: dto.experience ?? profile.experience,
        homeState: dto.homeState ?? profile.homeState,
        initials: dto.name
          ? dto.name
              .split(/\s+/)
              .map((p) => p[0])
              .join('')
              .toUpperCase()
              .slice(0, 2)
          : profile.initials,
      },
    });
  }
}
