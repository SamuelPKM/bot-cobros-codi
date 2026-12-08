import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOnlineStoreLinks1765350000000 implements MigrationInterface {
  name = 'AddOnlineStoreLinks1765350000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // La tienda en línea (plugin de WooCommerce) conectada a un negocio, con un
    // código de solo lectura cifrado: el panel ve sus QR vigentes y nada más.
    await queryRunner.query(`
      CREATE TABLE "online_store_links" (
        "business_id" integer PRIMARY KEY
          REFERENCES "businesses"("id") ON DELETE CASCADE,
        "store_id" text NOT NULL,
        "store_name" text NOT NULL,
        "token_sealed" text NOT NULL,
        "linked_at" timestamptz NOT NULL DEFAULT now()
      )`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "online_store_links"`);
  }
}
