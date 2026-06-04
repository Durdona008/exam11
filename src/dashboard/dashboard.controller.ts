// src/dashboard/dashboard.controller.ts
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { DashboardService } from './dashboard.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('dashboard')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller({ path: 'dashboard', version: '1' })
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  // ─── GET /dashboard/statistics ─────────────────────────────────────────────
  @Get('statistics')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get admin dashboard statistics',
    description: `**Admin only.**  
Returns a comprehensive statistics snapshot in a single optimised request.

**Includes:**
- \`totals\` — counts for users, products, categories, orders, reservations, reviews
- \`revenue\` — total revenue from \`DELIVERED\` orders
- \`orders\` — pending count, delivered count, full status breakdown
- \`reservations\` — full status breakdown
- \`recentOrders\` — last 5 orders with user info
- \`topReviewedProducts\` — top 5 products by review count with average rating`,
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard statistics retrieved successfully',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: 'Request successful',
        data: {
          totals: {
            users: 128,
            products: 54,
            categories: 8,
            orders: 312,
            reservations: 87,
            reviews: 204,
          },
          revenue: {
            total: 48750.99,
            currency: 'USD',
          },
          orders: {
            pending: 14,
            delivered: 198,
            byStatus: {
              PENDING: 14,
              ACCEPTED: 7,
              PREPARING: 5,
              READY: 3,
              DELIVERED: 198,
              CANCELLED: 85,
            },
          },
          reservations: {
            byStatus: {
              PENDING: 12,
              CONFIRMED: 30,
              CANCELLED: 20,
              COMPLETED: 25,
            },
          },
          recentOrders: [
            {
              id: 'order-uuid',
              status: 'PENDING',
              totalPrice: 129.99,
              createdAt: '2025-10-05T14:22:00.000Z',
              user: {
                id: 'user-uuid',
                username: 'johndoe',
                email: 'john@example.com',
              },
            },
          ],
          topReviewedProducts: [
            {
              productId: 'prod-uuid',
              name: 'iPhone 15 Pro',
              image: 'https://example.com/iphone.png',
              reviewCount: 42,
              averageRating: 4.6,
            },
          ],
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized — JWT token missing or invalid' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  async getStatistics() {
    return this.dashboardService.getStatistics();
  }
}
