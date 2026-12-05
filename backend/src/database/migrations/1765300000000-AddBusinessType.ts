import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBusinessType1765300000000 implements MigrationInterface {
  name = 'AddBusinessType1765300000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Giro del negocio: abarrotes o restaurante (solo el restaurante cobra
    // propina). Los negocios que ya existen quedan como abarrotes; su admin
    // lo puede cambiar en Ajustes.
    await queryRunner.query(`
      ALTER TABLE "businesses"
        ADD "business_type" text NOT NULL DEFAULT 'abarrotes'
        CONSTRAINT "businesses_business_type_check"
          CHECK ("business_type" IN ('abarrotes', 'restaurante'))`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "businesses" DROP COLUMN "business_type"`,
    );
  }
}
