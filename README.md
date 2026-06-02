# 🔐 NestJS Auth Module

> Production-ready authentication module built with NestJS, TypeScript, PostgreSQL, Prisma ORM, JWT, Passport, bcrypt, Swagger & Class Validator.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Register** | Email + Username validation, bcrypt hashing |
| **Login** | Email or Username, returns JWT pair |
| **Token Refresh** | Hashed refresh token stored in DB |
| **Logout** | Invalidates refresh token |
| **Change Password** | Invalidates all sessions on change |
| **Profile** | Get & update own profile |
| **RBAC** | USER / ADMIN / MODERATOR roles |
| **Swagger UI** | Full interactive docs at `/api/docs` |
| **Rate Limiting** | Per-route throttling |
| **Global Guards** | JWT guard + Roles guard applied globally |
| **@Public()** | Decorator to bypass JWT guard |
| **Uniform Responses** | Consistent `{ success, statusCode, data }` envelope |
| **Unit Tests** | Auth service fully tested with Jest |
| **E2E Tests** | Full auth flow tested with Supertest |
| **Docker** | Multi-stage Dockerfile + Docker Compose |

---

## 🏗️ Project Structure

```
nestjs-auth/
├── prisma/
│   ├── schema.prisma          # DB schema (User model + Role enum)
│   └── seed.ts                # Seed admin + regular user
├── src/
│   ├── auth/
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts   # @CurrentUser()
│   │   │   ├── public.decorator.ts         # @Public()
│   │   │   └── roles.decorator.ts          # @Roles(Role.ADMIN)
│   │   ├── dto/
│   │   │   ├── register.dto.ts
│   │   │   ├── login.dto.ts
│   │   │   └── tokens.dto.ts
│   │   ├── guards/
│   │   │   ├── auth.guard.ts    # JwtAuthGuard, LocalAuthGuard, JwtRefreshGuard
│   │   │   └── roles.guard.ts
│   │   ├── interfaces/
│   │   │   └── jwt-payload.interface.ts
│   │   ├── strategies/
│   │   │   ├── jwt-access.strategy.ts
│   │   │   ├── jwt-refresh.strategy.ts
│   │   │   └── local.strategy.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.module.ts
│   │   ├── auth.service.ts
│   │   └── auth.service.spec.ts
│   ├── common/
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts   # Uniform error format
│   │   └── interceptors/
│   │       └── transform.interceptor.ts   # Wrap all responses
│   ├── prisma/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── users/
│   │   ├── dto/
│   │   │   └── update-user.dto.ts
│   │   ├── users.controller.ts
│   │   ├── users.module.ts
│   │   └── users.service.ts
│   ├── app.module.ts
│   └── main.ts
├── test/
│   ├── auth.e2e-spec.ts
│   └── jest-e2e.json
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── nest-cli.json
├── package.json
└── tsconfig.json
```

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials and JWT secrets
```

### 3. Run PostgreSQL

```bash
# Option A: Docker Compose (recommended)
docker-compose up -d postgres

# Option B: Local PostgreSQL
# Make sure PostgreSQL is running and update DATABASE_URL
```

### 4. Run Migrations & Seed

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database with demo users
npm run prisma:seed
```

### 5. Start the Application

```bash
# Development
npm run start:dev

# Production
npm run build && npm run start:prod
```

### 6. Open Swagger UI

Visit: **http://localhost:3000/api/docs**

---

## 🐳 Docker

```bash
# Run everything (PostgreSQL + App)
docker-compose up -d

# View logs
docker-compose logs -f app
```

---

## 📡 API Endpoints

### Auth (`/api/v1/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/register` | Public | Register new user |
| `POST` | `/login` | Public | Login → JWT tokens |
| `POST` | `/refresh` | Public | Refresh token pair |
| `POST` | `/logout` | 🔒 JWT | Logout (invalidate RT) |
| `GET` | `/profile` | 🔒 JWT | Get own profile |
| `PATCH` | `/change-password` | 🔒 JWT | Change password |

### Users (`/api/v1/users`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/` | 🔒 ADMIN | List all users (paginated) |
| `GET` | `/me` | 🔒 JWT | Get own profile |
| `PATCH` | `/me` | 🔒 JWT | Update own profile |
| `GET` | `/:id` | 🔒 ADMIN | Get user by ID |
| `PATCH` | `/:id/role` | 🔒 ADMIN | Change user role |
| `PATCH` | `/:id/toggle-active` | 🔒 ADMIN | Activate/Deactivate user |
| `DELETE` | `/:id` | 🔒 ADMIN | Delete user |

---

## 🔑 Default Credentials (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@123456` |
| User | `user@example.com` | `User@123456` |

---

## 🔒 Security Architecture

### Token Strategy
- **Access Token**: Short-lived (15m), used for API requests
- **Refresh Token**: Long-lived (7d), stored as **bcrypt hash** in DB
- On refresh: old RT validated against hash → new pair issued → old invalidated
- On suspected theft (invalid RT with user having a stored one): **all sessions terminated**

### Password Security
- bcrypt with configurable salt rounds (default: 12)
- Strong password policy enforced via class-validator regex
- Password never returned in any response (sanitized at service level)

### Rate Limiting
- Global: 10 requests / 60 seconds
- Register: 5 requests / 60 seconds
- Login: 10 requests / 60 seconds

---

## 🧪 Testing

```bash
# Unit tests
npm test

# Unit tests with coverage
npm run test:cov

# E2E tests (requires running DB)
npm run test:e2e
```

---

## 🛡️ Using Decorators

```typescript
// Mark route as public (no JWT required)
@Public()
@Get('public-route')
publicRoute() { ... }

// Restrict to specific roles
@Roles(Role.ADMIN, Role.MODERATOR)
@Get('admin-route')
adminRoute() { ... }

// Get current user (full object or specific field)
@Get('profile')
getProfile(@CurrentUser() user: User) { ... }

@Get('id')
getId(@CurrentUser('id') userId: string) { ... }
```

---

## 📝 Response Format

All responses follow a consistent envelope:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request successful",
  "data": { ... },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

Errors:
```json
{
  "success": false,
  "statusCode": 401,
  "message": "Invalid credentials",
  "error": "Unauthorized",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/api/v1/auth/login"
}
```
