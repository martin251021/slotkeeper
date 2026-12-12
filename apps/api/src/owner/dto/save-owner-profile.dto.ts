import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsIn,
  IsOptional,
  IsString,
  IsTimeZone,
  isURL,
  Length,
  Matches,
  MaxLength,
  ValidateBy,
  ValidateIf,
} from 'class-validator'
import {
  LOCATION_KINDS,
  type LocationKind,
  SLOT_DURATIONS,
  type SlotDuration,
} from '../../users/user.entity.js'

/** A video call link must be one guests can open: an https URL. */
const IsVideoLinkWhenVideo = (): PropertyDecorator =>
  ValidateBy({
    name: 'isVideoLinkWhenVideo',
    validator: {
      validate: (value, args) => {
        if ((args?.object as SaveOwnerProfileDto | undefined)?.locationKind !== 'video') return true
        return (
          typeof value === 'string' &&
          isURL(value, { protocols: ['https'], require_protocol: true })
        )
      },
      defaultMessage: () => 'Enter the video call link, starting with https://',
    },
  })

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

  @ApiProperty({
    enum: LOCATION_KINDS,
    nullable: true,
    required: false,
    description: 'Where the owner meets guests. Left out or null: no location.',
  })
  @IsOptional()
  @IsIn(LOCATION_KINDS)
  locationKind?: LocationKind | null

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    maxLength: 300,
    example: 'https://meet.google.com/abc-defg-hij',
    description:
      'The address (required in person) or the video call link (https, optional: without it ' +
      'the owner sends a link to each guest). Ignored without a location kind.',
  })
  // Trimmed; an empty field means no link.
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value))
  @ValidateIf(
    ({ locationKind, locationDetails }: SaveOwnerProfileDto) =>
      locationKind === 'in_person' || (locationKind === 'video' && locationDetails != null),
  )
  @IsString({ message: 'Enter the address of the meeting' })
  @MaxLength(300, { message: 'The link or address must be at most 300 characters' })
  @IsVideoLinkWhenVideo()
  locationDetails?: string | null
}
