import type { MigrationInterface, QueryRunner } from 'typeorm'

/**
 * Per-owner booking rules: how far ahead guests can book and how much notice a booking needs.
 * Existing owners get the defaults (60 days, 2 hours). Generated.
 */
export class BookingRules1797153343713 implements MigrationInterface {
  name = 'BookingRules1797153343713'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE users ADD booking_horizon_days integer NOT NULL DEFAULT 60`,
    )
    await queryRunner.query(`ALTER TABLE users ADD min_notice_minutes integer NOT NULL DEFAULT 120`)
    await queryRunner.query(`
      ALTER TABLE users ADD CONSTRAINT users_booking_horizon
        CHECK (booking_horizon_days IN (7, 14, 30, 60, 90))
    `)
    await queryRunner.query(`
      ALTER TABLE users ADD CONSTRAINT users_min_notice
        CHECK (min_notice_minutes IN (30, 60, 120, 240, 720, 1440, 2880))
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE users DROP CONSTRAINT users_min_notice`)
    await queryRunner.query(`ALTER TABLE users DROP CONSTRAINT users_booking_horizon`)
    await queryRunner.query(`ALTER TABLE users DROP COLUMN min_notice_minutes`)
    await queryRunner.query(`ALTER TABLE users DROP COLUMN booking_horizon_days`)
  }
}
