/** Token de inyección del `fetch` que usa FacturapiClient (se reemplaza en pruebas). */
export const FACTURAPI_FETCH = Symbol('FACTURAPI_FETCH');

/** Token del SecretBox que cifra las llaves de las organizaciones de Facturapi. */
export const INVOICING_SECRET_BOX = Symbol('INVOICING_SECRET_BOX');

/** Token de la configuración de plataforma: `{ userKey, mode }`. */
export const FACTURAPI_SETTINGS = Symbol('FACTURAPI_SETTINGS');

export const FACTURAPI_BASE_URL = 'https://www.facturapi.io/v2';

/** Módulo embebido de Facturapi para firmar la carta manifiesto (sin logos, listo para iframe). */
export const MANIFESTO_EMBED_URL =
  'https://www.facturapi.io/embedded/manifiesto';

/** Tiempo máximo de espera de una llamada a Facturapi. */
export const FACTURAPI_TIMEOUT_MS = 15_000;

export const DEFAULT_PRODUCT_KEY = '90101501';
export const DEFAULT_PRODUCT_DESCRIPTION = 'Consumo';
export const DEFAULT_TAX_RATE = 0.16;
export const TAX_RATES = [0, 0.16] as const;

/** Tamaño máximo de cada archivo del CSD (.cer y .key pesan ~2 KB en la práctica). */
export const MAX_CERTIFICATE_FILE_BYTES = 50 * 1024;

export const INVOICE_STATUS_AVAILABLE = 'available';

export const INVOICING_UNAVAILABLE =
  'La facturación no está disponible por ahora.';
export const INVOICING_SERVICE_ERROR =
  'No pudimos comunicarnos con el servicio de facturación. Intenta de nuevo en un momento.';
export const LEGAL_REQUIRED = 'Primero guarda tus datos fiscales.';
