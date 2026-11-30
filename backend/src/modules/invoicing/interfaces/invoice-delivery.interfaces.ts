export const DELIVERY_CHANNELS = ['whatsapp', 'email'] as const;
export type DeliveryChannel = (typeof DELIVERY_CHANNELS)[number];

/** Configuración del envío del código. Objeto mutable: las pruebas la cambian. */
export interface InvoiceDeliverySettings {
  /** INVOICE_PORTAL_URL, con `{code}`. */
  portalUrl: string | undefined;
  /** WHATSAPP_INVOICE_TEMPLATE. */
  whatsappTemplate: string | undefined;
  /** SES_FROM. */
  sesFrom: string | undefined;
}

/** Resultado de un envío, como lo ve la app. `to` va enmascarado. */
export interface PublicDelivery {
  channel: DeliveryChannel;
  to: string;
  sent: boolean;
  /** Solo en WhatsApp sin envío automático: liga wa.me para abrirlo desde el celular del empleado. */
  fallbackUrl?: string;
}

/** Un envío anterior, para "Enviado a …". */
export interface PublicDeliveryRecord {
  channel: DeliveryChannel;
  to: string;
  sent: boolean;
  automatic: boolean;
  /** ISO 8601. */
  at: string;
}
