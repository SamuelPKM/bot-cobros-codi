import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInvoices1764900000000 implements MigrationInterface {
  name = 'AddInvoices1764900000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Facturas timbradas. Hoy solo 'customer' (la que pide el cliente con su
    // código); el CHECK ya admite 'global' (factura global) y 'credit_note'
    // (nota de crédito), que no llevan un cobro único (charge_id nulo).
    await queryRunner.query(`
      CREATE TABLE "invoices" (
        "id" SERIAL NOT NULL,
        "business_id" integer NOT NULL,
        "charge_id" integer,
        "kind" character varying(12) NOT NULL DEFAULT 'customer',
        "facturapi_id" text NOT NULL,
        "uuid" text NOT NULL,
        "total_cents" integer NOT NULL,
        "customer_tax_id" character varying(13),
        "customer_legal_name" text,
        "status" character varying(10) NOT NULL DEFAULT 'valid',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_invoices" PRIMARY KEY ("id"),
        CONSTRAINT "FK_invoices_business" FOREIGN KEY ("business_id")
          REFERENCES "businesses"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invoices_charge" FOREIGN KEY ("charge_id")
          REFERENCES "charges"("id") ON DELETE SET NULL,
        CONSTRAINT "CHK_invoices_kind" CHECK ("kind" IN ('customer', 'global', 'credit_note')),
        CONSTRAINT "CHK_invoices_status" CHECK ("status" IN ('valid', 'cancelled')),
        CONSTRAINT "CHK_invoices_total" CHECK ("total_cents" >= 0)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_invoices_facturapi_id" ON "invoices" ("facturapi_id")`,
    );
    // Un cobro tiene a lo más una factura de cliente.
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_invoices_customer_charge" ON "invoices" ("charge_id")
        WHERE "kind" = 'customer' AND "charge_id" IS NOT NULL
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_invoices_business" ON "invoices" ("business_id")`,
    );
    // Reserva corta mientras se timbra (sin lock durante la llamada HTTP) y
    // el último problema que dejó pendiente una factura.
    await queryRunner.query(`
      ALTER TABLE "charges"
        ADD "invoice_claimed_at" TIMESTAMP WITH TIME ZONE,
        ADD "invoice_error" text
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "charges"
        DROP COLUMN "invoice_error",
        DROP COLUMN "invoice_claimed_at"
    `);
    await queryRunner.query(`DROP TABLE "invoices"`);
  }
}
