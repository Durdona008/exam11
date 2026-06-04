// src/products/dto/create-product.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsUrl,
  MinLength,
  MaxLength,
  IsNumber,
  Min,
  Max,
  IsDecimal,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CreateProductDto {
  @ApiProperty({
    example: 'iPhone 15 Pro',
    description: 'Product name (2–200 characters)',
    minLength: 2,
    maxLength: 200,
  })
  @IsString({ message: 'Name must be a string' })
  @IsNotEmpty({ message: 'Name is required' })
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  @MaxLength(200, { message: 'Name must not exceed 200 characters' })
  @Transform(({ value }) => value?.trim())
  name: string;

  @ApiPropertyOptional({
    example: 'The latest iPhone with A17 Pro chip and titanium design.',
    description: 'Product description (max 2000 characters)',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @MaxLength(2000, { message: 'Description must not exceed 2000 characters' })
  @Transform(({ value }) => value?.trim() ?? null)
  description?: string;

  @ApiProperty({
    example: 999.99,
    description: 'Product price (0.01 – 999999.99)',
    minimum: 0.01,
    maximum: 999999.99,
  })
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Price must be a number with at most 2 decimal places' },
  )
  @Min(0.01, { message: 'Price must be at least 0.01' })
  @Max(999999.99, { message: 'Price must not exceed 999999.99' })
  price: number;

  @ApiPropertyOptional({
    example: 'https://example.com/images/iphone15.png',
    description: 'Product image URL (optional)',
  })
  @IsOptional()
  @IsString({ message: 'Image must be a string' })
  @IsUrl({}, { message: 'Image must be a valid URL' })
  @MaxLength(500, { message: 'Image URL must not exceed 500 characters' })
  @Transform(({ value }) => value?.trim() ?? null)
  image?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the product is available for purchase (default: true)',
    default: true,
  })
  @IsOptional()
  @IsBoolean({ message: 'isAvailable must be a boolean' })
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  isAvailable?: boolean;

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'UUID of the category this product belongs to',
  })
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  @IsNotEmpty({ message: 'categoryId is required' })
  categoryId: string;
}
