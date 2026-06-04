// src/reviews/dto/create-review.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsUUID,
  IsInt,
  IsOptional,
  IsString,
  Min,
  Max,
  Length,
} from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({
    description: 'Product UUID to review',
    example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
  })
  @IsUUID()
  productId: string;

  @ApiProperty({
    description: 'Rating score from 1 (worst) to 5 (best)',
    example: 4,
    minimum: 1,
    maximum: 5,
  })
  @IsInt()
  @Min(1, { message: 'rating must be at least 1' })
  @Max(5, { message: 'rating must be at most 5' })
  rating: number;

  @ApiPropertyOptional({
    description: 'Optional review comment',
    example: 'Great product, very satisfied with the quality!',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @Length(0, 1000, { message: 'comment must not exceed 1000 characters' })
  comment?: string;
}
