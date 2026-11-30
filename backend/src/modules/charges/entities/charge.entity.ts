import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InvoiceCodeDelivery } from '../../invoicing/entities/invoice-code-delivery.entity';
import { User } from '../../users/entities/user.entity';
import {
  ATTEMPT_KINDS,
  CHARGE_STATUSES,
  type AttemptKind,
  type ChargeStatus,
} from '../types/charge.types';
import { PaymentAttempt } from './payment-attempt.entity';

/** Una venta que un vendedor le cobra a un cliente. */
@Entity('charges')
export class Charge {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Negocio que cobra: su API key de pey y su nombre. */
  @Column({ name: 'business_id', type: 'integer' })
  businessId!: number;

  /** Persona que hizo el cobro (admin o vendedor). */
  @Column({ name: 'seller_id', type: 'integer' })
  sellerId!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'seller_id' })
  seller?: User;

  /** Celular del cliente, 10 dígitos. null en cobros por QR o liga sin teléfono. */
  @Column({ name: 'payer_phone', type: 'char', length: 10, nullable: true })
  payerPhone!: string | null;

  @Column({ name: 'amount_cents', type: 'integer' })
  amountCents!: number;

  /** Propina incluida en `amountCents` (el total que se cobra en pey). */
  @Column({ name: 'tip_cents', type: 'integer', default: 0 })
  tipCents!: number;

  /** Concepto que escribió el vendedor (sin el nombre del negocio). */
  @Column({ type: 'varchar', length: 40, nullable: true })
  concept!: string | null;

  @Column({
    type: 'enum',
    enum: CHARGE_STATUSES,
    enumName: 'charge_status',
    default: 'pending',
  })
  status!: ChargeStatus;

  @Column({
    name: 'paid_via',
    type: 'enum',
    enum: ATTEMPT_KINDS,
    enumName: 'attempt_kind',
    nullable: true,
  })
  paidVia!: AttemptKind | null;

  @Column({ name: 'paid_attempt_id', type: 'integer', nullable: true })
  paidAttemptId!: number | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;

  /** Cuándo se avisó del pago al vendedor y al admin (null = aviso pendiente). */
  @Column({ name: 'notified_at', type: 'timestamptz', nullable: true })
  notifiedAt!: Date | null;

  /**
   * Código de facturación propio de Cóbrale (8 caracteres, único): lo captura
   * el cliente para pedir su factura. Se genera al pagarse si el negocio ya
   * tiene organización de Facturapi; null = sin código.
   */
  @Column({ name: 'invoice_code', type: 'text', nullable: true })
  invoiceCode!: string | null;

  /** 'available' (se puede facturar); luego 'invoiced', etc. null = sin código. */
  @Column({ name: 'invoice_status', type: 'text', nullable: true })
  invoiceStatus!: string | null;

  /** Desde cuándo se está timbrando (reserva corta; una vieja se puede retomar). */
  @Column({ name: 'invoice_claimed_at', type: 'timestamptz', nullable: true })
  invoiceClaimedAt!: Date | null;

  /** Último problema que dejó la factura pendiente (sin datos personales). */
  @Column({ name: 'invoice_error', type: 'text', nullable: true })
  invoiceError!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @OneToMany(() => PaymentAttempt, (attempt) => attempt.charge)
  attempts?: PaymentAttempt[];

  /** Envíos del código de facturación al cliente (solo si se cargan). */
  @OneToMany(() => InvoiceCodeDelivery, (delivery) => delivery.charge)
  invoiceDeliveries?: InvoiceCodeDelivery[];
}
