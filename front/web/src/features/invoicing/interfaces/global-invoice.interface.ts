export type GlobalInvoiceStatus = 'pending' | 'issuing' | 'valid' | 'failed' | 'cancelled';

/** Nota de crédito que ajusta una global cuando el cliente pide su factura. */
export interface GlobalCreditNote {
  id: number;
  uuid: string | null;
  total: number;
  /** Código de la venta que se facturó. */
  code: string;
  issuedAt: string | null;
}

/** Una factura global diaria (o una de sus partes). Total en pesos. */
export interface GlobalInvoice {
  id: number;
  /** AAAA-MM-DD, día de la Ciudad de México. */
  date: string;
  part: number;
  status: GlobalInvoiceStatus;
  uuid: string | null;
  total: number;
  salesCount: number;
  error: string | null;
  issuedAt: string | null;
  creditNotes: GlobalCreditNote[];
  /** Total menos las notas de crédito válidas. */
  netTotal: number;
}

/** Respuesta de POST /businesses/me/invoicing/globals. */
export interface GenerateGlobalResponse {
  globals: GlobalInvoice[];
  message?: string;
}
