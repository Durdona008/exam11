// src/products/products.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const mockCategory = {
  id: 'cat-uuid-1',
  name: 'Electronics',
  image: null,
};

const mockProduct = {
  id: 'prod-uuid-1',
  name: 'iPhone 15 Pro',
  description: 'Latest iPhone',
  price: new Prisma.Decimal('999.99'),
  image: 'https://example.com/iphone.png',
  isAvailable: true,
  categoryId: 'cat-uuid-1',
  createdAt: new Date(),
  updatedAt: new Date(),
  category: mockCategory,
};

const mockPrisma = {
  product: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  category: {
    findUnique: jest.fn(),
  },
};

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── create ────────────────────────────────────────────────────────────────
  describe('create', () => {
    it('should create a product successfully', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.product.create.mockResolvedValue(mockProduct);

      const result = await service.create({
        name: 'iPhone 15 Pro',
        price: 999.99,
        categoryId: 'cat-uuid-1',
      });

      expect(result).toHaveProperty('id');
      expect(result.price).toBe(999.99);
      expect(typeof result.price).toBe('number');
      expect(mockPrisma.product.create).toHaveBeenCalledTimes(1);
    });

    it('should throw BadRequestException if category does not exist', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.create({ name: 'Test', price: 10, categoryId: 'bad-uuid' }),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.product.create).not.toHaveBeenCalled();
    });

    it('should set description and image to null if not provided', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.product.create.mockResolvedValue({
        ...mockProduct,
        description: null,
        image: null,
      });

      const result = await service.create({
        name: 'Test Product',
        price: 49.99,
        categoryId: 'cat-uuid-1',
      });

      expect(result.description).toBeNull();
      expect(result.image).toBeNull();
    });

    it('should default isAvailable to true', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.product.create.mockResolvedValue(mockProduct);

      await service.create({
        name: 'iPhone 15 Pro',
        price: 999.99,
        categoryId: 'cat-uuid-1',
      });

      expect(mockPrisma.product.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ isAvailable: true }),
        }),
      );
    });
  });

  // ─── findAll ───────────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('should return paginated products', async () => {
      mockPrisma.product.findMany.mockResolvedValue([mockProduct]);
      mockPrisma.product.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.meta.totalPages).toBe(1);
      expect(result.meta.hasNextPage).toBe(false);
    });

    it('should cap limit at 100', async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 9999 });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
    });

    it('should apply search filter to name and description', async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10, search: 'iPhone' });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { name: { contains: 'iPhone', mode: 'insensitive' } },
              { description: { contains: 'iPhone', mode: 'insensitive' } },
            ],
          }),
        }),
      );
    });

    it('should apply price range filter', async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10, minPrice: 100, maxPrice: 500 });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            price: expect.objectContaining({
              gte: expect.any(Prisma.Decimal),
              lte: expect.any(Prisma.Decimal),
            }),
          }),
        }),
      );
    });

    it('should apply isAvailable filter', async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10, isAvailable: true });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isAvailable: true }),
        }),
      );
    });

    it('should serialize price as number', async () => {
      mockPrisma.product.findMany.mockResolvedValue([mockProduct]);
      mockPrisma.product.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });
      expect(typeof result.data[0].price).toBe('number');
    });
  });

  // ─── findOne ───────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('should return a product by id', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);

      const result = await service.findOne('prod-uuid-1');
      expect(result.id).toBe('prod-uuid-1');
      expect(typeof result.price).toBe('number');
    });

    it('should throw NotFoundException for non-existent product', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(service.findOne('not-found')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ─── findByCategory ────────────────────────────────────────────────────────
  describe('findByCategory', () => {
    it('should return products for a valid category', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.product.findMany.mockResolvedValue([mockProduct]);
      mockPrisma.product.count.mockResolvedValue(1);

      const result = await service.findByCategory('cat-uuid-1', {
        page: 1,
        limit: 10,
      });

      expect(result.data).toHaveLength(1);
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ categoryId: 'cat-uuid-1' }),
        }),
      );
    });

    it('should throw BadRequestException for non-existent category', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.findByCategory('bad-cat-id', { page: 1, limit: 10 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── update ────────────────────────────────────────────────────────────────
  describe('update', () => {
    it('should update a product successfully', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.product.update.mockResolvedValue({
        ...mockProduct,
        name: 'iPhone 15 Pro Max',
        price: new Prisma.Decimal('1199.99'),
      });

      const result = await service.update('prod-uuid-1', {
        name: 'iPhone 15 Pro Max',
        price: 1199.99,
      });

      expect(result.name).toBe('iPhone 15 Pro Max');
      expect(result.price).toBe(1199.99);
    });

    it('should throw NotFoundException if product does not exist', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(
        service.update('not-found', { name: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should validate new categoryId if provided', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.update('prod-uuid-1', { categoryId: 'bad-cat-id' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow clearing nullable fields', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.product.update.mockResolvedValue({
        ...mockProduct,
        description: null,
        image: null,
      });

      const result = await service.update('prod-uuid-1', {
        description: null,
        image: null,
      });

      expect(result.description).toBeNull();
      expect(result.image).toBeNull();
    });
  });

  // ─── remove ────────────────────────────────────────────────────────────────
  describe('remove', () => {
    it('should delete a product successfully', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.product.delete.mockResolvedValue(mockProduct);

      const result = await service.remove('prod-uuid-1');

      expect(result.message).toContain('deleted successfully');
      expect(mockPrisma.product.delete).toHaveBeenCalledWith({
        where: { id: 'prod-uuid-1' },
      });
    });

    it('should throw NotFoundException if product does not exist', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(service.remove('not-found')).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.product.delete).not.toHaveBeenCalled();
    });
  });
});
