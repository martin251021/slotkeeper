import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Hand-written: the migration generator cannot create extensions
 * or exclusion constraints.
 */
export class InitialSchema1764633600000 implements MigrationInterface {
  name = 'InitialSchema1764633600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Lets a GiST index combine a scalar equality (user_id =) with a range overlap (&&).
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`);

    await queryRunner.query(`
      CREATE TABLE users (
        id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        auth_provider_id      text UNIQUE,
        email                 text NOT NULL UNIQUE,
        name                  text NOT NULL,
        slug                  text NOT NULL UNIQUE,
        timezone              text NOT NULL DEFAULT 'Europe/Bratislava',
        slot_duration_minutes int  NOT NULL DEFAULT 30,
        created_at            timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT users_slug_format CHECK (slug ~ '^[a-z0-9-]{3,40}$'),
        CONSTRAINT users_slot_duration CHECK (slot_duration_minutes IN (15, 30, 45, 60))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE availability_rules (
        id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        weekday     smallint NOT NULL,
        start_time  time NOT NULL,
        end_time    time NOT NULL,
        CONSTRAINT availability_rules_weekday CHECK (weekday BETWEEN 1 AND 7),
        CONSTRAINT availability_rules_time_order CHECK (start_time < end_time),
        CONSTRAINT availability_rules_user_weekday_start UNIQUE (user_id, weekday, start_time)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE bookings (
        id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        guest_name    text NOT NULL,
        guest_email   text NOT NULL,
        starts_at     timestamptz NOT NULL,
        ends_at       timestamptz NOT NULL,
        status        text NOT NULL DEFAULT 'confirmed',
        cancel_token  uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
        created_at    timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT bookings_time_order CHECK (starts_at < ends_at),
        CONSTRAINT bookings_status CHECK (status IN ('confirmed', 'cancelled')),
        CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
          user_id WITH =,
          tstzrange(starts_at, ends_at, '[)') WITH &&
        ) WHERE (status = 'confirmed')
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE bookings`);
    await queryRunner.query(`DROP TABLE availability_rules`);
    await queryRunner.query(`DROP TABLE users`);
    // btree_gist is intentionally left installed; other objects may rely on it.
  }
}
