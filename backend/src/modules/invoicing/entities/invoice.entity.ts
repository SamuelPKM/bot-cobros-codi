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

  /** Cobro facturado; null en las futuras facturas globales. */
  @Column({ name: 'charge_id', type: 'integer', nullable: true })
  chargeId!: number | null;

  @Column({ type: 'varchar', length: 12, default: 'customer' })
  kind!: InvoiceKind;

  @Column({ name: 'facturapi_id', type: 'text' })
  facturapiId!: string;

  /** Folio fiscal (UUID del SAT). */
  @Column({ type: 'text' })
  uuid!: string;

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

  /** valid | cancelled. */
  @Column({ type: 'varchar', length: 10, default: 'valid' })
  status!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
