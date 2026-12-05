import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayMaxSize, IsArray, IsInt, Matches, Max, Min, ValidateNested } from 'class-validator'
import { MAX_WINDOWS_PER_DAY } from '../../availability/weekly-schedule.js'

/** Quarter hours from 00:00 to 23:45. */
const START = /^([01]\d|2[0-3]):(00|15|30|45)$/
/** Quarter hours from 00:15 to 24:00 (end of the day). */
const END = /^(([01]\d|2[0-3]):(00|15|30|45)|24:00)$/

/** One time range of a weekday, in the owner's local time. */
export class AvailabilityWindowDto {
  @ApiProperty({ minimum: 1, maximum: 7, example: 1, description: 'ISO weekday: 1 = Monday.' })
  @IsInt()
  @Min(1)
  @Max(7)
  weekday: number

  @ApiProperty({ example: '09:00', pattern: START.source, description: 'Local time, HH:MM.' })
  @Matches(START, { message: 'startTime must be HH:MM in 15-minute steps' })
  startTime: string

  @ApiProperty({
    example: '17:00',
    pattern: END.source,
    description: 'Local time; 24:00 = midnight.',
  })
  @Matches(END, { message: 'endTime must be HH:MM in 15-minute steps, at most 24:00' })
  endTime: string
}

/**
 * The owner's weekly schedule, replaced as a whole on save. An object rather than a bare
 * list, so that date-specific exceptions can be added next to `rules` later.
 */
export class WeeklyAvailabilityDto {
  @ApiProperty({ type: [AvailabilityWindowDto] })
  @IsArray()
  @ArrayMaxSize(7 * MAX_WINDOWS_PER_DAY)
  @ValidateNested({ each: true })
  @Type(() => AvailabilityWindowDto)
  rules: AvailabilityWindowDto[]
}
