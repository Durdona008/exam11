// src/reservations/reservations.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma, ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto';
import { ReservationQueryDto } from './dto/reservation-query.dto';

// Reusable select shape
const RESERVATION_SELECT = {
  id: true,
  fullName: true,
  phone: true,
  guestsCount: true,
  reservationDate: true,
  reservationTime: true,
  specialRequest: true,
  status: true,
  createdAt: true,
} satisfies Prisma.ReservationSelect;

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Create (Customer) ─────────────────────────────────────────────────────
  async create(dto: CreateReservationDto) {
    const reservationDate = new Date(dto.reservationDate);

    // Prevent past-date bookings
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (reservationDate < today) {
      throw new BadRequestException('Reservation date cannot be in the past');
    }

    const reservation = await this.prisma.reservation.create({
      data: {
        fullName: dto.fullName,
        phone: dto.phone,
        guestsCount: dto.guestsCount,
        reservationDate,
        reservationTime: dto.reservationTime,
        specialRequest: dto.specialRequest ?? null,
        status: ReservationStatus.PENDING,
      },
      select: RESERVATION_SELECT,
    });

    this.logger.log(
      `Reservation created: "${reservation.fullName}" for ${dto.reservationDate} ${dto.reservationTime} (${reservation.id})`,
    );

    return reservation;
  }

  // ─── Find All (Admin) ──────────────────────────────────────────────────────
  async findAll(query: ReservationQueryDto) {
    const { page = 1, limit = 10, status, dateFrom, dateTo } = query;

    const skip = (page - 1) * Math.min(limit, 100);
    const take = Math.min(limit, 100);

    const where: Prisma.ReservationWhereInput = {
      ...(status && { status }),
      ...((dateFrom || dateTo) && {
        reservationDate: {
          ...(dateFrom && { gte: new Date(dateFrom) }),
          ...(dateTo && { lte: new Date(dateTo) }),
        },
      }),
    };

    const [reservations, total] = await Promise.all([
      this.prisma.reservation.findMany({
        where,
        skip,
        take,
        orderBy: [{ reservationDate: 'asc' }, { reservationTime: 'asc' }],
        select: RESERVATION_SELECT,
      }),
      this.prisma.reservation.count({ where }),
    ]);

    return {
      data: reservations,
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

  // ─── Find One (Admin) ──────────────────────────────────────────────────────
  async findOne(id: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      select: RESERVATION_SELECT,
    });

    if (!reservation) {
      throw new NotFoundException(`Reservation with id "${id}" not found`);
    }

    return reservation;
  }

  // ─── Update Status (Admin) ─────────────────────────────────────────────────
  async updateStatus(id: string, dto: UpdateReservationStatusDto) {
    // Ensure reservation exists
    const existing = await this.findOne(id);

    // Guard: cannot change status of already CANCELLED or COMPLETED reservations
    if (
      existing.status === ReservationStatus.CANCELLED ||
      existing.status === ReservationStatus.COMPLETED
    ) {
      throw new BadRequestException(
        `Cannot change status of a ${existing.status.toLowerCase()} reservation`,
      );
    }

    const updated = await this.prisma.reservation.update({
      where: { id },
      data: { status: dto.status },
      select: RESERVATION_SELECT,
    });

    this.logger.log(
      `Reservation ${id} status changed: ${existing.status} → ${dto.status}`,
    );

    return updated;
  }

  // ─── Delete (Admin) ────────────────────────────────────────────────────────
  async remove(id: string) {
    // Ensure reservation exists
    await this.findOne(id);

    await this.prisma.reservation.delete({ where: { id } });
    this.logger.log(`Reservation deleted: ${id}`);

    return { message: 'Reservation deleted successfully' };
  }
}
