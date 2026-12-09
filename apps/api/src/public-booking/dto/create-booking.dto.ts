import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'
import { IsIsoDateTime } from '../../common/validation/is-iso-date-time.js'

export class CreateBookingDto {
  @IsIsoDateTime('Start of one of the slots returned by the slots endpoint.')
  startsAt: string

  @ApiProperty({ example: 'Jana Nováková', maxLength: 100 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  guestName: string

  @ApiProperty({ example: 'jana@example.com', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  guestEmail: string

  /**
   * Not validated as a time zone here: a zone the server does not know (newer tzdata in the
   * browser, or `Etc/Unknown`) must not block the booking. The service drops it instead.
   */
  @ApiPropertyOptional({
    example: 'Europe/Bratislava',
    maxLength: 64,
    description:
      "The guest's IANA time zone (from the browser); emails show times in it. " +
      "Ignored if unknown: the owner's time zone is used then.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  guestTimezone?: string
}
