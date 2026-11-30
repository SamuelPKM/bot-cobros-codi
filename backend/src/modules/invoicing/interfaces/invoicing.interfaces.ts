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
