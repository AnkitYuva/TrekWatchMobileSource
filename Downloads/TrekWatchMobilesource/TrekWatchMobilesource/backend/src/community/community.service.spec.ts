import { CommunityService } from './community.module';

describe('CommunityService.nearbyHazards bounding box', () => {
  let captured: any = null;
  const svc = new CommunityService({
    hazardReport: {
      findMany: jest.fn().mockImplementation((args: any) => { captured = args; return Promise.resolve([]); }),
    },
    wildlifeReport: { create: jest.fn(), findMany: jest.fn() },
  } as any);

  it('uses a bounding box proportional to radius', async () => {
    await svc.nearbyHazards(28.6, 77.2, 30);
    expect(captured.where.lat.gte).toBeLessThan(28.6);
    expect(captured.where.lat.lte).toBeGreaterThan(28.6);
    expect(captured.where.lng.gte).toBeLessThan(77.2);
    expect(captured.where.lng.lte).toBeGreaterThan(77.2);
    // 30 km / 111 ≈ 0.27 lat span
    const latSpan = (captured.where.lat.lte - captured.where.lat.gte) / 2;
    expect(latSpan).toBeCloseTo(30 / 111, 2);
  });
});
