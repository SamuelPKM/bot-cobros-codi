import type { FacturapiMode } from './facturapi-api.interface';

/** La facturación del negocio como la ve el admin: sin llaves ni archivos. */
export interface PublicInvoicing {
  /** Hay cuenta de Facturapi de la plataforma (FACTURAPI_USER_KEY). */
  available: boolean;
  mode: FacturapiMode;
  /** Datos fiscales guardados; null si aún no los captura. */
  legal: {
    legalName: string;
    taxId: string;
    taxSystem: string;
    zip: string;
  } | null;
  certificate: { uploaded: boolean; expiresAt: string | null };
  manifesto: {
    /** null si no se puede saber (aún no hay CSD o Facturapi no respondió). */
    signed: boolean | null;
    /** Módulo embebido de Facturapi para firmar la carta. */
    url: string;
  };
  product: {
    productKey: string;
    productDescription: string;
    /** 0.16 o 0. */
    taxRate: number;
  };
  /** Facturapi dice que ya se puede timbrar en el modo actual. */
  ready: boolean;
  /** Lo que falta, en español simple. */
  pendingSteps: string[];
}

export interface UpdateLegalInput {
  legalName: string;
  taxId: string;
  taxSystem: string;
  zip: string;
}

export interface UpdateProductInput {
  productKey?: string;
  productDescription?: string;
  taxRate?: number;
}

/** Archivo subido en memoria (multer); nunca se guarda en disco. */
export interface UploadedBuffer {
  originalname: string;
  buffer: Buffer;
}

/** Factura que ve el cliente en la API pública. */
export interface PublicInvoice {
  uuid: string;
  /** Pesos. */
  total: number;
  issuedAt: string;
  pdfUrl: string;
  xmlUrl: string;
}

/** Una compra pagada, tal como la ve quien pide su factura (sin datos personales). */
export interface PublicPurchase {
  code: string;
  business: { name: string };
  /** Cuándo se pagó (ISO). */
  date: string;
  concept: string;
  /** Pesos, sin propina. */
  subtotal: number;
  /**
   * available: se puede pedir la factura (incluye lo que va en la global dentro
   * del plazo y lo que está en proceso); invoiced: ya tiene factura; expired:
   * ya pasó el plazo para pedirla.
   */
  status: 'available' | 'invoiced' | 'expired';
  invoice: PublicInvoice | null;
}

export interface InvoicingCatalogs {
  taxSystems: {
    code: string;
    name: string;
    persona: 'fisica' | 'moral' | 'ambas';
  }[];
  uses: { code: string; name: string; taxSystems: string[] }[];
}

/** Una factura global diaria como la ve el admin. */
export interface PublicGlobalInvoice {
  id: number;
  /** Día que ampara (YYYY-MM-DD, Ciudad de México). */
  date: string;
  part: number;
  /** pending | issuing | valid | failed. */
  status: string;
  uuid: string | null;
  /** Pesos, sin propina. */
  total: number;
  salesCount: number;
  error: string | null;
  /** Cuándo se timbró (ISO); null si aún no. */
  issuedAt: string | null;
  /** Notas de crédito válidas que la disminuyen (ventas que el cliente facturó). */
  creditNotes: PublicCreditNote[];
  /** Pesos: total menos las notas de crédito válidas. */
  netTotal: number;
}

/** Nota de crédito que disminuyó una global por una venta facturada al cliente. */
export interface PublicCreditNote {
  id: number;
  uuid: string;
  /** Pesos. */
  total: number;
  /** Código de facturación de la venta. */
  code: string | null;
  issuedAt: string;
}
