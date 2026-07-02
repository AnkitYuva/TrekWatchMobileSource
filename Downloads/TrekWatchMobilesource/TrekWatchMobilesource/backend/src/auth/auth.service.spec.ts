import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

const prismaStub: any = {
  user: {
    findUnique: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockImplementation(async ({ data }) => ({
      id: 'u1',
      email: data.email,
      provider: data.provider,
      role: 'USER',
      passwordHash: data.passwordHash,
      isActive: true,
      profile: { name: 'Test User', initials: 'TU', avatarUrl: null, phone: null, bloodGroup: null },
    })),
  },
  refreshToken: { create: jest.fn().mockResolvedValue({}) },
};

describe('AuthService.register', () => {
  const jwt = { signAsync: jest.fn().mockResolvedValue('signed') } as unknown as JwtService;
  const firebase: any = { isEnabled: () => false, verifyIdToken: jest.fn() };
  const svc = new AuthService(prismaStub, jwt, firebase);

  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = 'test';
    process.env.JWT_REFRESH_SECRET = 'test';
  });

  it('creates user and returns tokens', async () => {
    const out = await svc.register({
      email: 'a@b.com',
      password: 'secret12',
      name: 'Test User',
    });
    expect(out.accessToken).toBe('signed');
    expect(out.user.email).toBe('a@b.com');
  });
});
