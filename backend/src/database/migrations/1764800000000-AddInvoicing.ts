import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInvoicing1764800000000 implements MigrationInterface {
  name = 'AddInvoicing1764800000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Una fila por negocio (1:1). Cóbrale tiene una cuenta de Facturapi y crea
    // una organización por negocio: aquí van su id, su llave cifrada y sus
    // datos fiscales. El CSD (archivos y contraseña) nunca se guarda.
    await queryRunner.query(`
      CREATE TABLE "business_invoicing" (
        "business_id" integer NOT NULL,
        "organization_id" text,
        "org_key_sealed" text,
        "org_key_mode" character varying(4),
        "legal_name" text,
        "tax_id" character varying(13),
        "tax_system" character varying(3),
        "zip" character varying(5),
        "certificate_uploaded_at" TIMESTAMP WITH TIME ZONE,
        "certificate_expires_at" TIMESTAMP WITH TIME ZONE,
        "product_key" character varying(8) NOT NULL DEFAULT '90101501',
        "product_description" character varying(100) NOT NULL DEFAULT 'Consumo',
        "tax_rate" numeric(3,2) NOT NULL DEFAULT 0.16,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_business_invoicing" PRIMARY KEY ("business_id"),
        CONSTRAINT "FK_business_invoicing_business" FOREIGN KEY ("business_id")
          REFERENCES "businesses"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_business_invoicing_tax_rate" CHECK ("tax_rate" IN (0, 0.16)),
        CONSTRAINT "CHK_business_invoicing_product_key" CHECK ("product_key" ~ '^[0-9]{8}$'),
        CONSTRAINT "CHK_business_invoicing_org_key_mode" CHECK ("org_key_mode" IN ('test', 'live')),
        CONSTRAINT "CHK_business_invoicing_tax_id" CHECK ("tax_id" ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$'),
        CONSTRAINT "CHK_business_invoicing_tax_system" CHECK ("tax_system" ~ '^[0-9]{3}$'),
        CONSTRAINT "CHK_business_invoicing_zip" CHECK ("zip" ~ '^[0-9]{5}$'),
        CONSTRAINT "UQ_business_invoicing_organization" UNIQUE ("organization_id")
      )
    `);
    // El código de facturación propio de Cóbrale (lo que el cliente captura).
    await queryRunner.query(`
      ALTER TABLE "charges"
        ADD "invoice_code" text,
        ADD "invoice_status" text
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_charges_invoice_code" ON "charges" ("invoice_code")
        WHERE "invoice_code" IS NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_charges_invoice_code"`);
    await queryRunner.query(`
      ALTER TABLE "charges"
        DROP COLUMN "invoice_status",
        DROP COLUMN "invoice_code"
    `);
    await queryRunner.query(`DROP TABLE "business_invoicing"`);
  }
}
