import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        emergencyContacts: true,
        medicalProfile: true,
        achievements: true,
      },
    });
    if (!user) throw new NotFoundException();
    const { passwordHash, ...rest } = user;
    void passwordHash;
    return rest;
  }
}
