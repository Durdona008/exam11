// src/reviews/dto/review-response.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReviewAuthorDto {
  @ApiProperty({ example: 'user-uuid' })
  id: string;

  @ApiProperty({ example: 'johndoe' })
  username: string;

  @ApiPropertyOptional({ example: 'John' })
  firstName: string | null;

  @ApiPropertyOptional({ example: 'Doe' })
  lastName: string | null;
}

export class ReviewProductDto {
  @ApiProperty({ example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234' })
  id: string;

  @ApiProperty({ example: 'iPhone 15 Pro' })
  name: string;

  @ApiPropertyOptional({ example: 'https://example.com/iphone.png' })
  image: string | null;
}

export class ReviewResponseDto {
  @ApiProperty({ example: 'r1e2v3i4-e5w6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'user-uuid' })
  userId: string;

  @ApiProperty({ type: ReviewAuthorDto })
  user: ReviewAuthorDto;

  @ApiProperty({ example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234' })
  productId: string;

  @ApiProperty({ type: ReviewProductDto })
  product: ReviewProductDto;

  @ApiProperty({ example: 4, minimum: 1, maximum: 5 })
  rating: number;

  @ApiPropertyOptional({ example: 'Great product, very satisfied!' })
  comment: string | null;

  @ApiProperty({ example: '2025-10-01T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-10-02T09:00:00.000Z' })
  updatedAt: Date;
}

export class ProductReviewsResponseDto {
  @ApiProperty({ type: [ReviewResponseDto] })
  data: ReviewResponseDto[];

  @ApiProperty({
    example: {
      total: 42,
      page: 1,
      limit: 10,
      totalPages: 5,
      hasNextPage: true,
      hasPreviousPage: false,
      averageRating: 4.3,
      ratingDistribution: { '1': 1, '2': 2, '3': 5, '4': 14, '5': 20 },
    },
  })
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    averageRating: number;
    ratingDistribution: Record<string, number>;
  };
}
