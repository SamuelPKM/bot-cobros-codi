import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGlobalInvoices1765100000000 implements MigrationInterface {
  name = 'AddGlobalInvoices1765100000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // La global se reserva (pending) antes de llamar a Facturapi: aún no tiene
    // id ni folio fiscal. `charges.invoice_status` es texto libre; desde ahora
    // también guarda 'in_global_pending' e 'in_global'.
    await queryRunner.query(`
      ALTER TABLE "invoices"
        ALTER COLUMN "facturapi_id" DROP NOT NULL,
        ALTER COLUMN "uuid" DROP NOT NULL,
        ADD "period_date" date,
        ADD "part" smallint NOT NULL DEFAULT 1,
        ADD "retry_at" TIMESTAMP WITH TIME ZONE,
        ADD "attempts" integer NOT NULL DEFAULT 0,
        ADD "error" text
    `);
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "CHK_invoices_status"`,
    );
    await queryRunner.query(`
      ALTER TABLE "invoices" ADD CONSTRAINT "CHK_invoices_status"
        CHECK ("status" IN ('pending', 'issuing', 'valid', 'failed', 'cancelled'))
    `);
    // Una global por negocio, día y parte.
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_invoices_global_period" ON "invoices" ("business_id", "period_date", "part")
        WHERE "kind" = 'global'
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_invoices_global_due" ON "invoices" ("retry_at")
        WHERE "kind" = 'global' AND "status" IN ('pending', 'issuing')
    `);
    // Qué ventas ampara cada factura global.
    await queryRunner.query(`
      CREATE TABLE "invoice_charges" (
        "invoice_id" integer NOT NULL,
        "charge_id" integer NOT NULL,
        CONSTRAINT "PK_invoice_charges" PRIMARY KEY ("invoice_id", "charge_id"),
        CONSTRAINT "FK_invoice_charges_invoice" FOREIGN KEY ("invoice_id")
          REFERENCES "invoices"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invoice_charges_charge" FOREIGN KEY ("charge_id")
          REFERENCES "charges"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_invoice_charges_charge" ON "invoice_charges" ("charge_id")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "invoice_charges"`);
    await queryRunner.query(`DROP INDEX "IDX_invoices_global_due"`);
    await queryRunner.query(`DROP INDEX "UQ_invoices_global_period"`);
    await queryRunner.query(
      `DELETE FROM "invoices" WHERE "status" IN ('pending', 'issuing', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "CHK_invoices_status"`,
    );
    await queryRunner.query(`
      ALTER TABLE "invoices" ADD CONSTRAINT "CHK_invoices_status"
        CHECK ("status" IN ('valid', 'cancelled'))
    `);
    await queryRunner.query(`
      ALTER TABLE "invoices"
        DROP COLUMN "error",
        DROP COLUMN "attempts",
        DROP COLUMN "retry_at",
        DROP COLUMN "part",
        DROP COLUMN "period_date",
        ALTER COLUMN "uuid" SET NOT NULL,
        ALTER COLUMN "facturapi_id" SET NOT NULL
    `);
  }
}
