import { IsIsoDateTime } from '../../common/validation/is-iso-date-time.js'

export class SlotsQueryDto {
  @IsIsoDateTime('Start of the range (inclusive).')
  from: string

  @IsIsoDateTime('End of the range (exclusive). At most 31 days after `from`.')
  to: string
}
