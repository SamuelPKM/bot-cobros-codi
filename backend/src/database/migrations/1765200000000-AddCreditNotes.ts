import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCreditNotes1765200000000 implements MigrationInterface {
  name = 'AddCreditNotes1765200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Nota de crédito ('credit_note'): disminuye una factura global cuando el
    // cliente pide su factura de una venta que ya iba en ella. Apunta a esa
    // global y, en invoice_charges, a la venta que ampara.
    await queryRunner.query(`
      ALTER TABLE "invoices"
        ADD "related_invoice_id" integer,
        ADD CONSTRAINT "FK_invoices_related" FOREIGN KEY ("related_invoice_id")
          REFERENCES "invoices"("id") ON DELETE SET NULL
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_invoices_related" ON "invoices" ("related_invoice_id")`,
    );
    // Una nota válida por venta y global (una sola aunque se pida dos veces).
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_invoices_credit_note" ON "invoices" ("charge_id", "related_invoice_id")
        WHERE "kind" = 'credit_note' AND "status" <> 'cancelled'
    `);
    // charges.invoice_status (texto libre) también guarda ahora 'crediting'
    // (emitiendo la nota) y 'credited' (nota emitida, falta la factura del
    // cliente). Aquí van el cliente creado en Facturapi, el uso CFDI que pidió
    // y cuándo reintentar la factura del cliente si Facturapi falló.
    // Tasa de IVA con la que se timbró la factura (la nota de crédito usa la
    // de su global). Las globales que ya existían toman la tasa actual del negocio.
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD "tax_rate" numeric(3,2)`,
    );
    await queryRunner.query(`
      UPDATE "invoices" i SET "tax_rate" = bi."tax_rate"
        FROM "business_invoicing" bi
       WHERE i."kind" = 'global' AND bi."business_id" = i."business_id"
    `);
    // global_due_date: día (CDMX) en que una venta abandonada vuelve a una
    // global; si existe, manda sobre el día de paid_at.
    // invoice_retry_attempts: intentos de conciliación pendiente (espera creciente).
    await queryRunner.query(`
      ALTER TABLE "charges"
        ADD "facturapi_customer_id" text,
        ADD "invoice_use" character varying(4),
        ADD "invoice_retry_at" TIMESTAMP WITH TIME ZONE,
        ADD "invoice_retry_attempts" integer NOT NULL DEFAULT 0,
        ADD "global_due_date" date
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_charges_credited_retry" ON "charges" ("invoice_retry_at")
        WHERE "invoice_status" = 'credited'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_charges_credited_retry"`);
    await queryRunner.query(`
      ALTER TABLE "charges"
        DROP COLUMN "global_due_date",
        DROP COLUMN "invoice_retry_attempts",
        DROP COLUMN "invoice_retry_at",
        DROP COLUMN "invoice_use",
        DROP COLUMN "facturapi_customer_id"
    `);
    await queryRunner.query(`ALTER TABLE "invoices" DROP COLUMN "tax_rate"`);
    await queryRunner.query(`DROP INDEX "UQ_invoices_credit_note"`);
    await queryRunner.query(`DROP INDEX "IDX_invoices_related"`);
    await queryRunner.query(`
      ALTER TABLE "invoices"
        DROP CONSTRAINT "FK_invoices_related",
        DROP COLUMN "related_invoice_id"
    `);
  }
}
