import { Controller, Get, Injectable, Module, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async stats() {
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const [users, treks, activeSessions, openSos, hazards30d, completedSessions30d] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.trek.count({ where: { active: true } }),
      this.prisma.trackingSession.count({ where: { status: 'ACTIVE' } }),
      this.prisma.sosAlert.count({ where: { status: 'ACTIVE' } }),
      this.prisma.hazardReport.count({ where: { createdAt: { gt: since } } }),
      this.prisma.trackingSession.count({ where: { status: 'COMPLETED', endedAt: { gt: since } } }),
    ]);

    const topTreks = await this.prisma.trackingSession.groupBy({
      by: ['trekId'],
      where: { startedAt: { gt: since }, trekId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { trekId: 'desc' } },
      take: 8,
    });
    const trekDetails = await this.prisma.trek.findMany({ where: { id: { in: topTreks.map((t) => t.trekId!).filter(Boolean) } } });

    return {
      users, treks, activeSessions, openSos, hazards30d, completedSessions30d,
      topTreks: topTreks.map((t) => ({
        trek: trekDetails.find((d) => d.id === t.trekId)?.slug || t.trekId,
        trips: t._count._all,
      })),
    };
  }

  searchUsers(q: string) {
    return this.prisma.user.findMany({
      where: { OR: [{ email: { contains: q, mode: 'insensitive' } }, { profile: { name: { contains: q, mode: 'insensitive' } } }] },
      include: { profile: true },
      take: 25,
    });
  }

  setUserActive(id: string, active: boolean) {
    return this.prisma.user.update({ where: { id }, data: { isActive: active } });
  }

  pendingHazards() {
    return this.prisma.hazardReport.findMany({
      where: { verified: false },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { user: { select: { id: true, email: true, profile: { select: { name: true } } } } },
    });
  }

  verifyHazard(id: string, verified: boolean) {
    return this.prisma.hazardReport.update({ where: { id }, data: { verified } });
  }

  recentSosAlerts() {
    return this.prisma.sosAlert.findMany({
      orderBy: { triggeredAt: 'desc' },
      take: 25,
      include: { user: { select: { id: true, email: true, profile: { select: { name: true, phone: true } } } } },
    });
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
class AdminController {
  constructor(private admin: AdminService) {}

  @Get('stats')
  stats() { return this.admin.stats(); }

  @Get('users')
  users(@Query('q') q = '') { return this.admin.searchUsers(q); }

  @Patch('users/:id/active/:flag')
  setActive(@Param('id') id: string, @Param('flag') flag: string) {
    return this.admin.setUserActive(id, flag === 'true');
  }

  @Get('hazards/pending')
  pending() { return this.admin.pendingHazards(); }

  @Patch('hazards/:id/verify/:flag')
  verifyHazard(@Param('id') id: string, @Param('flag') flag: string) {
    return this.admin.verifyHazard(id, flag === 'true');
  }

  @Get('sos/recent')
  sos() { return this.admin.recentSosAlerts(); }
}

@Module({ controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
