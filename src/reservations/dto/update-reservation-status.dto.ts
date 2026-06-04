// src/reservations/dto/update-reservation-status.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { ReservationStatus } from '@prisma/client';

export class UpdateReservationStatusDto {
  @ApiProperty({
    description: 'New reservation status',
    enum: ReservationStatus,
    example: ReservationStatus.CONFIRMED,
  })
  @IsEnum(ReservationStatus, {
    message: `status must be one of: ${Object.values(ReservationStatus).join(', ')}`,
  })
  status: ReservationStatus;
}
