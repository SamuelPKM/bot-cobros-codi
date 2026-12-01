import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddWebhookHealth1765100000000 implements MigrationInterface {
  name = 'AddWebhookHealth1765100000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Salud de los avisos de pey de cada negocio, para el asistente de
    // conexión: el último aviso válido y el último rechazado con su motivo
    // (signature | timestamp | no_secret | malformed). Nunca la firma ni el secreto.
    await queryRunner.query(`
      ALTER TABLE "businesses"
        ADD "last_webhook_at" timestamptz,
        ADD "last_webhook_rejected_at" timestamptz,
        ADD "last_webhook_rejection" text`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "businesses"
        DROP COLUMN "last_webhook_at",
        DROP COLUMN "last_webhook_rejected_at",
        DROP COLUMN "last_webhook_rejection"`);
  }
}
