import { Difficulty } from '@prisma/client';
import { TreksService } from './treks.service';

describe('TreksService.list filtering', () => {
  let lastWhere: any;
  const prisma = {
    trek: {
      findMany: jest.fn().mockImplementation((args: any) => { lastWhere = args.where; return Promise.resolve([]); }),
    },
  } as any;
  const svc = new TreksService(prisma);

  it('filters by difficulty when given', async () => {
    await svc.list({ difficulty: Difficulty.HARD });
    expect(lastWhere.difficulty).toBe(Difficulty.HARD);
  });

  it('searches across name, state, region with q', async () => {
    await svc.list({ q: 'hampta' });
    expect(lastWhere.OR.length).toBe(3);
    expect(lastWhere.OR[0].name.contains).toBe('hampta');
  });

  it('only returns active treks', async () => {
    await svc.list({});
    expect(lastWhere.active).toBe(true);
  });
});
