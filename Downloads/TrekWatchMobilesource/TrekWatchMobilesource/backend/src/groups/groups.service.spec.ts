import { GroupsService } from './groups.service';

describe('GroupsService.create', () => {
  it('generates a fresh invite code and seeds leader as member', async () => {
    let payload: any;
    const prisma = {
      trekGroup: { create: jest.fn().mockImplementation(({ data }: any) => { payload = data; return Promise.resolve({ id: 'g1', ...data, members: [] }); }) },
    } as any;
    const svc = new GroupsService(prisma);
    const g = await svc.create('u1', { name: 'Hampta Hikers' });
    expect(g.id).toBe('g1');
    expect(payload.leaderId).toBe('u1');
    expect(payload.inviteCode).toMatch(/^[0-9A-F]{8}$/);
    expect(payload.members.create.role).toBe('leader');
  });

  it('rejects empty names', async () => {
    const svc = new GroupsService({} as any);
    await expect(svc.create('u', { name: '   ' })).rejects.toThrow();
  });
});
