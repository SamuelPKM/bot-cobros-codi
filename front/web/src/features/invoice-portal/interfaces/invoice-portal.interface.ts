/**
 * Respuestas de la API pública de facturación (backend/docs/api-facturacion-publica.md).
 * La usa el portal donde el cliente final saca su factura con el código de su compra.
 */

export interface IssuedInvoice {
  uuid: string;
  /** Pesos. */
  total: number;
  issuedAt: string;
  pdfUrl: string;
  xmlUrl: string;
}

export interface Purchase {
  /** Código normalizado, sin guiones (p. ej. ABCD2345). */
  code: string;
  business: { name: string };
  date: string;
  concept: string | null;
  /** Pesos, sin propina: es lo que se factura. */
  subtotal: number;
  status: 'available' | 'invoiced' | 'expired';
  invoice: IssuedInvoice | null;
}

export type Persona = 'fisica' | 'moral';

export interface TaxSystemOption {
  code: string;
  name: string;
  persona: Persona | 'ambas';
}

export interface CfdiUseOption {
  code: string;
  name: string;
  /** Regímenes con los que el SAT permite este uso. */
  taxSystems: string[];
}

export interface InvoicingCatalogs {
  taxSystems: TaxSystemOption[];
  uses: CfdiUseOption[];
}

/** Campos del formulario, con los nombres que espera la API. */
export type InvoiceField = 'legalName' | 'taxId' | 'taxSystem' | 'zip' | 'email' | 'use';

export type InvoiceRequest = Record<InvoiceField, string>;
