// src/products/products.controller.ts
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
  ApiQuery,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import {
  ProductResponseDto,
  PaginatedProductsDto,
} from './dto/product-response.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('products')
@Controller({ path: 'products', version: '1' })
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // ─── POST /products ────────────────────────────────────────────────────────
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create a new product',
    description: `**Admin only.**  
Creates a new product and links it to an existing category.  
- \`categoryId\` must reference a valid existing category.  
- \`price\` supports up to 2 decimal places.`,
  })
  @ApiBody({ type: CreateProductDto })
  @ApiResponse({
    status: 201,
    description: 'Product created successfully',
    type: ProductResponseDto,
    schema: {
      example: {
        success: true,
        statusCode: 201,
        message: 'Request successful',
        data: {
          id: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
          name: 'iPhone 15 Pro',
          description: 'The latest iPhone with A17 Pro chip.',
          price: 999.99,
          image: 'https://example.com/iphone15.png',
          isAvailable: true,
          categoryId: '550e8400-e29b-41d4-a716-446655440000',
          category: { id: '550e...', name: 'Electronics', image: null },
          createdAt: '2024-01-15T10:30:00.000Z',
          updatedAt: '2024-01-15T10:30:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Validation failed or categoryId not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  async create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  // ─── GET /products ─────────────────────────────────────────────────────────
  @Get()
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all products',
    description: `Returns a paginated, filterable, sortable list of products.  
**Filters:** search (name/description), isAvailable, minPrice, maxPrice.  
**Sort:** name, price, createdAt, updatedAt — asc or desc.`,
  })
  @ApiResponse({
    status: 200,
    description: 'Products list retrieved',
    type: PaginatedProductsDto,
  })
  async findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  // ─── GET /products/category/:categoryId ───────────────────────────────────
  // NOTE: this route is placed BEFORE /:id to avoid "category" being
  // treated as a UUID param by ParseUUIDPipe.
  @Get('category/:categoryId')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get products by category',
    description: 'Returns all products belonging to the specified category. Supports the same filters as GET /products.',
  })
  @ApiParam({
    name: 'categoryId',
    description: 'Category UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Products by category retrieved',
    type: PaginatedProductsDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid UUID or category not found' })
  async findByCategory(
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Query() query: ProductQueryDto,
  ) {
    return this.productsService.findByCategory(categoryId, query);
  }

  // ─── GET /products/:id ─────────────────────────────────────────────────────
  @Get(':id')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get a single product by ID',
    description: 'Returns a single product with its category information.',
  })
  @ApiParam({
    name: 'id',
    description: 'Product UUID',
    example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
  })
  @ApiResponse({
    status: 200,
    description: 'Product retrieved',
    type: ProductResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid UUID format' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findOne(id);
  }

  // ─── PATCH /products/:id ───────────────────────────────────────────────────
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update a product',
    description: `**Admin only.**  
All fields are optional. Only provided fields are updated.  
- Pass \`image: null\` or \`description: null\` to clear those fields.  
- Providing a new \`categoryId\` moves the product to another category.`,
  })
  @ApiParam({
    name: 'id',
    description: 'Product UUID',
    example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
  })
  @ApiBody({ type: UpdateProductDto })
  @ApiResponse({
    status: 200,
    description: 'Product updated successfully',
    type: ProductResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation failed or categoryId not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.update(id, dto);
  }

  // ─── DELETE /products/:id ──────────────────────────────────────────────────
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Delete a product',
    description: '**Admin only.** Permanently deletes a product.',
  })
  @ApiParam({
    name: 'id',
    description: 'Product UUID',
    example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
  })
  @ApiResponse({
    status: 200,
    description: 'Product deleted successfully',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: { message: 'Product deleted successfully' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.remove(id);
  }
}
