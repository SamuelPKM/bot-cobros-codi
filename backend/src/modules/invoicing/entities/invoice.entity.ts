import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export const INVOICE_KINDS = ['customer', 'global', 'credit_note'] as const;
export type InvoiceKind = (typeof INVOICE_KINDS)[number];

/** Una factura (CFDI) timbrada en la organización de Facturapi de un negocio. */
@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'business_id', type: 'integer' })
  businessId!: number;

  /** Cobro facturado; null en las facturas globales. */
  @Column({ name: 'charge_id', type: 'integer', nullable: true })
  chargeId!: number | null;

  @Column({ type: 'varchar', length: 12, default: 'customer' })
  kind!: InvoiceKind;

  /** null mientras una global está reservada y aún no se timbra. */
  @Column({ name: 'facturapi_id', type: 'text', nullable: true })
  facturapiId!: string | null;

  /** Folio fiscal (UUID del SAT). */
  @Column({ type: 'text', nullable: true })
  uuid!: string | null;

  @Column({ name: 'total_cents', type: 'integer' })
  totalCents!: number;

  @Column({
    name: 'customer_tax_id',
    type: 'varchar',
    length: 13,
    nullable: true,
  })
  customerTaxId!: string | null;

  @Column({ name: 'customer_legal_name', type: 'text', nullable: true })
  customerLegalName!: string | null;

  /** pending | issuing | valid | failed | cancelled. */
  @Column({ type: 'varchar', length: 10, default: 'valid' })
  status!: string;

  /** Día (CDMX) que ampara una factura global. */
  @Column({ name: 'period_date', type: 'date', nullable: true })
  periodDate!: string | null;

  /** Parte del día (1, 2, … si hubo más de 1000 ventas). */
  @Column({ type: 'smallint', default: 1 })
  part!: number;

  /** Tasa de IVA con la que se timbró (0.16 o 0); la nota de crédito usa la de su global. */
  @Column({
    name: 'tax_rate',
    type: 'numeric',
    precision: 3,
    scale: 2,
    nullable: true,
    transformer: {
      to: (v: number | null) => v,
      from: (v: string | null) => (v === null ? null : Number(v)),
    },
  })
  taxRate!: number | null;

  /** La global que disminuye una nota de crédito. */
  @Column({ name: 'related_invoice_id', type: 'integer', nullable: true })
  relatedInvoiceId!: number | null;

  /** Cuándo reintentar el timbrado de una global pendiente. */
  @Column({ name: 'retry_at', type: 'timestamptz', nullable: true })
  retryAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  attempts!: number;

  /** Último problema, en texto corto. */
  @Column({ type: 'text', nullable: true })
  error!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
