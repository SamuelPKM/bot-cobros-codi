import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type {
  SupportSource,
  SupportStatus,
  SupportTopic,
} from '../constants/support.constants';

/** Un mensaje del buzón de ayuda y, si ya se contestó, la respuesta. */
@Entity('support_messages')
export class SupportMessage {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'business_id', type: 'integer', nullable: true })
  businessId!: number | null;

  @Column({ name: 'user_id', type: 'integer', nullable: true })
  userId!: number | null;

  @Column({ type: 'text' })
  source!: SupportSource;

  @Column({ type: 'text' })
  name!: string;

  /** Solo en mensajes sin sesión: para poder contestarle. */
  @Column({ name: 'contact_email', type: 'text', nullable: true })
  contactEmail!: string | null;

  @Column({ type: 'text' })
  topic!: SupportTopic;

  @Column({ type: 'text' })
  body!: string;

  /** Pantalla desde la que escribió (ayuda a entender el contexto). */
  @Column({ type: 'text', nullable: true })
  page!: string | null;

  @Column({ type: 'text', default: 'nuevo' })
  status!: SupportStatus;

  @Column({ type: 'text', nullable: true })
  reply!: string | null;

  @Column({ name: 'replied_by', type: 'integer', nullable: true })
  repliedBy!: number | null;

  @Column({ name: 'replied_at', type: 'timestamptz', nullable: true })
  repliedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
