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
