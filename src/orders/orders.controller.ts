// src/orders/orders.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('orders')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'orders', version: '1' })
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // ─── POST /orders ──────────────────────────────────────────────────────────
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Place a new order',
    description: `**Authenticated users only.**  
Submits a new order with one or more items.  
- \`totalPrice\` is calculated automatically from current product prices.  
- Duplicate \`productId\` entries in \`items\` are merged (quantities summed).  
- All products must exist and have \`isAvailable: true\`.  
- Initial status is always \`PENDING\`.`,
  })
  @ApiBody({ type: CreateOrderDto })
  @ApiResponse({
    status: 201,
    description: 'Order placed successfully',
    type: OrderResponseDto,
    schema: {
      example: {
        success: true,
        statusCode: 201,
        data: {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          userId: 'user-uuid',
          user: { id: 'user-uuid', email: 'john@example.com', username: 'johndoe' },
          totalPrice: 1999.98,
          status: 'PENDING',
          items: [
            {
              id: 'item-uuid',
              productId: 'prod-uuid',
              product: { id: 'prod-uuid', name: 'iPhone 15 Pro', image: null },
              quantity: 2,
              price: 999.99,
              subtotal: 1999.98,
            },
          ],
          createdAt: '2025-10-01T12:00:00.000Z',
          updatedAt: '2025-10-01T12:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Validation error or unavailable product' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'One or more products not found' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.create(userId, dto);
  }

  // ─── GET /orders/my-orders ─────────────────────────────────────────────────
  // NOTE: placed before /:id to prevent "my-orders" being parsed as a UUID
  @Get('my-orders')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get current user's orders",
    description: `**Authenticated users only.**  
Returns a paginated list of all orders placed by the authenticated user.  
Optionally filter by \`status\`.`,
  })
  @ApiResponse({
    status: 200,
    description: "User's orders retrieved",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: {
          data: [],
          meta: {
            total: 0,
            page: 1,
            limit: 10,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findMyOrders(
    @CurrentUser('id') userId: string,
    @Query() query: OrderQueryDto,
  ) {
    return this.ordersService.findMyOrders(userId, query);
  }

  // ─── GET /orders/:id ───────────────────────────────────────────────────────
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get a single order by ID',
    description: `**Owner or Admin.**  
Returns full order details including items, product info, and user info.  
- Regular users may only fetch their own orders.  
- Admins may fetch any order.`,
  })
  @ApiParam({
    name: 'id',
    description: 'Order UUID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiResponse({ status: 200, description: 'Order retrieved', type: OrderResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — not the order owner' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: Role,
  ) {
    return this.ordersService.findOne(id, userId, role);
  }

  // ─── PATCH /orders/:id/status ──────────────────────────────────────────────
  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update order status',
    description: `**Admin only.**  
Advances or cancels an order following the defined state machine:

| From | Allowed transitions |
|------|---------------------|
| \`PENDING\` | \`ACCEPTED\`, \`CANCELLED\` |
| \`ACCEPTED\` | \`PREPARING\`, \`CANCELLED\` |
| \`PREPARING\` | \`READY\`, \`CANCELLED\` |
| \`READY\` | \`DELIVERED\` |
| \`DELIVERED\` | *(terminal)* |
| \`CANCELLED\` | *(terminal)* |`,
  })
  @ApiParam({
    name: 'id',
    description: 'Order UUID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiBody({ type: UpdateOrderStatusDto })
  @ApiResponse({ status: 200, description: 'Order status updated', type: OrderResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid or disallowed status transition' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, dto);
  }

  // ─── DELETE /orders/:id ────────────────────────────────────────────────────
  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete an order',
    description: '**Admin only.** Permanently deletes an order and all its items.',
  })
  @ApiParam({
    name: 'id',
    description: 'Order UUID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Order deleted successfully',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: { message: 'Order deleted successfully' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.remove(id);
  }
}
