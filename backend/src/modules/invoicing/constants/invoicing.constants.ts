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

/** Estados de facturación de un cobro (charges.invoice_status). */
export const INVOICE_STATUS_INVOICING = 'invoicing';
export const INVOICE_STATUS_INVOICED = 'invoiced';

/** Una reserva de timbrado más vieja que esto se puede retomar. */
export const INVOICE_CLAIM_TTL_SECONDS = 120;

/** Límites de la API pública (ventana de 10 minutos). */
export const PUBLIC_WINDOW_MS = 10 * 60 * 1000;
export const PUBLIC_GET_LIMIT = 30;
export const PUBLIC_POST_LIMIT = 10;
/** Intentos fallidos por código antes de bloquearlo. */
export const CODE_FAILURE_LIMIT = 5;

export const PUBLIC_PAYMENT_FORM = '03';
export const PUBLIC_PAYMENT_METHOD = 'PUE';

export const PURCHASE_NOT_FOUND = 'No encontramos una compra con ese código.';
export const ALREADY_INVOICED = 'Esta compra ya tiene factura.';
export const INVOICE_IN_PROGRESS =
  'Estamos generando tu factura, intenta en un momento.';
export const BUSINESS_NOT_READY =
  'Este negocio todavía no puede facturar. Pídele que active la facturación.';
export const INVOICE_TEMPORARY_ERROR =
  'No pudimos generar tu factura por ahora. Intenta de nuevo en unos minutos.';
export const INVOICE_PENDING_RECONCILIATION =
  'Tu factura está en proceso. Intenta más tarde.';
export const PENDING_RECONCILIATION_NOTE = 'pendiente de conciliar';

export const TOO_MANY_REQUESTS_MESSAGE =
  'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';

/** Token de la configuración del envío del código: `{ portalUrl, whatsappTemplate, sesFrom }`. */
export const INVOICE_DELIVERY_SETTINGS = Symbol('INVOICE_DELIVERY_SETTINGS');

export const DELIVERY_WHATSAPP_LANGUAGE = 'es_MX';
/** Envíos del código por cobro y por persona en una hora. */
export const DELIVERIES_PER_CHARGE_PER_HOUR = 5;
export const DELIVERIES_PER_USER_PER_HOUR = 30;
/** Cuántos envíos recientes muestra el detalle del cobro. */
export const DELIVERIES_SHOWN = 5;

export const DELIVERY_PORTAL_MISSING =
  'Falta configurar la página donde tus clientes piden su factura.';
export const DELIVERY_EMAIL_UNAVAILABLE =
  'El envío por correo no está disponible por ahora.';
export const DELIVERY_EMAIL_FAILED =
  'No pudimos mandar el correo. Intenta de nuevo en un momento.';
export const DELIVERY_NO_CODE =
  'Este cobro todavía no tiene código de factura.';
export const DELIVERY_TOO_MANY =
  'Ya mandaste este código varias veces. Espera un poco.';
export const DELIVERY_BAD_PHONE = 'Escribe un celular de 10 dígitos.';
export const DELIVERY_BAD_EMAIL = 'Escribe un correo válido.';

/** Cobro reservado por una factura global que aún no se timbra / ya incluido en una. */
export const INVOICE_STATUS_IN_GLOBAL_PENDING = 'in_global_pending';
export const INVOICE_STATUS_IN_GLOBAL = 'in_global';

/** Factura global diaria al público en general. */
export const GLOBAL_TIME_ZONE = 'America/Mexico_City';
export const GLOBAL_CUSTOMER = {
  legalName: 'PUBLICO EN GENERAL',
  taxId: 'XAXX010101000',
  taxSystem: '616',
} as const;
export const GLOBAL_USE = 'S01';
/** Conceptos máximos por factura global; si hay más, se parte en varias. */
export const GLOBAL_MAX_ITEMS = 1000;
/** Cuántos días atrás busca ventas sin global (por si el servidor estuvo caído). */
export const GLOBAL_RECOVERY_DAYS = 7;
/** Espera entre reintentos tras un fallo temporal, en minutos; después, cada hora. */
export const GLOBAL_RETRY_MINUTES = [1, 5, 15, 60] as const;
/** Reserva de una global mientras se timbra; pasado este tiempo se puede retomar. */
export const GLOBAL_LEASE_MINUTES = 2;
/** Llave del advisory lock del proceso de globales. */
export const GLOBAL_LOCK_KEY = 727_002;
export const GLOBAL_DEFAULT_LIST_DAYS = 30;
export const GLOBAL_MAX_LIST_DAYS = 93;

export const GLOBAL_DAY_NOT_FINISHED =
  'Solo puedes generar la global de días que ya terminaron.';
export const GLOBAL_NO_SALES = 'No hubo ventas sin factura ese día.';
export const GLOBAL_NOT_READY = 'Primero termina de configurar tu facturación.';
export const GLOBAL_NOT_FOUND = 'No encontramos esa factura global.';
export const GLOBAL_TEMPORARY_ERROR =
  'No pudimos comunicarnos con el servicio de facturación. Se reintentará en un momento.';

/**
 * Nota de crédito (CFDI de egreso) con la que se disminuye la factura global
 * cuando el cliente pide su factura de una venta que ya iba en ella.
 */
export const INVOICE_STATUS_CREDITING = 'crediting';
export const INVOICE_STATUS_CREDITED = 'credited';
export const CREDIT_NOTE_PRODUCT_KEY = '84111506';
export const CREDIT_NOTE_UNIT_KEY = 'ACT';
/** c_TipoRelacion 01: nota de crédito de los documentos relacionados. */
export const CREDIT_NOTE_RELATIONSHIP = '01';

/**
 * Plazo para pedir la factura de una venta que ya está en la global: hasta el
 * mismo día, N meses después de la venta (fechas de la Ciudad de México). Lo
 * pidió el usuario: 3 meses. Cámbialo aquí.
 */
export const GLOBAL_INVOICE_WINDOW_MONTHS = 3;

/** Días tras la nota de crédito sin factura del cliente para devolver la venta a la siguiente global. */
export const CREDIT_ABANDON_DAYS = 3;
/** Espera para reintentar la factura del cliente tras un fallo temporal, en minutos. */
export const CREDITED_RETRY_MINUTES = 1;

export const INVOICE_WINDOW_EXPIRED =
  'Ya pasó el plazo para facturar esta compra. Pide tu factura directamente al negocio.';
export const GLOBAL_CLOSING =
  'Estamos cerrando la factura del día. Intenta de nuevo en unos minutos.';
export const INVOICE_FILE_NOT_FOUND = 'No encontramos esa factura.';
