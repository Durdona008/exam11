// src/reservations/reservations.controller.ts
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
import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto';
import { ReservationResponseDto } from './dto/reservation-response.dto';
import { ReservationQueryDto } from './dto/reservation-query.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('reservations')
@Controller({ path: 'reservations', version: '1' })
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  // ─── POST /reservations (Public — Customer) ────────────────────────────────
  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new reservation',
    description: `**Public endpoint — no authentication required.**  
Customers submit a reservation request. The initial status is always \`PENDING\`.  
- \`reservationDate\` must be today or in the future (ISO date string, e.g. \`2025-12-31\`).  
- \`reservationTime\` must follow **HH:mm** format (e.g. \`19:30\`).  
- \`guestsCount\` is between 1 and 50.`,
  })
  @ApiBody({ type: CreateReservationDto })
  @ApiResponse({
    status: 201,
    description: 'Reservation created successfully',
    type: ReservationResponseDto,
    schema: {
      example: {
        success: true,
        statusCode: 201,
        message: 'Request successful',
        data: {
          id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          fullName: 'John Doe',
          phone: '+998901234567',
          guestsCount: 4,
          reservationDate: '2025-12-31T00:00:00.000Z',
          reservationTime: '19:30',
          specialRequest: 'Window table preferred',
          status: 'PENDING',
          createdAt: '2025-10-01T12:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Validation failed or past date provided' })
  async create(@Body() dto: CreateReservationDto) {
    return this.reservationsService.create(dto);
  }

  // ─── GET /reservations (Admin) ─────────────────────────────────────────────
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get all reservations',
    description: `**Admin only.**  
Returns a paginated list of all reservations.  
Filter by \`status\`, \`dateFrom\`, and \`dateTo\`.  
Results are ordered by date and time ascending.`,
  })
  @ApiResponse({
    status: 200,
    description: 'Reservations list retrieved',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: {
          data: [
            {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              fullName: 'John Doe',
              phone: '+998901234567',
              guestsCount: 4,
              reservationDate: '2025-12-31T00:00:00.000Z',
              reservationTime: '19:30',
              specialRequest: null,
              status: 'PENDING',
              createdAt: '2025-10-01T12:00:00.000Z',
            },
          ],
          meta: {
            total: 1,
            page: 1,
            limit: 10,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  async findAll(@Query() query: ReservationQueryDto) {
    return this.reservationsService.findAll(query);
  }

  // ─── GET /reservations/:id (Admin) ────────────────────────────────────────
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get a single reservation by ID',
    description: '**Admin only.** Returns full details of a single reservation.',
  })
  @ApiParam({
    name: 'id',
    description: 'Reservation UUID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Reservation retrieved',
    type: ReservationResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid UUID format' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  @ApiResponse({ status: 404, description: 'Reservation not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.reservationsService.findOne(id);
  }

  // ─── PATCH /reservations/:id/status (Admin) ───────────────────────────────
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Change reservation status',
    description: `**Admin only.**  
Updates the status of an existing reservation.  
- Valid transitions: \`PENDING → CONFIRMED | CANCELLED\`, \`CONFIRMED → COMPLETED | CANCELLED\`.  
- Status cannot be changed once it is \`CANCELLED\` or \`COMPLETED\`.`,
  })
  @ApiParam({
    name: 'id',
    description: 'Reservation UUID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiBody({ type: UpdateReservationStatusDto })
  @ApiResponse({
    status: 200,
    description: 'Reservation status updated',
    type: ReservationResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid status or terminal state transition' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  @ApiResponse({ status: 404, description: 'Reservation not found' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReservationStatusDto,
  ) {
    return this.reservationsService.updateStatus(id, dto);
  }

  // ─── DELETE /reservations/:id (Admin) ─────────────────────────────────────
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Delete a reservation',
    description: '**Admin only.** Permanently deletes a reservation record.',
  })
  @ApiParam({
    name: 'id',
    description: 'Reservation UUID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Reservation deleted successfully',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: { message: 'Reservation deleted successfully' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admins only' })
  @ApiResponse({ status: 404, description: 'Reservation not found' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.reservationsService.remove(id);
  }
}
