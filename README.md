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
<<<<<<< HEAD

---

## 📦 Category Module

### Endpoints (`/api/v1/categories`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/` | 🔒 ADMIN | Create new category |
| `GET` | `/` | Public | List all categories (paginated + search) |
| `GET` | `/:id` | Public | Get category by ID |
| `PATCH` | `/:id` | 🔒 ADMIN | Update category |
| `DELETE` | `/:id` | 🔒 ADMIN | Delete category |

### Category Model

```prisma
model Category {
  id        String   @id @default(uuid())
  name      String   @unique
  image     String?
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@map("categories")
}
```

### Example Requests

**Create category (Admin):**
```bash
curl -X POST http://localhost:3000/api/v1/categories \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Electronics", "image": "https://example.com/electronics.png"}'
```

**Get all categories (Public):**
```bash
curl "http://localhost:3000/api/v1/categories?page=1&limit=10&search=Elec"
```

**Get single category (Public):**
```bash
curl http://localhost:3000/api/v1/categories/<uuid>
```

**Update category (Admin):**
```bash
curl -X PATCH http://localhost:3000/api/v1/categories/<uuid> \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Consumer Electronics"}'
```

**Delete category (Admin):**
```bash
curl -X DELETE http://localhost:3000/api/v1/categories/<uuid> \
  -H "Authorization: Bearer <admin_token>"
```

### Validation Rules

| Field | Rules |
|---|---|
| `name` | Required on create, 2–100 chars, unique (case-insensitive), alphanumeric + basic punctuation |
| `image` | Optional, valid URL, max 500 chars, can be set to `null` to remove |

---

## 🛍️ Product Module

### Endpoints (`/api/v1/products`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/` | 🔒 ADMIN | Create new product |
| `GET` | `/` | 🌐 Public | List all products (paginated, filterable, sortable) |
| `GET` | `/category/:categoryId` | 🌐 Public | Get products by category |
| `GET` | `/:id` | 🌐 Public | Get product by ID |
| `PATCH` | `/:id` | 🔒 ADMIN | Update product |
| `DELETE` | `/:id` | 🔒 ADMIN | Delete product |

### Product Model

```prisma
model Product {
  id          String   @id @default(uuid())
  name        String
  description String?
  price       Decimal  @db.Decimal(10, 2)
  image       String?
  isAvailable Boolean  @default(true) @map("is_available")
  categoryId  String   @map("category_id")
  category    Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  @@index([categoryId])
  @@index([isAvailable])
  @@index([price])
  @@map("products")
}
```

### Query Parameters (GET /products)

| Param | Type | Description |
|---|---|---|
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 10, max: 100) |
| `search` | string | Search in name + description |
| `isAvailable` | boolean | Filter by availability |
| `minPrice` | number | Minimum price filter |
| `maxPrice` | number | Maximum price filter |
| `sortBy` | string | `name`, `price`, `createdAt`, `updatedAt` |
| `sortOrder` | string | `asc` or `desc` (default: `desc`) |

### Example Requests

```bash
# Create product (Admin)
curl -X POST http://localhost:3000/api/v1/products \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "iPhone 15 Pro",
    "description": "Latest iPhone",
    "price": 999.99,
    "image": "https://example.com/iphone.png",
    "isAvailable": true,
    "categoryId": "<category-uuid>"
  }'

# Get all available products sorted by price
curl "http://localhost:3000/api/v1/products?isAvailable=true&sortBy=price&sortOrder=asc"

# Search products
curl "http://localhost:3000/api/v1/products?search=iPhone&minPrice=500&maxPrice=1500"

# Get products by category
curl "http://localhost:3000/api/v1/products/category/<category-uuid>?page=1&limit=5"

# Update product (Admin)
curl -X PATCH http://localhost:3000/api/v1/products/<uuid> \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"price": 899.99, "isAvailable": false}'

# Delete product (Admin)
curl -X DELETE http://localhost:3000/api/v1/products/<uuid> \
  -H "Authorization: Bearer <admin_token>"
```

### Migration

```bash
npx prisma migrate dev --name add_products
npm run prisma:seed
```
=======
>>>>>>> 222bc97e7bc487948ae84d7d6c60ad0d0cb6a0df
