/** Respuesta de GET /businesses/me/invoicing. */
export interface InvoicingSettings {
  available: boolean;
  /** 'test' = las facturas no valen ante el SAT. */
  mode: 'test' | 'live';
  legal: { legalName: string; taxId: string; taxSystem: string; zip: string } | null;
  certificate: { uploaded: boolean; expiresAt: string | null };
  manifesto: { signed: boolean | null; url: string };
  product: { productKey: string; productDescription: string; taxRate: number };
  ready: boolean;
  pendingSteps: string[];
}
