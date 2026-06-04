// src/reviews/reviews.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';

// ─── Reusable select shape ─────────────────────────────────────────────────────
const REVIEW_SELECT = {
  id: true,
  userId: true,
  productId: true,
  rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
    },
  },
  product: {
    select: {
      id: true,
      name: true,
      image: true,
    },
  },
} satisfies Prisma.ReviewSelect;

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Create (Authenticated User) ──────────────────────────────────────────
  async create(userId: string, dto: CreateReviewDto) {
    // Validate product exists and is available
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      select: { id: true, name: true, isAvailable: true },
    });

    if (!product) {
      throw new NotFoundException(
        `Product with id "${dto.productId}" not found`,
      );
    }

    if (!product.isAvailable) {
      throw new BadRequestException(
        `Product "${product.name}" is currently unavailable`,
      );
    }

    // Enforce one-review-per-product-per-user constraint
    const existing = await this.prisma.review.findUnique({
      where: {
        unique_user_product_review: {
          userId,
          productId: dto.productId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        'You have already reviewed this product. Use PATCH to update your review.',
      );
    }

    const review = await this.prisma.review.create({
      data: {
        userId,
        productId: dto.productId,
        rating: dto.rating,
        comment: dto.comment ?? null,
      },
      select: REVIEW_SELECT,
    });

    this.logger.log(
      `Review created: ${review.id} — user ${userId} rated product ${dto.productId} → ${dto.rating}★`,
    );

    return review;
  }

  // ─── Get Reviews By Product (Public) ──────────────────────────────────────
  async findByProduct(productId: string, query: ReviewQueryDto) {
    // Verify product exists
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true },
    });

    if (!product) {
      throw new NotFoundException(
        `Product with id "${productId}" not found`,
      );
    }

    const {
      page = 1,
      limit = 10,
      rating,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * Math.min(limit, 100);
    const take = Math.min(limit, 100);

    const where: Prisma.ReviewWhereInput = {
      productId,
      ...(rating !== undefined && { rating }),
    };

    // Run reviews query + total count + aggregate stats in parallel
    const [reviews, total, aggregate] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        select: REVIEW_SELECT,
      }),
      this.prisma.review.count({ where: { productId } }),
      this.prisma.review.aggregate({
        where: { productId },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    // Build rating distribution (1–5 star counts)
    const ratingCounts = await this.prisma.review.groupBy({
      by: ['rating'],
      where: { productId },
      _count: { rating: true },
      orderBy: { rating: 'asc' },
    });

    const ratingDistribution: Record<string, number> = {
      '1': 0, '2': 0, '3': 0, '4': 0, '5': 0,
    };
    for (const row of ratingCounts) {
      ratingDistribution[String(row.rating)] = row._count.rating;
    }

    const averageRating =
      aggregate._avg.rating !== null
        ? Math.round(aggregate._avg.rating * 10) / 10
        : 0;

    return {
      data: reviews,
      meta: {
        total,
        page: +page,
        limit: take,
        totalPages: Math.ceil(total / take),
        hasNextPage: +page < Math.ceil(total / take),
        hasPreviousPage: +page > 1,
        averageRating,
        ratingDistribution,
      },
    };
  }

  // ─── Find One (internal helper) ────────────────────────────────────────────
  async findOne(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      select: REVIEW_SELECT,
    });

    if (!review) {
      throw new NotFoundException(`Review with id "${id}" not found`);
    }

    return review;
  }

  // ─── Update (Owner only) ───────────────────────────────────────────────────
  async update(
    id: string,
    dto: UpdateReviewDto,
    requesterId: string,
    requesterRole: Role,
  ) {
    const review = await this.findOne(id);

    // Only the author (or admin) may edit a review
    if (requesterRole !== Role.ADMIN && review.userId !== requesterId) {
      throw new ForbiddenException('You can only edit your own reviews');
    }

    // Require at least one field
    if (dto.rating === undefined && dto.comment === undefined) {
      throw new BadRequestException(
        'Provide at least one field to update: rating or comment',
      );
    }

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        ...(dto.rating !== undefined && { rating: dto.rating }),
        ...(dto.comment !== undefined && { comment: dto.comment }),
      },
      select: REVIEW_SELECT,
    });

    this.logger.log(
      `Review ${id} updated by user ${requesterId}`,
    );

    return updated;
  }

  // ─── Delete (Owner or Admin) ───────────────────────────────────────────────
  async remove(id: string, requesterId: string, requesterRole: Role) {
    const review = await this.findOne(id);

    // Only the author or an admin may delete a review
    if (requesterRole !== Role.ADMIN && review.userId !== requesterId) {
      throw new ForbiddenException('You can only delete your own reviews');
    }

    await this.prisma.review.delete({ where: { id } });

    this.logger.log(
      `Review ${id} deleted by user ${requesterId} (role: ${requesterRole})`,
    );

    return { message: 'Review deleted successfully' };
  }
}
