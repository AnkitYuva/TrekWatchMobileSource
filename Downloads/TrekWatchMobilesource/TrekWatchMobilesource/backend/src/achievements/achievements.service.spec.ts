import { AchievementsService } from './achievements.service';

function buildPrisma(sessions: any[], existing: Set<string>) {
  return {
    trackingSession: { findMany: jest.fn().mockResolvedValue(sessions) },
    achievement: {
      findUnique: jest.fn().mockImplementation(({ where }: any) =>
        Promise.resolve(existing.has(where.userId_key.key) ? { id: 'x' } : null),
      ),
      create: jest.fn().mockImplementation(({ data }: any) => {
        existing.add(data.key);
        return Promise.resolve(data);
      }),
      findMany: jest.fn().mockResolvedValue([]),
    },
  } as any;
}

describe('AchievementsService.evaluate', () => {
  it('grants FIRST_TREK after one completed session', async () => {
    const earned = new Set<string>();
    const svc = new AchievementsService(
      buildPrisma(
        [{ distanceM: 5000, maxAltM: 1200, durationS: 3600, trek: { state: 'HP' } }],
        earned,
      ),
    );
    const r = await svc.evaluate('u');
    expect(r.earnedNow.map((b) => b.key)).toContain('FIRST_TREK');
  });

  it('grants TRAIL_BLAZER at 100km+ cumulative', async () => {
    const earned = new Set<string>();
    const svc = new AchievementsService(
      buildPrisma(
        [
          { distanceM: 60_000, maxAltM: 3000, durationS: 200_000, trek: { state: 'HP' } },
          { distanceM: 50_000, maxAltM: 3500, durationS: 200_000, trek: { state: 'UK' } },
        ],
        earned,
      ),
    );
    const r = await svc.evaluate('u');
    const keys = r.earnedNow.map((b) => b.key);
    expect(keys).toContain('TRAIL_BLAZER');
  });

  it('grants HIGH_ALTITUDE only above 4000m', async () => {
    const earned = new Set<string>();
    const svc = new AchievementsService(
      buildPrisma([{ distanceM: 10_000, maxAltM: 4100, durationS: 100_000, trek: { state: 'UK' } }], earned),
    );
    const r = await svc.evaluate('u');
    expect(r.earnedNow.map((b) => b.key)).toContain('HIGH_ALTITUDE');
  });

  it('does not regrant earned badges', async () => {
    const earned = new Set<string>(['FIRST_TREK']);
    const svc = new AchievementsService(
      buildPrisma([{ distanceM: 5000, maxAltM: 1200, durationS: 3600, trek: { state: 'HP' } }], earned),
    );
    const r = await svc.evaluate('u');
    expect(r.earnedNow.map((b) => b.key)).not.toContain('FIRST_TREK');
  });
});
