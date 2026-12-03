import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDemoSimulatedPush1765250000000 implements MigrationInterface {
  name = 'AddDemoSimulatedPush1765250000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Push simulado de la demo pública: lo que la web dibuja como la
    // solicitud de pago en el banco. No se manda nada a pey ni al celular;
    // del celular solo se guarda una versión enmascarada.
    await queryRunner.query(
      `ALTER TABLE "demo_messages" ADD "simulated_push" jsonb`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "demo_messages" DROP COLUMN "simulated_push"`,
    );
  }
}
