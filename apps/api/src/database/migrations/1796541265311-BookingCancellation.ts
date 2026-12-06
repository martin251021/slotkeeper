import type { MigrationInterface, QueryRunner } from 'typeorm'

/**
 * Records when and by whom a booking was cancelled. Generated, plus a backfill of rows
 * cancelled before this migration (none are expected; it keeps the new check valid).
 */
export class BookingCancellation1796541265311 implements MigrationInterface {
  name = 'BookingCancellation1796541265311'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bookings ADD cancelled_at timestamptz`)
    await queryRunner.query(`ALTER TABLE bookings ADD cancelled_by text`)
    await queryRunner.query(`
      UPDATE bookings SET cancelled_at = created_at, cancelled_by = 'owner'
      WHERE status = 'cancelled'
    `)
    await queryRunner.query(`
      ALTER TABLE bookings ADD CONSTRAINT bookings_cancellation CHECK (
        (status = 'cancelled') = (cancelled_at IS NOT NULL AND cancelled_by IS NOT NULL)
      )
    `)
    await queryRunner.query(`
      ALTER TABLE bookings ADD CONSTRAINT bookings_cancelled_by
        CHECK (cancelled_by IN ('owner', 'guest'))
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bookings DROP CONSTRAINT bookings_cancelled_by`)
    await queryRunner.query(`ALTER TABLE bookings DROP CONSTRAINT bookings_cancellation`)
    await queryRunner.query(`ALTER TABLE bookings DROP COLUMN cancelled_by`)
    await queryRunner.query(`ALTER TABLE bookings DROP COLUMN cancelled_at`)
  }
}
