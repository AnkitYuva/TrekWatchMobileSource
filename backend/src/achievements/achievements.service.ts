import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface Badge {
  key: string;
  label: string;
  predicate: (s: { totalSessions: number; totalKm: number; maxAltM: number; states: Set<string>; nightsCamped: number }) => boolean;
}

const BADGES: Badge[] = [
  { key: 'FIRST_TREK', label: 'First Trek', predicate: (s) => s.totalSessions >= 1 },
  { key: 'TRAIL_BLAZER', label: 'Trail Blazer (100 km)', predicate: (s) => s.totalKm >= 100 },
  { key: 'CENTURION', label: 'Centurion (500 km)', predicate: (s) => s.totalKm >= 500 },
  { key: 'PEAK_BAGGER', label: 'Peak Bagger (5+ treks)', predicate: (s) => s.totalSessions >= 5 },
  { key: 'HIGH_ALTITUDE', label: 'Above 4,000m', predicate: (s) => s.maxAltM >= 4000 },
  { key: 'EXPEDITION', label: 'Expedition (>4,800m)', predicate: (s) => s.maxAltM >= 4800 },
  { key: 'MULTI_STATE', label: 'Multi-State Trekker', predicate: (s) => s.states.size >= 3 },
  { key: 'CAMP_MASTER', label: 'Camp Master', predicate: (s) => s.nightsCamped >= 20 },
];

@Injectable()
export class AchievementsService {
  private readonly logger = new Logger(AchievementsService.name);
  constructor(private prisma: PrismaService) {}

  async evaluate(userId: string) {
    const sessions = await this.prisma.trackingSession.findMany({
      where: { userId, status: 'COMPLETED' },
      include: { trek: true },
    });
    const totalKm = sessions.reduce((a, s) => a + s.distanceM / 1000, 0);
    const maxAltM = sessions.reduce((a, s) => Math.max(a, s.maxAltM ?? 0), 0);
    const states = new Set(sessions.map((s) => s.trek?.state).filter(Boolean) as string[]);
    const nightsCamped = sessions.reduce((a, s) => a + Math.max(0, Math.floor(s.durationS / 86400)), 0);
    const stats = { totalSessions: sessions.length, totalKm, maxAltM, states, nightsCamped };

    const earned: { key: string; label: string }[] = [];
    for (const b of BADGES) {
      if (b.predicate(stats)) {
        const existing = await this.prisma.achievement.findUnique({ where: { userId_key: { userId, key: b.key } } });
        if (!existing) {
          await this.prisma.achievement.create({ data: { userId, key: b.key, label: b.label } });
          earned.push({ key: b.key, label: b.label });
          this.logger.log(`Achievement ${b.key} earned by ${userId}`);
        }
      }
    }
    return { stats: { ...stats, states: [...stats.states] }, earnedNow: earned };
  }

  list(userId: string) {
    return this.prisma.achievement.findMany({ where: { userId }, orderBy: { earnedAt: 'desc' } });
  }
}
