// src/products/dto/product-response.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CategoryInfoDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Electronics' })
  name: string;

  @ApiPropertyOptional({ example: 'https://example.com/electronics.png', nullable: true })
  image: string | null;
}

export class ProductResponseDto {
  @ApiProperty({ example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234' })
  id: string;

  @ApiProperty({ example: 'iPhone 15 Pro' })
  name: string;

  @ApiPropertyOptional({
    example: 'The latest iPhone with A17 Pro chip.',
    nullable: true,
  })
  description: string | null;

  @ApiProperty({ example: '999.99' })
  price: string;

  @ApiPropertyOptional({
    example: 'https://example.com/images/iphone15.png',
    nullable: true,
  })
  image: string | null;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  categoryId: string;

  @ApiProperty({ type: () => CategoryInfoDto })
  category: CategoryInfoDto;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T12:00:00.000Z' })
  updatedAt: Date;
}

export class PaginatedProductsDto {
  @ApiProperty({ type: [ProductResponseDto] })
  data: ProductResponseDto[];

  @ApiProperty({
    example: {
      total: 50,
      page: 1,
      limit: 10,
      totalPages: 5,
      hasNextPage: true,
      hasPreviousPage: false,
    },
  })
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
