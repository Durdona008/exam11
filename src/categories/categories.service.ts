// src/categories/categories.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Create ────────────────────────────────────────────────────────────────
  async create(dto: CreateCategoryDto) {
    // Check name uniqueness (case-insensitive)
    const existing = await this.prisma.category.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
    });

    if (existing) {
      throw new ConflictException(
        `Category with name "${dto.name}" already exists`,
      );
    }

    const category = await this.prisma.category.create({
      data: {
        name: dto.name,
        image: dto.image ?? null,
      },
    });

    this.logger.log(`Category created: "${category.name}" (${category.id})`);
    return category;
  }

  // ─── Find All (paginated + optional search) ────────────────────────────────
  async findAll(page = 1, limit = 10, search?: string) {
    const skip = (page - 1) * limit;

    const where = search
      ? { name: { contains: search, mode: 'insensitive' as const } }
      : {};

    const [categories, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.category.count({ where }),
    ]);

    return {
      data: categories,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }

  // ─── Find One ──────────────────────────────────────────────────────────────
  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with id "${id}" not found`);
    }

    return category;
  }

  // ─── Update ────────────────────────────────────────────────────────────────
  async update(id: string, dto: UpdateCategoryDto) {
    // Ensure category exists
    await this.findOne(id);

    // Check name uniqueness if name is being changed
    if (dto.name) {
      const duplicate = await this.prisma.category.findFirst({
        where: {
          name: { equals: dto.name, mode: 'insensitive' },
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new ConflictException(
          `Category with name "${dto.name}" already exists`,
        );
      }
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.image !== undefined && { image: dto.image }),
      },
    });

    this.logger.log(`Category updated: "${updated.name}" (${updated.id})`);
    return updated;
  }

  // ─── Delete ────────────────────────────────────────────────────────────────
  async remove(id: string) {
    // Ensure category exists
    await this.findOne(id);

    await this.prisma.category.delete({ where: { id } });
    this.logger.log(`Category deleted: ${id}`);

    return { message: 'Category deleted successfully' };
  }
}
