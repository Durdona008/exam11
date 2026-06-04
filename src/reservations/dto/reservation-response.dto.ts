// src/reservations/dto/reservation-response.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReservationStatus } from '@prisma/client';

export class ReservationResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'John Doe' })
  fullName: string;

  @ApiProperty({ example: '+998901234567' })
  phone: string;

  @ApiProperty({ example: 4 })
  guestsCount: number;

  @ApiProperty({ example: '2025-12-31T00:00:00.000Z' })
  reservationDate: Date;

  @ApiProperty({ example: '19:30' })
  reservationTime: string;

  @ApiPropertyOptional({ example: 'Window table preferred' })
  specialRequest: string | null;

  @ApiProperty({ enum: ReservationStatus, example: ReservationStatus.PENDING })
  status: ReservationStatus;

  @ApiProperty({ example: '2025-10-01T12:00:00.000Z' })
  createdAt: Date;
}
