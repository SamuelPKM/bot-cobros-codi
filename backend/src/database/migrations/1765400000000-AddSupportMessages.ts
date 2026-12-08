import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSupportMessages1765400000000 implements MigrationInterface {
  name = 'AddSupportMessages1765400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Buzón de ayuda: lo que no resolvió el asistente. Llega desde el panel (con
    // sesión) o sin sesión desde la web y el plugin de WooCommerce. El equipo de
    // soporte lo contesta dentro de Cóbrale.
    await queryRunner.query(`
      CREATE TABLE "support_messages" (
        "id" SERIAL PRIMARY KEY,
        "business_id" integer REFERENCES "businesses"("id") ON DELETE SET NULL,
        "user_id" integer REFERENCES "users"("id") ON DELETE SET NULL,
        "source" text NOT NULL CHECK ("source" IN ('panel', 'web', 'plugin')),
        "name" text NOT NULL,
        "contact_email" text,
        "topic" text NOT NULL,
        "body" text NOT NULL,
        "page" text,
        "status" text NOT NULL DEFAULT 'nuevo' CHECK ("status" IN ('nuevo', 'respondido', 'cerrado')),
        "reply" text,
        "replied_by" integer REFERENCES "users"("id") ON DELETE SET NULL,
        "replied_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(
      `CREATE INDEX "support_messages_user_idx" ON "support_messages" ("user_id", "created_at" DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX "support_messages_status_idx" ON "support_messages" ("status", "created_at" DESC)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "support_messages"`);
  }
}
