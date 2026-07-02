import { Injectable, NotFoundException } from '@nestjs/common';
import { Difficulty, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TreksService {
  constructor(private prisma: PrismaService) {}

  list(opts: { difficulty?: Difficulty; q?: string; state?: string; take?: number; skip?: number }) {
    const where: Prisma.TrekWhereInput = { active: true };
    if (opts.difficulty) where.difficulty = opts.difficulty;
    if (opts.state) where.state = opts.state;
    if (opts.q) {
      where.OR = [
        { name: { contains: opts.q, mode: 'insensitive' } },
        { state: { contains: opts.q, mode: 'insensitive' } },
        { region: { contains: opts.q, mode: 'insensitive' } },
      ];
    }
    return this.prisma.trek.findMany({
      where,
      orderBy: { name: 'asc' },
      take: Math.min(opts.take ?? 50, 100),
      skip: opts.skip ?? 0,
    });
  }

  async bySlug(slug: string) {
    const trek = await this.prisma.trek.findUnique({ where: { slug } });
    if (!trek) throw new NotFoundException('Trek not found');
    return trek;
  }

  async byId(id: string) {
    const trek = await this.prisma.trek.findUnique({ where: { id } });
    if (!trek) throw new NotFoundException('Trek not found');
    return trek;
  }
}
