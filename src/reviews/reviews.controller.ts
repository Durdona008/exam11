// src/reviews/reviews.controller.ts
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
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewResponseDto, ProductReviewsResponseDto } from './dto/review-response.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/auth.guard';

@ApiTags('reviews')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'reviews', version: '1' })
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // ─── POST /reviews ─────────────────────────────────────────────────────────
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create a product review',
    description: `**Authenticated users only.**  
Submit a review for a product.

**Rules:**
- Each user can review a product only **once**. Use \`PATCH /reviews/:id\` to update.
- The product must exist and be available (\`isAvailable: true\`).
- \`rating\` must be an integer between **1** and **5**.
- \`comment\` is optional and up to 1000 characters.`,
  })
  @ApiBody({ type: CreateReviewDto })
  @ApiResponse({
    status: 201,
    description: 'Review created successfully',
    type: ReviewResponseDto,
    schema: {
      example: {
        success: true,
        statusCode: 201,
        data: {
          id: 'r1e2v3i4-e5w6-7890-abcd-ef1234567890',
          userId: 'user-uuid',
          user: {
            id: 'user-uuid',
            username: 'johndoe',
            firstName: 'John',
            lastName: 'Doe',
          },
          productId: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
          product: {
            id: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
            name: 'iPhone 15 Pro',
            image: null,
          },
          rating: 4,
          comment: 'Great product, very satisfied with the quality!',
          createdAt: '2025-10-01T12:00:00.000Z',
          updatedAt: '2025-10-01T12:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Validation error or unavailable product' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  @ApiResponse({ status: 409, description: 'You have already reviewed this product' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(userId, dto);
  }

  // ─── GET /reviews/product/:productId (Public) ──────────────────────────────
  @Get('product/:productId')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all reviews for a product',
    description: `**Public — no authentication required.**  
Returns a paginated list of reviews for the specified product.

**Includes in \`meta\`:**
- \`averageRating\` — average star score (rounded to 1 decimal)
- \`ratingDistribution\` — count of reviews per star rating (1–5)

**Filterable** by exact \`rating\`.  
**Sortable** by \`createdAt\`, \`rating\`, or \`updatedAt\`.`,
  })
  @ApiParam({
    name: 'productId',
    description: 'Product UUID',
    example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
  })
  @ApiResponse({
    status: 200,
    description: 'Product reviews retrieved',
    type: ProductReviewsResponseDto,
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: {
          data: [
            {
              id: 'r1e2v3i4-e5w6-7890-abcd-ef1234567890',
              userId: 'user-uuid',
              user: { id: 'user-uuid', username: 'johndoe', firstName: 'John', lastName: 'Doe' },
              productId: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
              product: { id: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234', name: 'iPhone 15 Pro', image: null },
              rating: 4,
              comment: 'Great product!',
              createdAt: '2025-10-01T12:00:00.000Z',
              updatedAt: '2025-10-01T12:00:00.000Z',
            },
          ],
          meta: {
            total: 42,
            page: 1,
            limit: 10,
            totalPages: 5,
            hasNextPage: true,
            hasPreviousPage: false,
            averageRating: 4.3,
            ratingDistribution: { '1': 1, '2': 2, '3': 5, '4': 14, '5': 20 },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid UUID format' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findByProduct(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Query() query: ReviewQueryDto,
  ) {
    return this.reviewsService.findByProduct(productId, query);
  }

  // ─── PATCH /reviews/:id ────────────────────────────────────────────────────
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update your review',
    description: `**Owner only** (Admin can also update any review).  
Update the \`rating\` and/or \`comment\` of an existing review.  
At least one field must be provided.`,
  })
  @ApiParam({
    name: 'id',
    description: 'Review UUID',
    example: 'r1e2v3i4-e5w6-7890-abcd-ef1234567890',
  })
  @ApiBody({ type: UpdateReviewDto })
  @ApiResponse({
    status: 200,
    description: 'Review updated successfully',
    type: ReviewResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation error or no fields provided' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — not the review owner' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReviewDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: Role,
  ) {
    return this.reviewsService.update(id, dto, userId, role);
  }

  // ─── DELETE /reviews/:id ───────────────────────────────────────────────────
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Delete a review',
    description: `**Owner or Admin.**  
Permanently deletes the review.  
- Regular users may only delete their own reviews.  
- Admins may delete any review.`,
  })
  @ApiParam({
    name: 'id',
    description: 'Review UUID',
    example: 'r1e2v3i4-e5w6-7890-abcd-ef1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Review deleted successfully',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: { message: 'Review deleted successfully' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — not the review owner' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: Role,
  ) {
    return this.reviewsService.remove(id, userId, role);
  }
}
