// src/orders/orders.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma, OrderStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderQueryDto } from './dto/order-query.dto';

// ─── Valid status transitions ──────────────────────────────────────────────────
const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]:   [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]:  [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY, OrderStatus.CANCELLED],
  [OrderStatus.READY]:     [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

// ─── Reusable select shape ─────────────────────────────────────────────────────
const ORDER_SELECT = {
  id: true,
  userId: true,
  totalPrice: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: { id: true, email: true, username: true },
  },
  items: {
    select: {
      id: true,
      productId: true,
      quantity: true,
      price: true,
      product: {
        select: { id: true, name: true, image: true },
      },
    },
  },
} satisfies Prisma.OrderSelect;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Create (Authenticated User) ──────────────────────────────────────────
  async create(userId: string, dto: CreateOrderDto) {
    // Deduplicate items by productId — merge quantities if same product appears twice
    const deduped = new Map<string, number>();
    for (const item of dto.items) {
      deduped.set(item.productId, (deduped.get(item.productId) ?? 0) + item.quantity);
    }
    const itemEntries = Array.from(deduped.entries()); // [productId, quantity][]

    // Fetch all referenced products in one query
    const productIds = itemEntries.map(([id]) => id);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, price: true, isAvailable: true },
    });

    // Validate: all products exist
    if (products.length !== productIds.length) {
      const foundIds = new Set(products.map((p) => p.id));
      const missing = productIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(
        `Product(s) not found: ${missing.join(', ')}`,
      );
    }

    // Validate: all products are available
    const unavailable = products.filter((p) => !p.isAvailable);
    if (unavailable.length > 0) {
      throw new BadRequestException(
        `Product(s) currently unavailable: ${unavailable.map((p) => p.name).join(', ')}`,
      );
    }

    // Build a lookup map for prices
    const productMap = new Map(products.map((p) => [p.id, p]));

    // Calculate total price
    let totalPrice = new Prisma.Decimal(0);
    for (const [productId, quantity] of itemEntries) {
      const product = productMap.get(productId)!;
      totalPrice = totalPrice.add(product.price.mul(quantity));
    }

    // Create order + items in a single transaction
    const order = await this.prisma.$transaction(async (tx) => {
      return tx.order.create({
        data: {
          userId,
          totalPrice,
          status: OrderStatus.PENDING,
          items: {
            create: itemEntries.map(([productId, quantity]) => ({
              productId,
              quantity,
              price: productMap.get(productId)!.price,
            })),
          },
        },
        select: ORDER_SELECT,
      });
    });

    this.logger.log(
      `Order created: ${order.id} by user ${userId} — total: ${totalPrice.toFixed(2)}`,
    );

    return this.serializeOrder(order);
  }

  // ─── My Orders (Authenticated User) ───────────────────────────────────────
  async findMyOrders(userId: string, query: OrderQueryDto) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * Math.min(limit, 100);
    const take = Math.min(limit, 100);

    const where: Prisma.OrderWhereInput = {
      userId,
      ...(status && { status }),
    };

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: ORDER_SELECT,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders.map((o) => this.serializeOrder(o)),
      meta: {
        total,
        page: +page,
        limit: take,
        totalPages: Math.ceil(total / take),
        hasNextPage: +page < Math.ceil(total / take),
        hasPreviousPage: +page > 1,
      },
    };
  }

  // ─── Find One (Owner or Admin) ─────────────────────────────────────────────
  async findOne(id: string, requesterId: string, requesterRole: Role) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: ORDER_SELECT,
    });

    if (!order) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }

    // Only the owner or an admin may view a specific order
    if (requesterRole !== Role.ADMIN && order.userId !== requesterId) {
      throw new ForbiddenException('You do not have access to this order');
    }

    return this.serializeOrder(order);
  }

  // ─── Update Status (Admin) ─────────────────────────────────────────────────
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }

    // Validate state machine transition
    const allowed = STATUS_TRANSITIONS[order.status];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition order from "${order.status}" to "${dto.status}". ` +
          `Allowed transitions: ${allowed.length ? allowed.join(', ') : 'none (terminal state)'}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
      select: ORDER_SELECT,
    });

    this.logger.log(
      `Order ${id} status: ${order.status} → ${dto.status}`,
    );

    return this.serializeOrder(updated);
  }

  // ─── Delete (Admin) ────────────────────────────────────────────────────────
  async remove(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }

    // OrderItems are cascade-deleted via Prisma schema relation
    await this.prisma.order.delete({ where: { id } });
    this.logger.log(`Order deleted: ${id}`);

    return { message: 'Order deleted successfully' };
  }

  // ─── Private: serialize Decimal fields ────────────────────────────────────
  private serializeOrder(order: any) {
    return {
      ...order,
      totalPrice: parseFloat(order.totalPrice.toString()),
      items: order.items.map((item: any) => ({
        ...item,
        price: parseFloat(item.price.toString()),
        subtotal: parseFloat(
          (item.price.mul ? item.price.mul(item.quantity) : item.price * item.quantity).toString(),
        ),
      })),
    };
  }
}
