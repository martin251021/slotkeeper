import type { MigrationInterface, QueryRunner } from 'typeorm'

/** Records the guest's time zone, so that emails to the guest show times in it. Generated. */
export class GuestTimezone1796827144906 implements MigrationInterface {
  name = 'GuestTimezone1796827144906'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bookings ADD guest_timezone text`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bookings DROP COLUMN guest_timezone`)
  }
}
