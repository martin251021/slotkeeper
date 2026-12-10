import type { MigrationInterface, QueryRunner } from 'typeorm'

/**
 * Records when the owner finished onboarding (the first save of the weekly hours).
 * Generated, plus a backfill: owners who exist already count as onboarded since sign-up,
 * whether they have hours or not, so nobody is sent back to onboarding.
 */
export class OnboardedAt1796891373254 implements MigrationInterface {
  name = 'OnboardedAt1796891373254'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE users ADD onboarded_at timestamptz`)
    await queryRunner.query(`UPDATE users SET onboarded_at = created_at`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE users DROP COLUMN onboarded_at`)
  }
}
