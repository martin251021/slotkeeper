import { ApiProperty } from '@nestjs/swagger'
import { PublicProfileDto } from '../../public-booking/dto/public-booking.responses.js'
import type { User } from '../../users/user.entity.js'

/** The signed-in owner's own profile: the public one plus the email. */
export class OwnerProfileDto extends PublicProfileDto {
  @ApiProperty({ example: 'jana@example.com' })
  email: string

  @ApiProperty({
    description: 'Whether onboarding is finished: false until the weekly hours are first saved.',
  })
  onboarded: boolean

  static override from(user: User): OwnerProfileDto {
    return { ...PublicProfileDto.from(user), email: user.email, onboarded: !!user.onboardedAt }
  }
}
