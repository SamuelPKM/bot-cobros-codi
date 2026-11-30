export type InvoiceChannel = 'whatsapp' | 'email';

/** Un envío del código de factura al cliente (PublicCharge.invoicing.deliveries). */
export interface InvoiceDelivery {
  channel: InvoiceChannel;
  /** Destino enmascarado por la API. */
  to: string;
  sent: boolean;
  automatic: boolean;
  /** ISO 8601. */
  at: string;
}
