import { Controller, Get, Injectable, Module, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AchievementsService } from '../achievements/achievements.service';

@Injectable()
export class HistoryService {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.trackingSession.findMany({
      where: { userId, status: 'COMPLETED' },
      include: { trek: { select: { slug: true, name: true, state: true, emoji: true, color: true } } },
      orderBy: { endedAt: 'desc' },
      take: 50,
    });
  }
}

@ApiTags('history')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
class HistoryController {
  constructor(private history: HistoryService, private achievements: AchievementsService) {}

  @Get('history')
  list(@CurrentUser() u: { id: string }) {
    return this.history.list(u.id);
  }

  @Get('achievements')
  listAchievements(@CurrentUser() u: { id: string }) {
    return this.achievements.list(u.id);
  }
}

@Module({
  controllers: [HistoryController],
  providers: [HistoryService, AchievementsService],
  exports: [HistoryService, AchievementsService],
})
export class HistoryModule {}
