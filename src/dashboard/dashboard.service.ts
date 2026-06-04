// src/dashboard/dashboard.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { OrderStatus, ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Get Statistics ────────────────────────────────────────────────────────
  async getStatistics() {
    this.logger.log('Fetching dashboard statistics');

    // All queries run in parallel — single round-trip cost
    const [
      totalUsers,
      totalProducts,
      totalCategories,
      totalOrders,
      totalReservations,
      totalReviews,
      revenueAggregate,
      pendingOrders,
      deliveredOrders,
      ordersByStatus,
      reservationsByStatus,
      recentOrders,
      topProducts,
    ] = await Promise.all([
      // ── Counts ──────────────────────────────────────────────
      this.prisma.user.count(),
      this.prisma.product.count(),
      this.prisma.category.count(),
      this.prisma.order.count(),
      this.prisma.reservation.count(),
      this.prisma.review.count(),

      // ── Revenue: sum of totalPrice for DELIVERED orders ─────
      this.prisma.order.aggregate({
        where: { status: OrderStatus.DELIVERED },
        _sum: { totalPrice: true },
      }),

      // ── Pending & Delivered order counts ───────────────────
      this.prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      this.prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),

      // ── Full order status breakdown ─────────────────────────
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { status: true },
        orderBy: { status: 'asc' },
      }),

      // ── Full reservation status breakdown ───────────────────
      this.prisma.reservation.groupBy({
        by: ['status'],
        _count: { status: true },
        orderBy: { status: 'asc' },
      }),

      // ── 5 most recent orders (quick activity feed) ──────────
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          totalPrice: true,
          createdAt: true,
          user: { select: { id: true, username: true, email: true } },
        },
      }),

      // ── Top 5 most-reviewed products ────────────────────────
      this.prisma.review.groupBy({
        by: ['productId'],
        _count: { productId: true },
        _avg: { rating: true },
        orderBy: { _count: { productId: 'desc' } },
        take: 5,
      }),
    ]);

    // Enrich top products with name + image
    const productIds = topProducts.map((r) => r.productId);
    const productDetails = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, image: true },
    });
    const productMap = new Map(productDetails.map((p) => [p.id, p]));

    // ── Shape the response ─────────────────────────────────────────────────
    const totalRevenue = revenueAggregate._sum.totalPrice
      ? parseFloat(revenueAggregate._sum.totalPrice.toString())
      : 0;

    // Build status breakdown maps
    const orderStatusMap = Object.fromEntries(
      Object.values(OrderStatus).map((s) => [s, 0]),
    ) as Record<OrderStatus, number>;
    for (const row of ordersByStatus) {
      orderStatusMap[row.status] = row._count.status;
    }

    const reservationStatusMap = Object.fromEntries(
      Object.values(ReservationStatus).map((s) => [s, 0]),
    ) as Record<ReservationStatus, number>;
    for (const row of reservationsByStatus) {
      reservationStatusMap[row.status] = row._count.status;
    }

    return {
      // ── Core counts ─────────────────────────────────────────
      totals: {
        users: totalUsers,
        products: totalProducts,
        categories: totalCategories,
        orders: totalOrders,
        reservations: totalReservations,
        reviews: totalReviews,
      },

      // ── Revenue ─────────────────────────────────────────────
      revenue: {
        total: totalRevenue,
        currency: 'USD',
      },

      // ── Order highlights ─────────────────────────────────────
      orders: {
        pending: pendingOrders,
        delivered: deliveredOrders,
        byStatus: orderStatusMap,
      },

      // ── Reservation highlights ───────────────────────────────
      reservations: {
        byStatus: reservationStatusMap,
      },

      // ── Recent activity ──────────────────────────────────────
      recentOrders: recentOrders.map((o) => ({
        ...o,
        totalPrice: parseFloat(o.totalPrice.toString()),
      })),

      // ── Top reviewed products ────────────────────────────────
      topReviewedProducts: topProducts.map((r) => {
        const p = productMap.get(r.productId);
        return {
          productId: r.productId,
          name: p?.name ?? null,
          image: p?.image ?? null,
          reviewCount: r._count.productId,
          averageRating:
            r._avg.rating !== null
              ? Math.round(r._avg.rating * 10) / 10
              : 0,
        };
      }),
    };
  }
}
