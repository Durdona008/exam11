// src/products/products.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';

// Select shape reused across queries
const PRODUCT_SELECT = {
  id: true,
  name: true,
  description: true,
  price: true,
  image: true,
  isAvailable: true,
  categoryId: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: {
      id: true,
      name: true,
      image: true,
    },
  },
} satisfies Prisma.ProductSelect;

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Create ────────────────────────────────────────────────────────────────
  async create(dto: CreateProductDto) {
    // Verify category exists
    await this.ensureCategoryExists(dto.categoryId);

    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        price: new Prisma.Decimal(dto.price),
        image: dto.image ?? null,
        isAvailable: dto.isAvailable ?? true,
        categoryId: dto.categoryId,
      },
      select: PRODUCT_SELECT,
    });

    this.logger.log(`Product created: "${product.name}" (${product.id})`);
    return this.serializeProduct(product);
  }

  // ─── Find All (paginated, filterable, sortable) ────────────────────────────
  async findAll(query: ProductQueryDto) {
    const {
      page = 1,
      limit = 10,
      search,
      isAvailable,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * Math.min(limit, 100);
    const take = Math.min(limit, 100);

    // Build where clause
    const where: Prisma.ProductWhereInput = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(isAvailable !== undefined && { isAvailable }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: new Prisma.Decimal(minPrice) }),
          ...(maxPrice !== undefined && { lte: new Prisma.Decimal(maxPrice) }),
        },
      }),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        select: PRODUCT_SELECT,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map((p) => this.serializeProduct(p)),
      meta: {
        total,
        page: +page,
        limit: take,
        totalPages: Math.ceil(total / take),
        hasNextPage: +page < Math.ceil(total / take),
        hasPreviousPage: +page > 1,
      },
    };
  }

  // ─── Find One ──────────────────────────────────────────────────────────────
  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: PRODUCT_SELECT,
    });

    if (!product) {
      throw new NotFoundException(`Product with id "${id}" not found`);
    }

    return this.serializeProduct(product);
  }

  // ─── Find By Category ──────────────────────────────────────────────────────
  async findByCategory(categoryId: string, query: ProductQueryDto) {
    // Verify category exists
    await this.ensureCategoryExists(categoryId);

    const {
      page = 1,
      limit = 10,
      search,
      isAvailable,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * Math.min(limit, 100);
    const take = Math.min(limit, 100);

    const where: Prisma.ProductWhereInput = {
      categoryId,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(isAvailable !== undefined && { isAvailable }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: new Prisma.Decimal(minPrice) }),
          ...(maxPrice !== undefined && { lte: new Prisma.Decimal(maxPrice) }),
        },
      }),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        select: PRODUCT_SELECT,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map((p) => this.serializeProduct(p)),
      meta: {
        total,
        page: +page,
        limit: take,
        totalPages: Math.ceil(total / take),
        hasNextPage: +page < Math.ceil(total / take),
        hasPreviousPage: +page > 1,
      },
    };
  }

  // ─── Update ────────────────────────────────────────────────────────────────
  async update(id: string, dto: UpdateProductDto) {
    // Ensure product exists
    await this.findOne(id);

    // Verify new category exists if being changed
    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.price !== undefined && {
          price: new Prisma.Decimal(dto.price),
        }),
        ...(dto.image !== undefined && { image: dto.image }),
        ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
      },
      select: PRODUCT_SELECT,
    });

    this.logger.log(`Product updated: "${updated.name}" (${updated.id})`);
    return this.serializeProduct(updated);
  }

  // ─── Delete ────────────────────────────────────────────────────────────────
  async remove(id: string) {
    // Ensure product exists
    await this.findOne(id);

    await this.prisma.product.delete({ where: { id } });
    this.logger.log(`Product deleted: ${id}`);

    return { message: 'Product deleted successfully' };
  }

  // ─── Private Helpers ───────────────────────────────────────────────────────
  private async ensureCategoryExists(categoryId: string) {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException(
        `Category with id "${categoryId}" does not exist`,
      );
    }

    return category;
  }

  /**
   * Convert Prisma Decimal → plain number for clean JSON output.
   * Also ensures type safety for the response.
   */
  private serializeProduct(product: any) {
    return {
      ...product,
      price: parseFloat(product.price.toString()),
    };
  }
}
