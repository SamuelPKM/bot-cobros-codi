import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInvoiceCodeDeliveries1765000000000 implements MigrationInterface {
  name = 'AddInvoiceCodeDeliveries1765000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Registro de los envíos del código de facturación al cliente. El destino
    // completo no se guarda: solo enmascarado y su hash (sha256).
    await queryRunner.query(`
      CREATE TABLE "invoice_code_deliveries" (
        "id" SERIAL NOT NULL,
        "charge_id" integer NOT NULL,
        "business_id" integer NOT NULL,
        "channel" character varying(10) NOT NULL,
        "to_masked" text NOT NULL,
        "to_hash" character(64) NOT NULL,
        "sent" boolean NOT NULL DEFAULT false,
        "automatic" boolean NOT NULL DEFAULT false,
        "sent_by_user_id" integer,
        "error" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_invoice_code_deliveries" PRIMARY KEY ("id"),
        CONSTRAINT "FK_invoice_code_deliveries_charge" FOREIGN KEY ("charge_id")
          REFERENCES "charges"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invoice_code_deliveries_business" FOREIGN KEY ("business_id")
          REFERENCES "businesses"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invoice_code_deliveries_user" FOREIGN KEY ("sent_by_user_id")
          REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "CHK_invoice_code_deliveries_channel" CHECK ("channel" IN ('whatsapp', 'email'))
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_invoice_code_deliveries_charge" ON "invoice_code_deliveries" ("charge_id", "created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_invoice_code_deliveries_user" ON "invoice_code_deliveries" ("sent_by_user_id", "created_at")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "invoice_code_deliveries"`);
  }
}
