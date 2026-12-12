import type { MigrationInterface, QueryRunner } from 'typeorm'

/**
 * Where the owner meets guests: the kind (video call or in person) and the link or address.
 * An address is required in person; a video call may go without a link, which the owner
 * then sends to each guest. Generated.
 */
export class MeetingLocation1797064664112 implements MigrationInterface {
  name = 'MeetingLocation1797064664112'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE users ADD location_kind text`)
    await queryRunner.query(`ALTER TABLE users ADD location_details text`)
    await queryRunner.query(`
      ALTER TABLE users ADD CONSTRAINT users_location CHECK (
        (location_kind IS NULL AND location_details IS NULL)
        OR location_kind = 'video'
        OR (location_kind = 'in_person' AND location_details IS NOT NULL)
      )
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE users DROP CONSTRAINT users_location`)
    await queryRunner.query(`ALTER TABLE users DROP COLUMN location_details`)
    await queryRunner.query(`ALTER TABLE users DROP COLUMN location_kind`)
  }
}
