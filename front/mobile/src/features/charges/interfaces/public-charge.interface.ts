import type { AttemptKind, AttemptStatus, ChargeStatus } from '../types/charge.types';

/** Respuestas de /charges de la API. Montos en pesos y fechas ISO 8601. */
export interface PublicAttempt {
  id: number;
  kind: AttemptKind;
  status: AttemptStatus;
  expiresAt: string | null;
  /** Motivo para quien cobra cuando falló o quedó en duda. */
  error: string | null;
  qrString: string | null;
  linkUrl: string | null;
}

export interface PublicCharge {
  id: number;
  status: ChargeStatus;
  /** Total a cobrar: cobro + propina. */
  amount: number;
  /** Cobro sin propina. */
  subtotal: number;
  /** Propina en pesos; 0 si no hubo. */
  tip: number;
  concept: string | null;
  payerPhone: string | null;
  seller: { id: number; name: string };
  paidVia: AttemptKind | null;
  paidAt: string | null;
  createdAt: string;
  attempts: PublicAttempt[];
  /** Código de facturación: solo existe si está pagado y el negocio factura. */
  invoicing: {
    code: string;
    status: InvoicingStatus;
    deliveries: InvoiceDeliveryRecord[];
    creditNote: { uuid: string } | null;
  } | null;
}

export type InvoicingStatus = 'available' | 'invoicing' | 'invoiced' | 'in_global';
export type InvoiceChannel = 'whatsapp' | 'email';

export interface InvoiceDeliveryRecord {
  channel: InvoiceChannel;
  /** Destino ya enmascarado por la API. */
  to: string;
  sent: boolean;
  automatic: boolean;
  at: string;
}

/** Resultado de POST /charges/:id/invoice-code/send. */
export interface InvoiceDelivery {
  channel: InvoiceChannel;
  to: string;
  sent: boolean;
  /** Si no se pudo mandar solo: liga para que lo mande la persona desde su teléfono. */
  fallbackUrl?: string;
}
