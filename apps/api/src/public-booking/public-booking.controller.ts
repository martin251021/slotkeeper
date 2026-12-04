import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiSecurity,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'
import { CreateBookingDto } from './dto/create-booking.dto.js'
import { BookingCreatedDto, PublicProfileDto, SlotDto } from './dto/public-booking.responses.js'
import { SlotsQueryDto } from './dto/slots-query.dto.js'
import { PublicBookingService } from './public-booking.service.js'

/** Endpoints behind the public booking page /u/:slug. No sign-in. */
@ApiTags('public')
@ApiSecurity(INTERNAL_KEY_SCHEME)
@ApiNotFoundResponse({ description: 'No owner with this slug.' })
@ApiUnauthorizedResponse({ description: 'Missing or invalid internal API key.' })
@ApiTooManyRequestsResponse({ description: 'Too many requests for this guest.' })
@Controller('public/users/:slug')
export class PublicBookingController {
  constructor(private readonly service: PublicBookingService) {}

  @Get()
  @ApiOkResponse({ type: PublicProfileDto })
  async profile(@Param('slug') slug: string): Promise<PublicProfileDto> {
    return PublicProfileDto.from(await this.service.findOwner(slug))
  }

  @Get('slots')
  @ApiOkResponse({ type: [SlotDto], description: 'Free slots that start within [from, to).' })
  @ApiBadRequestResponse({ description: 'Invalid or too long range.' })
  async slots(@Param('slug') slug: string, @Query() query: SlotsQueryDto): Promise<SlotDto[]> {
    const slots = await this.service.listSlots(slug, new Date(query.from), new Date(query.to))
    return slots.map(SlotDto.from)
  }

  @Post('bookings')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @ApiCreatedResponse({ type: BookingCreatedDto })
  @ApiBadRequestResponse({ description: 'Invalid input, or the time is not an available slot.' })
  @ApiConflictResponse({ description: 'The slot has just been booked by someone else.' })
  async book(
    @Param('slug') slug: string,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingCreatedDto> {
    return BookingCreatedDto.fromBooking(await this.service.book(slug, dto))
  }
}
