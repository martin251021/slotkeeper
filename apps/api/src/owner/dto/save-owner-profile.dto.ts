import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsIn, IsString, IsTimeZone, Length, Matches } from 'class-validator'
import { SLOT_DURATIONS, type SlotDuration } from '../../users/user.entity.js'

/** What the owner fills in on onboarding and in settings. The email comes from the session. */
export class SaveOwnerProfileDto {
  @ApiProperty({ example: 'Jana Nováková', minLength: 1, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 80)
  name: string

  @ApiProperty({
    example: 'jana',
    pattern: '^[a-z0-9-]{3,40}$',
    description: 'Address of the public booking page: /u/{slug}.',
  })
  @Matches(/^[a-z0-9-]{3,40}$/, {
    message: 'slug must be 3–40 characters: lowercase letters, digits or hyphens',
  })
  slug: string

  @ApiProperty({ example: 'Europe/Bratislava', description: 'IANA time zone.' })
  @IsTimeZone()
  timezone: string

  @ApiProperty({ enum: SLOT_DURATIONS, example: 30 })
  @IsIn(SLOT_DURATIONS)
  slotDurationMinutes: SlotDuration
}
