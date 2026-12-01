export type FacturapiMode = 'test' | 'live';

export interface FacturapiPendingStep {
  /** legal | logo | certificate | manifiesto (los que documenta Facturapi). */
  type: string;
}

/** Lo que Cóbrale usa del objeto Organization de Facturapi. */
export interface FacturapiOrganization {
  id: string;
  legal: {
    legalName: string | null;
    /** Facturapi lo toma del CSD; no se puede editar por la API. */
    taxId: string | null;
    taxSystem: string | null;
    zip: string | null;
  };
  certificate: { uploaded: boolean; expiresAt: string | null };
  /** Facturapi dice que ya puede timbrar en ambiente Live. */
  isProductionReady: boolean;
  /** Pasos que faltan para Live. */
  pendingSteps: FacturapiPendingStep[];
}

export interface OrganizationLegalInput {
  /** Nombre comercial. */
  name: string;
  legalName: string;
  taxSystem: string;
  zip: string;
}

export interface CertificateInput {
  cer: Buffer;
  key: Buffer;
  password: string;
}

/**
 * Lo que el resto de la app usa de Facturapi, con la User Key de la
 * plataforma. Todo se hace sobre una organización (un negocio).
 */
export interface FacturapiApi {
  /** POST /organizations. Nunca se reintenta. */
  createOrganization(name: string): Promise<{ id: string }>;
  /** GET /organizations/{id}/apikeys/test: la llave secreta de pruebas. */
  getTestApiKey(organizationId: string): Promise<string>;
  /** PUT /organizations/{id}/apikeys/live: crea una llave secreta real nueva. */
  createLiveApiKey(organizationId: string): Promise<string>;
  /** PUT /organizations/{id}/legal. */
  updateLegal(
    organizationId: string,
    input: OrganizationLegalInput,
  ): Promise<FacturapiOrganization>;
  /** PUT /organizations/{id}/certificate (multipart). Los archivos solo viven en memoria. */
  uploadCertificate(
    organizationId: string,
    input: CertificateInput,
  ): Promise<FacturapiOrganization>;
  /** GET /organizations/{id}. */
  getOrganization(organizationId: string): Promise<FacturapiOrganization>;
}

/** Configuración de plataforma (se lee de las variables de entorno). */
export interface FacturapiSettings {
  /** User Secret Key de Cóbrale; undefined = facturación apagada. */
  userKey: string | undefined;
  mode: FacturapiMode;
}

export interface FacturapiClientOptions {
  userKey: string;
  baseUrl: string;
  fetch: typeof globalThis.fetch;
  timeoutMs?: number;
}

/** Datos fiscales de un cliente (Facturapi los valida contra el SAT). */
export interface CustomerInput {
  legalName: string;
  taxId: string;
  taxSystem: string;
  zip: string;
  email: string;
}

export interface CreateInvoiceInput {
  /** Los datos del cliente, o el id de un cliente ya creado en Facturapi. */
  customer: CustomerInput | { id: string };
  /** c_UsoCFDI. */
  use: string;
  /** c_FormaPago (03 = transferencia). */
  paymentForm: string;
  /** PUE (pago en una sola exhibición) o PPD. */
  paymentMethod: 'PUE' | 'PPD';
  /** Un solo concepto; `price` va en pesos con IVA incluido. */
  item: {
    description: string;
    productKey: string;
    price: number;
    /** 0.16 o 0. */
    taxRate: number;
  };
  /** Evita duplicados al repetir la petición (Facturapi responde 409 si ya se usó). */
  idempotencyKey: string;
  /** Para encontrar la factura después (el listado no filtra por idempotency_key). */
  externalId: string;
}

/** Lo que Cóbrale usa de una factura timbrada. */
export interface FacturapiInvoice {
  id: string;
  uuid: string;
  /** Pesos. */
  total: number;
  /** ISO 8601; puede faltar. */
  date?: string;
}

export interface InvoiceFile {
  content: Buffer;
  contentType: string;
}

/**
 * Facturas de una organización: se usa con la llave de LA ORGANIZACIÓN del
 * negocio (no la User Key de la plataforma).
 */
export interface FacturapiInvoicesApi {
  /** POST /invoices. Nunca se reintenta: podría timbrar dos veces. */
  createInvoice(input: CreateInvoiceInput): Promise<FacturapiInvoice>;
  /** POST /customers: crea el cliente (valida contra el SAT) y devuelve su id. Nunca se reintenta. */
  createCustomer(input: CustomerInput): Promise<{ id: string }>;
  /** POST /invoices tipo E (nota de crédito a público en general). Nunca se reintenta con otra clave. */
  createCreditNote(input: CreateCreditNoteInput): Promise<FacturapiInvoice>;
  /** POST /invoices (global al público en general). Nunca se reintenta con otra clave. */
  createGlobalInvoice(
    input: CreateGlobalInvoiceInput,
  ): Promise<FacturapiInvoice>;
  /** GET /invoices?external_id=: la factura timbrada con ese identificador, o null. */
  findInvoiceByExternalId(externalId: string): Promise<FacturapiInvoice | null>;
  /** POST /invoices/{id}/email; sin correo, Facturapi lo manda al correo del cliente. */
  sendInvoiceEmail(invoiceId: string, email?: string): Promise<void>;
  /** GET /invoices/{id}/pdf | xml. */
  downloadInvoice(
    invoiceId: string,
    format: 'pdf' | 'xml',
  ): Promise<InvoiceFile>;
}

/** Un concepto de la factura global: una venta. */
export interface GlobalInvoiceItem {
  description: string;
  productKey: string;
  /** Pesos con IVA incluido. */
  price: number;
  /** 0.16 o 0. */
  taxRate: number;
  /** NoIdentificacion: el código de facturación de la venta (o CB-<id>). */
  sku: string;
}

/** Factura global al público en general. */
export interface CreateGlobalInvoiceInput {
  customer: {
    legalName: string;
    taxId: string;
    taxSystem: string;
    zip: string;
  };
  use: string;
  paymentForm: string;
  paymentMethod: 'PUE' | 'PPD';
  /** Periodo que ampara: siempre diario. */
  global: { periodicity: 'day'; months: string; year: number };
  items: GlobalInvoiceItem[];
  idempotencyKey: string;
  externalId: string;
}

/**
 * Nota de crédito (CFDI de egreso). Confirmado en el OpenAPI de Facturapi
 * (InvoiceEgresoInput): requeridos type 'E', customer, payment_form e items;
 * payment_method es opcional y solo admite PUE; use por defecto G02 (aquí
 * siempre S01 por ser público en general); NO lleva el objeto `global`
 * (ese solo se exige en facturas de ingreso a público en general);
 * related_documents es un ARREGLO de {relationship, documents: [uuid]}.
 */
export interface CreateCreditNoteInput {
  customer: {
    legalName: string;
    taxId: string;
    taxSystem: string;
    zip: string;
  };
  use: string;
  paymentForm: string;
  paymentMethod: 'PUE';
  /** c_TipoRelacion y los UUID de los CFDI que esta nota disminuye. */
  relatedDocuments: { relationship: string; documents: string[] }[];
  /** Un concepto; `price` en pesos con IVA incluido. */
  item: {
    description: string;
    productKey: string;
    /** c_ClaveUnidad (ACT = actividad). */
    unitKey: string;
    price: number;
    /** 0.16 o 0. */
    taxRate: number;
  };
  idempotencyKey: string;
  externalId: string;
}
