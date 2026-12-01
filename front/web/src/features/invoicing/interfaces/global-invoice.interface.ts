export type GlobalInvoiceStatus = 'pending' | 'issuing' | 'valid' | 'failed' | 'cancelled';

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
}

/** Respuesta de POST /businesses/me/invoicing/globals. */
export interface GenerateGlobalResponse {
  globals: GlobalInvoice[];
  message?: string;
}
