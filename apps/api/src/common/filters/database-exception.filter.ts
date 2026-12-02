import { type ArgumentsHost, Catch, HttpStatus } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';

/** Postgres SQLSTATE codes we translate into meaningful HTTP responses. */
export const PG_ERROR = {
  UNIQUE_VIOLATION: '23505',
  EXCLUSION_VIOLATION: '23P01',
} as const;

const MAPPED: Record<string, { status: HttpStatus; message: string }> = {
  [PG_ERROR.EXCLUSION_VIOLATION]: {
    status: HttpStatus.CONFLICT,
    message: 'This time slot has just been booked by someone else.',
  },
  [PG_ERROR.UNIQUE_VIOLATION]: {
    status: HttpStatus.CONFLICT,
    message: 'A record with the same unique value already exists.',
  },
};

export function pgErrorCode(error: unknown): string | undefined {
  if (!(error instanceof QueryFailedError)) return undefined;
  return (error.driverError as { code?: string } | undefined)?.code;
}

/** Maps unique and exclusion constraint violations to 409 Conflict instead of a generic 500. */
@Catch(QueryFailedError)
export class DatabaseExceptionFilter extends BaseExceptionFilter {
  override catch(exception: QueryFailedError, host: ArgumentsHost): void {
    const code = pgErrorCode(exception);
    const mapped = code ? MAPPED[code] : undefined;

    if (!mapped || host.getType() !== 'http') {
      super.catch(exception, host);
      return;
    }

    host.switchToHttp().getResponse<Response>().status(mapped.status).json({
      statusCode: mapped.status,
      error: 'Conflict',
      message: mapped.message,
    });
  }
}
