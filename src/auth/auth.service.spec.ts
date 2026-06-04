// src/auth/auth.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';

const mockUser = {
  id: 'test-uuid',
  email: 'test@example.com',
  username: 'testuser',
  password: 'hashedpassword',
  firstName: 'Test',
  lastName: 'User',
  role: 'USER' as any,
  isActive: true,
  isVerified: false,
  refreshToken: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('AuthService', () => {
  let service: AuthService;
  let prisma: jest.Mocked<PrismaService>;
  let jwtService: jest.Mocked<JwtService>;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    signAsync: jest.fn().mockResolvedValue('mock-token'),
  };

  const mockConfigService = {
    get: jest.fn((key: string, defaultVal?: any) => {
      const config = {
        BCRYPT_SALT_ROUNDS: 4, // fast for tests
        JWT_ACCESS_SECRET: 'test-access-secret',
        JWT_REFRESH_SECRET: 'test-refresh-secret',
        JWT_ACCESS_EXPIRES_IN: '15m',
        JWT_REFRESH_EXPIRES_IN: '7d',
      };
      return config[key] ?? defaultVal;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: UsersService, useValue: { findById: jest.fn() } },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── Register ──────────────────────────────────────────────────────────────
  describe('register', () => {
    it('should register a new user successfully', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue(mockUser);

      const result = await service.register({
        email: 'test@example.com',
        username: 'testuser',
        password: 'Test@12345',
      });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.tokenType).toBe('Bearer');
      expect(result.user).not.toHaveProperty('password');
    });

    it('should throw ConflictException if email exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValueOnce(mockUser);

      await expect(
        service.register({
          email: 'test@example.com',
          username: 'testuser',
          password: 'Test@12345',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException if username exists', async () => {
      mockPrisma.user.findUnique
        .mockResolvedValueOnce(null)  // email check
        .mockResolvedValueOnce(mockUser); // username check

      await expect(
        service.register({
          email: 'other@example.com',
          username: 'testuser',
          password: 'Test@12345',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ─── validateUser ──────────────────────────────────────────────────────────
  describe('validateUser', () => {
    it('should return null for non-existent user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      const result = await service.validateUser('nonexistent', 'password');
      expect(result).toBeNull();
    });

    it('should return null for wrong password', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        ...mockUser,
        password: await bcrypt.hash('correctpassword', 4),
      });
      const result = await service.validateUser('testuser', 'wrongpassword');
      expect(result).toBeNull();
    });

    it('should throw UnauthorizedException for inactive user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        ...mockUser,
        isActive: false,
      });

      await expect(
        service.validateUser('testuser', 'Test@12345'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  // ─── logout ────────────────────────────────────────────────────────────────
  describe('logout', () => {
    it('should clear refresh token on logout', async () => {
      mockPrisma.user.update.mockResolvedValue({ ...mockUser, refreshToken: null });

      const result = await service.logout('test-uuid');
      expect(result.message).toContain('logged out');
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'test-uuid' },
        data: { refreshToken: null },
      });
    });
  });
});
