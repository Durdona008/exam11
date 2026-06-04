// src/reviews/dto/update-review.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min, Max, Length } from 'class-validator';

export class UpdateReviewDto {
  @ApiPropertyOptional({
    description: 'Updated rating score from 1 (worst) to 5 (best)',
    example: 5,
    minimum: 1,
    maximum: 5,
  })
  @IsOptional()
  @IsInt()
  @Min(1, { message: 'rating must be at least 1' })
  @Max(5, { message: 'rating must be at most 5' })
  rating?: number;

  @ApiPropertyOptional({
    description: 'Updated review comment (pass null to clear)',
    example: 'Even better after extended use!',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @Length(0, 1000, { message: 'comment must not exceed 1000 characters' })
  comment?: string;
}
