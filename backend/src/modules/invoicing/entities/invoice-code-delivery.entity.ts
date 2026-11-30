import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Charge } from '../../charges/entities/charge.entity';
import type { DeliveryChannel } from '../interfaces/invoice-delivery.interfaces';

/**
 * Cada vez que se manda (o se intenta mandar) el código de facturación a un
 * cliente. No guarda el destino completo: solo enmascarado y su hash.
 */
@Entity('invoice_code_deliveries')
export class InvoiceCodeDelivery {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'charge_id', type: 'integer' })
  chargeId!: number;

  @ManyToOne(() => Charge, (charge) => charge.invoiceDeliveries, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'charge_id' })
  charge?: Charge;

  @Column({ name: 'business_id', type: 'integer' })
  businessId!: number;

  @Column({ type: 'varchar', length: 10 })
  channel!: DeliveryChannel;

  /** "55 •••• 5678" o "cl•••@gmail.com". */
  @Column({ name: 'to_masked', type: 'text' })
  toMasked!: string;

  /** sha256 del destino normalizado. */
  @Column({ name: 'to_hash', type: 'char', length: 64 })
  toHash!: string;

  @Column({ type: 'boolean', default: false })
  sent!: boolean;

  /** true si lo mandó el sistema al pagarse el cobro. */
  @Column({ type: 'boolean', default: false })
  automatic!: boolean;

  /** null si fue automático. */
  @Column({ name: 'sent_by_user_id', type: 'integer', nullable: true })
  sentByUserId!: number | null;

  /** Motivo corto si no salió; sin datos personales. */
  @Column({ type: 'text', nullable: true })
  error!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
