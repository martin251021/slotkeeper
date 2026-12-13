import { ApiProperty } from '@nestjs/swagger'
import { PublicProfileDto } from '../../public-booking/dto/public-booking.responses.js'
import { MIN_NOTICES, type MinNotice, type User } from '../../users/user.entity.js'

/** The signed-in owner's own profile: the public one plus the email. */
export class OwnerProfileDto extends PublicProfileDto {
  @ApiProperty({ example: 'jana@example.com' })
  email: string

  @ApiProperty({
    description: 'Whether onboarding is finished: false until the weekly hours are first saved.',
  })
  onboarded: boolean

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://meet.google.com/abc-defg-hij',
    description:
      'The address, or the video call link (null: the owner sends one to each guest). ' +
      'Private: never on the public page.',
  })
  locationDetails: string | null

  @ApiProperty({
    enum: MIN_NOTICES,
    example: 120,
    description: 'How long before its start a meeting can still be booked, in minutes.',
  })
  minNoticeMinutes: MinNotice

  static override from(user: User): OwnerProfileDto {
    return {
      ...PublicProfileDto.from(user),
      email: user.email,
      onboarded: !!user.onboardedAt,
      locationDetails: user.locationDetails,
      minNoticeMinutes: user.minNoticeMinutes,
    }
  }
}
