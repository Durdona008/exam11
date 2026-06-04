// src/products/dto/update-product.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsUrl,
  MinLength,
  MaxLength,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class UpdateProductDto {
  @ApiPropertyOptional({
    example: 'iPhone 15 Pro Max',
    description: 'Product name (2–200 characters)',
    minLength: 2,
    maxLength: 200,
  })
  @IsOptional()
  @IsString({ message: 'Name must be a string' })
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  @MaxLength(200, { message: 'Name must not exceed 200 characters' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @ApiPropertyOptional({
    example: 'Updated description for the product.',
    description: 'Product description (max 2000 characters). Pass null to remove.',
    nullable: true,
    maxLength: 2000,
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @MaxLength(2000, { message: 'Description must not exceed 2000 characters' })
  @Transform(({ value }) => (value === null ? null : value?.trim()))
  description?: string | null;

  @ApiPropertyOptional({
    example: 1199.99,
    description: 'Product price (0.01 – 999999.99)',
    minimum: 0.01,
    maximum: 999999.99,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Price must be a number with at most 2 decimal places' },
  )
  @Min(0.01, { message: 'Price must be at least 0.01' })
  @Max(999999.99, { message: 'Price must not exceed 999999.99' })
  price?: number;

  @ApiPropertyOptional({
    example: 'https://example.com/images/new-image.png',
    description: 'Product image URL. Pass null to remove.',
    nullable: true,
  })
  @IsOptional()
  @IsString({ message: 'Image must be a string' })
  @IsUrl({}, { message: 'Image must be a valid URL' })
  @MaxLength(500, { message: 'Image URL must not exceed 500 characters' })
  @Transform(({ value }) => (value === null ? null : value?.trim()))
  image?: string | null;

  @ApiPropertyOptional({
    example: false,
    description: 'Toggle product availability',
  })
  @IsOptional()
  @IsBoolean({ message: 'isAvailable must be a boolean' })
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  isAvailable?: boolean;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Move product to a different category (must be valid UUID)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  categoryId?: string;
}
