// src/reservations/dto/create-reservation.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsInt,
  Min,
  Max,
  IsDateString,
  IsOptional,
  Matches,
  Length,
} from 'class-validator';

export class CreateReservationDto {
  @ApiProperty({
    description: 'Full name of the guest',
    example: 'John Doe',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  fullName: string;

  @ApiProperty({
    description: 'Contact phone number',
    example: '+998901234567',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[0-9\s\-().]{7,20}$/, {
    message: 'phone must be a valid phone number',
  })
  phone: string;

  @ApiProperty({
    description: 'Number of guests',
    example: 4,
    minimum: 1,
    maximum: 50,
  })
  @IsInt()
  @Min(1)
  @Max(50)
  guestsCount: number;

  @ApiProperty({
    description: 'Date of the reservation (ISO 8601 date string)',
    example: '2025-12-31',
  })
  @IsDateString()
  reservationDate: string;

  @ApiProperty({
    description: 'Time of the reservation (HH:mm format)',
    example: '19:30',
  })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'reservationTime must be in HH:mm format (e.g. 19:30)',
  })
  reservationTime: string;

  @ApiPropertyOptional({
    description: 'Any special requests or notes',
    example: 'Window table preferred, celebrating anniversary',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  specialRequest?: string;
}
