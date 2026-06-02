// test/auth.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('Auth Module (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let refreshToken: string;

  const testUser = {
    email: 'e2e@example.com',
    username: 'e2etestuser',
    password: 'E2eTest@123',
    firstName: 'E2E',
    lastName: 'Test',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterAll(async () => {
    // Cleanup test user
    await prisma.user
      .deleteMany({ where: { email: testUser.email } })
      .catch(() => {});
    await app.close();
  });

  // ─── Register ──────────────────────────────────────────────────────────────
  describe('POST /api/v1/auth/register', () => {
    it('should register a new user', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(testUser)
        .expect(201)
        .expect(({ body }) => {
          expect(body.data.user.email).toBe(testUser.email);
          expect(body.data.accessToken).toBeDefined();
          expect(body.data.refreshToken).toBeDefined();
          expect(body.data.user.password).toBeUndefined();
          accessToken = body.data.accessToken;
          refreshToken = body.data.refreshToken;
        });
    });

    it('should reject duplicate email', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(testUser)
        .expect(409);
    });

    it('should reject invalid email', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ ...testUser, email: 'not-an-email' })
        .expect(400);
    });

    it('should reject weak password', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ ...testUser, email: 'new2@test.com', password: 'weak' })
        .expect(400);
    });
  });

  // ─── Login ─────────────────────────────────────────────────────────────────
  describe('POST /api/v1/auth/login', () => {
    it('should login with email', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ emailOrUsername: testUser.email, password: testUser.password })
        .expect(200)
        .expect(({ body }) => {
          expect(body.data.accessToken).toBeDefined();
          accessToken = body.data.accessToken;
          refreshToken = body.data.refreshToken;
        });
    });

    it('should login with username', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ emailOrUsername: testUser.username, password: testUser.password })
        .expect(200);
    });

    it('should reject wrong password', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ emailOrUsername: testUser.email, password: 'WrongPass@1' })
        .expect(401);
    });
  });

  // ─── Profile ───────────────────────────────────────────────────────────────
  describe('GET /api/v1/auth/profile', () => {
    it('should return profile with valid token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect(({ body }) => {
          expect(body.data.email).toBe(testUser.email);
        });
    });

    it('should reject without token', () => {
      return request(app.getHttpServer())
        .get('/api/v1/auth/profile')
        .expect(401);
    });
  });

  // ─── Refresh ───────────────────────────────────────────────────────────────
  describe('POST /api/v1/auth/refresh', () => {
    it('should issue new tokens', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken })
        .expect(200)
        .expect(({ body }) => {
          expect(body.data.accessToken).toBeDefined();
          accessToken = body.data.accessToken;
        });
    });
  });

  // ─── Logout ────────────────────────────────────────────────────────────────
  describe('POST /api/v1/auth/logout', () => {
    it('should logout successfully', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });
  });
});
