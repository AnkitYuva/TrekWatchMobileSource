import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContactDto } from './dto';

@Injectable()
export class EmergencyContactsService {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.emergencyContact.findMany({
      where: { userId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async create(userId: string, dto: CreateContactDto) {
    if (dto.isPrimary) {
      await this.prisma.emergencyContact.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
    }
    return this.prisma.emergencyContact.create({
      data: { ...dto, userId, isPrimary: dto.isPrimary ?? false },
    });
  }

  async remove(userId: string, id: string) {
    const c = await this.prisma.emergencyContact.findUnique({ where: { id } });
    if (!c || c.userId !== userId) throw new NotFoundException();
    return this.prisma.emergencyContact.delete({ where: { id } });
  }
}
