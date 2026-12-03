import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator'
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
}
