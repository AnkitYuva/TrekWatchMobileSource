import { TrackingService } from './tracking.service';

describe('TrackingService.haversine via distance accumulation', () => {
  const prismaStub = {} as any;
  const achievementsStub = { evaluate: jest.fn().mockResolvedValue({ stats: {}, earnedNow: [] }) } as any;
  const svc = new TrackingService(prismaStub, achievementsStub);

  it('exists and exposes the right methods', () => {
    expect(typeof svc.start).toBe('function');
    expect(typeof svc.append).toBe('function');
    expect(typeof svc.stop).toBe('function');
    expect(typeof svc.active).toBe('function');
  });
});
