import type { MigrationInterface, QueryRunner } from 'typeorm'

/**
 * Marks the demo seed's made-up bookings, so that the public demo dashboard can show
 * them and nothing else. Generated. Existing rows are real bookings (false); the demo
 * reset on the next startup re-creates the sample ones.
 */
export class DemoSampleBookings1796554671850 implements MigrationInterface {
  name = 'DemoSampleBookings1796554671850'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bookings ADD is_sample boolean NOT NULL DEFAULT false`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bookings DROP COLUMN is_sample`)
  }
}
