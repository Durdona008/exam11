// src/orders/dto/order-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';

export class OrderItemResponseDto {
  @ApiProperty({ example: 'c3d4e5f6-a1b2-7890-cdef-123456789abc' })
  id: string;

  @ApiProperty({ example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234' })
  productId: string;

  @ApiProperty({
    example: {
      id: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
      name: 'iPhone 15 Pro',
      image: 'https://example.com/iphone.png',
    },
  })
  product: {
    id: string;
    name: string;
    image: string | null;
  };

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 999.99, description: 'Price at time of order' })
  price: number;

  @ApiProperty({ example: 1999.98, description: 'quantity × price' })
  subtotal: number;
}

export class OrderResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'user-uuid-here' })
  userId: string;

  @ApiProperty({
    example: { id: 'user-uuid', email: 'john@example.com', username: 'johndoe' },
  })
  user: {
    id: string;
    email: string;
    username: string;
  };

  @ApiProperty({ example: 2999.97 })
  totalPrice: number;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  status: OrderStatus;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items: OrderItemResponseDto[];

  @ApiProperty({ example: '2025-10-01T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-10-01T12:30:00.000Z' })
  updatedAt: Date;
}
