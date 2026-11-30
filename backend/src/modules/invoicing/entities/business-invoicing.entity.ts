import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Cómo factura un negocio. Cóbrale tiene UNA cuenta de Facturapi (plataforma)
 * y crea una organización por negocio; aquí van sus datos fiscales, la llave de
 * su organización (cifrada) y cómo arma el concepto de sus facturas. Los
 * archivos del CSD y su contraseña nunca se guardan: solo que ya se subió.
 */
@Entity('business_invoicing')
export class BusinessInvoicing {
  @PrimaryColumn({ name: 'business_id', type: 'integer' })
  businessId!: number;

  /** Id de la organización en Facturapi; null hasta que guarde sus datos fiscales. */
  @Column({ name: 'organization_id', type: 'text', nullable: true })
  organizationId!: string | null;

  /** Llave secreta de la organización (del modo `orgKeyMode`) cifrada con SecretBox. Nunca sale de la API. */
  @Column({
    name: 'org_key_sealed',
    type: 'text',
    nullable: true,
    select: false,
  })
  orgKeySealed!: string | null;

  /** Modo de la llave guardada: test (pruebas) o live (real). */
  @Column({ name: 'org_key_mode', type: 'varchar', length: 4, nullable: true })
  orgKeyMode!: 'test' | 'live' | null;

  @Column({ name: 'legal_name', type: 'text', nullable: true })
  legalName!: string | null;

  /** RFC. */
  @Column({ name: 'tax_id', type: 'varchar', length: 13, nullable: true })
  taxId!: string | null;

  /** Régimen fiscal (c_RegimenFiscal, 3 dígitos). */
  @Column({ name: 'tax_system', type: 'varchar', length: 3, nullable: true })
  taxSystem!: string | null;

  /** Código postal del domicilio fiscal. */
  @Column({ type: 'varchar', length: 5, nullable: true })
  zip!: string | null;

  @Column({
    name: 'certificate_uploaded_at',
    type: 'timestamptz',
    nullable: true,
  })
  certificateUploadedAt!: Date | null;

  /** Vigencia del CSD, si Facturapi la devolvió. */
  @Column({
    name: 'certificate_expires_at',
    type: 'timestamptz',
    nullable: true,
  })
  certificateExpiresAt!: Date | null;

  /** Clave de producto o servicio del SAT (8 dígitos). */
  @Column({ name: 'product_key', type: 'varchar', length: 8 })
  productKey!: string;

  @Column({ name: 'product_description', type: 'varchar', length: 100 })
  productDescription!: string;

  /** 0.16 o 0. */
  @Column({
    name: 'tax_rate',
    type: 'numeric',
    precision: 3,
    scale: 2,
    transformer: { to: (v: number) => v, from: (v: string) => Number(v) },
  })
  taxRate!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
