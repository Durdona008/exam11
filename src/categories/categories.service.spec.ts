// src/categories/categories.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { PrismaService } from '../prisma/prisma.service';

const mockCategory = {
  id: 'cat-uuid-1',
  name: 'Electronics',
  image: 'https://example.com/electronics.png',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockPrisma = {
  category: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('CategoriesService', () => {
  let service: CategoriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── create ────────────────────────────────────────────────────────────────
  describe('create', () => {
    it('should create a category successfully', async () => {
      mockPrisma.category.findFirst.mockResolvedValue(null);
      mockPrisma.category.create.mockResolvedValue(mockCategory);

      const result = await service.create({
        name: 'Electronics',
        image: 'https://example.com/electronics.png',
      });

      expect(result).toEqual(mockCategory);
      expect(mockPrisma.category.create).toHaveBeenCalledWith({
        data: { name: 'Electronics', image: 'https://example.com/electronics.png' },
      });
    });

    it('should throw ConflictException for duplicate name', async () => {
      mockPrisma.category.findFirst.mockResolvedValue(mockCategory);

      await expect(service.create({ name: 'Electronics' })).rejects.toThrow(
        ConflictException,
      );
      expect(mockPrisma.category.create).not.toHaveBeenCalled();
    });

    it('should create category without image', async () => {
      mockPrisma.category.findFirst.mockResolvedValue(null);
      mockPrisma.category.create.mockResolvedValue({
        ...mockCategory,
        image: null,
      });

      const result = await service.create({ name: 'Electronics' });
      expect(result.image).toBeNull();
    });
  });

  // ─── findAll ───────────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('should return paginated categories', async () => {
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);
      mockPrisma.category.count.mockResolvedValue(1);

      const result = await service.findAll(1, 10);

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.meta.page).toBe(1);
      expect(result.meta.totalPages).toBe(1);
      expect(result.meta.hasNextPage).toBe(false);
      expect(result.meta.hasPreviousPage).toBe(false);
    });

    it('should apply search filter', async () => {
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);
      mockPrisma.category.count.mockResolvedValue(1);

      await service.findAll(1, 10, 'Elec');

      expect(mockPrisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { name: { contains: 'Elec', mode: 'insensitive' } },
        }),
      );
    });

    it('should compute correct pagination meta', async () => {
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);
      mockPrisma.category.count.mockResolvedValue(25);

      const result = await service.findAll(2, 10);
      expect(result.meta.totalPages).toBe(3);
      expect(result.meta.hasNextPage).toBe(true);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  // ─── findOne ───────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('should return a category by id', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);

      const result = await service.findOne('cat-uuid-1');
      expect(result).toEqual(mockCategory);
    });

    it('should throw NotFoundException for non-existent id', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ─── update ────────────────────────────────────────────────────────────────
  describe('update', () => {
    it('should update a category successfully', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.category.findFirst.mockResolvedValue(null);
      mockPrisma.category.update.mockResolvedValue({
        ...mockCategory,
        name: 'Updated Electronics',
      });

      const result = await service.update('cat-uuid-1', {
        name: 'Updated Electronics',
      });

      expect(result.name).toBe('Updated Electronics');
    });

    it('should throw NotFoundException if category does not exist', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.update('not-found', { name: 'Test' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if new name is taken by another category', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.category.findFirst.mockResolvedValue({
        ...mockCategory,
        id: 'other-cat-uuid',
      });

      await expect(
        service.update('cat-uuid-1', { name: 'Electronics' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow setting image to null', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.category.update.mockResolvedValue({
        ...mockCategory,
        image: null,
      });

      const result = await service.update('cat-uuid-1', { image: null });
      expect(result.image).toBeNull();
    });
  });

  // ─── remove ────────────────────────────────────────────────────────────────
  describe('remove', () => {
    it('should delete a category successfully', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);
      mockPrisma.category.delete.mockResolvedValue(mockCategory);

      const result = await service.remove('cat-uuid-1');
      expect(result.message).toContain('deleted successfully');
      expect(mockPrisma.category.delete).toHaveBeenCalledWith({
        where: { id: 'cat-uuid-1' },
      });
    });

    it('should throw NotFoundException if category does not exist', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(service.remove('not-found')).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.category.delete).not.toHaveBeenCalled();
    });
  });
});
