import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** La tienda en línea (WooCommerce con el plugin CoDi) conectada a un negocio. */
@Entity('online_store_links')
export class OnlineStoreLink {
  @PrimaryColumn({ name: 'business_id', type: 'integer' })
  businessId!: number;

  @Column({ name: 'store_id', type: 'text' })
  storeId!: string;

  @Column({ name: 'store_name', type: 'text' })
  storeName!: string;

  /** Código de solo lectura (lk_...) cifrado con SecretBox. Nunca sale de la API. */
  @Column({ name: 'token_sealed', type: 'text', select: false })
  tokenSealed!: string;

  @CreateDateColumn({ name: 'linked_at', type: 'timestamptz' })
  linkedAt!: Date;
}
