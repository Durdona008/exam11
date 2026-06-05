// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './prisma/prisma.module';
<<<<<<< HEAD
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { ReservationsModule } from './reservations/reservations.module';
import { OrdersModule } from './orders/orders.module';
=======
>>>>>>> 222bc97e7bc487948ae84d7d6c60ad0d0cb6a0df

@Module({
  imports: [
    // ─── Config ─────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // ─── Rate Limiting ───────────────────────────────────────
    ThrottlerModule.forRoot([
      {
        ttl: 60000,  // 60 seconds
        limit: 10,   // 10 requests per 60 seconds
      },
    ]),

    // ─── Feature Modules ─────────────────────────────────────
    PrismaModule,
    AuthModule,
    UsersModule,
<<<<<<< HEAD
    CategoriesModule,
    ProductsModule,
    ReservationsModule,
    OrdersModule,
=======
>>>>>>> 222bc97e7bc487948ae84d7d6c60ad0d0cb6a0df
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
