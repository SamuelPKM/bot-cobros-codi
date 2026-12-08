// Valida las variables de entorno al arrancar (ConfigModule `validate`).
// Si algo falta, el servidor no arranca y dice exactamente qué corregir.
//
// No hay credenciales de pey aquí: cada negocio registra su propia API key
// (regla 7.3(c) del hackatón: los cobros van a la cuenta del titular de las
// credenciales). Se guardan cifradas con ENCRYPTION_KEY.

/** Duración como la entiende @nestjs/jwt: 15m, 12h, 1d… */
export type Duration = `${number}${'s' | 'm' | 'h' | 'd'}`;

const isDuration = (value: string): value is Duration =>
  /^\d+[smhd]$/.test(value);

export interface Env {
  DATABASE_URL: string;
  /** true en Neon; false en el Postgres local de Docker. */
  DATABASE_SSL: boolean;
  AUTH_SECRET: string;
  /** 32 bytes en base64: cifra las API keys y secretos de webhook de los negocios. */
  ENCRYPTION_KEY: string;
  /** URL pública HTTPS de la API, para mostrar a cada negocio la URL de su webhook. */
  PUBLIC_BASE_URL: string | undefined;
  /**
   * Origen de la web (Next.js). Nest no sirve pantallas: con esto arma las
   * ligas a las del frontend (aceptar invitación, regreso de la liga de pago).
   */
  FRONTEND_URL: string | undefined;
  PEY_BASE_URL: string;
  PORT: number;
  /** Vigencia del Bearer token: 15m, 12h, 1d… */
  JWT_TTL: Duration;
  /** Opcional: token de acceso de Expo si activas "Enhanced Security for Push Notifications". */
  EXPO_ACCESS_TOKEN: string | undefined;
  /** Barrido periódico de cobros (true por defecto; las pruebas lo apagan). */
  SWEEPER_ENABLED: boolean;
  /** true detrás de un proxy (Caddy en AWS): toma la IP real de X-Forwarded-For para los límites. */
  TRUST_PROXY: boolean;
  /** Orígenes que pueden llamar la API desde un navegador (la demo de Expo web). */
  CORS_ORIGINS: string[];
  /**
   * Orígenes del portal externo de facturación: se SUMAN a los permitidos solo
   * para /public/invoicing/* (GET y POST). Opcional.
   */
  PUBLIC_INVOICING_ORIGINS: string[];
  /**
   * Secreto compartido con la web (Next). Con él, la API confía en la IP del
   * visitante que la web manda en X-Cobrale-Client-Ip (sus llamadas salen del servidor de Next).
   */
  FRONT_PROXY_SECRET: string | undefined;
  /** WhatsApp Cloud API (Meta). null si no está configurado: la API funciona igual sin él. */
  WHATSAPP: WhatsAppConfig | null;
  /** Demo pública: cobra con la API key de un negocio de demostración del equipo. null = apagada. */
  DEMO: DemoConfig | null;
  /** Bucket privado de S3 para los logos. Sin él, la API funciona sin logos. */
  LOGO_BUCKET: string | undefined;
  /** Región de AWS del bucket (AWS_REGION; us-east-2 por defecto). */
  AWS_REGION: string;
  /**
   * User Secret Key de la cuenta de Facturapi de Cóbrale (plataforma). Sin ella
   * la facturación está apagada para todos los negocios.
   */
  FACTURAPI_USER_KEY: string | undefined;
  /** Ambiente de Facturapi con el que se timbra: pruebas o real. */
  FACTURAPI_MODE: 'test' | 'live';
  /**
   * Portal externo donde el cliente pide su factura, con `{code}` donde va el
   * código: https://facturas.ejemplo.mx/?codigo={code}. Sin él no se puede mandar el código.
   */
  INVOICE_PORTAL_URL: string | undefined;
  /** Plantilla de WhatsApp aprobada en Meta (es_MX, 4 parámetros de cuerpo). Sin ella: respaldo wa.me. */
  WHATSAPP_INVOICE_TEMPLATE: string | undefined;
  /** Remitente verificado en Amazon SES: `Cóbrale <facturas@dominio>`. Sin él, no hay correo. */
  SES_FROM: string | undefined;
  /**
   * Backend del plugin "CoDi con pey para WooCommerce" (API Gateway). Con él,
   * un negocio puede conectar su tienda en línea y ver sus QR vigentes en el
   * panel. Sin él, la opción no aparece.
   */
  ONLINE_STORE_API_URL: string | undefined;
  /** Usuarios (separados por coma) del equipo de soporte: ven y contestan el buzón de ayuda. */
  SUPPORT_TEAM: string[];
}

export interface DemoConfig {
  businessId: number;
  /** Tope por cobro de cada visitante. */
  maxAmountCents: number;
  /** Cobros (push, QR o liga) por sesión por hora. */
  chargesPerHour: number;
}

export interface WhatsAppConfig {
  token: string;
  phoneNumberId: string;
  /** Verifica la firma X-Hub-Signature-256 de los webhooks de Meta. */
  appSecret: string;
  /** Lo inventas tú; se escribe igual al registrar el webhook en Meta. */
  verifyToken: string;
  apiVersion: string;
}

const WHATSAPP_VARS = [
  'WHATSAPP_TOKEN',
  'WHATSAPP_PHONE_NUMBER_ID',
  'WHATSAPP_APP_SECRET',
  'WHATSAPP_VERIFY_TOKEN',
] as const;

/** Un origen: esquema y host (con puerto opcional), sin ruta ni comodines. */
const ORIGIN = /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i;

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

export function validateEnv(raw: Record<string, unknown>): Env {
  const errors: string[] = [];

  const databaseUrl = text(raw.DATABASE_URL);
  if (!databaseUrl) errors.push('Falta DATABASE_URL');
  else if (!/^postgres(ql)?:\/\//.test(databaseUrl))
    errors.push('DATABASE_URL debe empezar con postgres://');

  const authSecret = text(raw.AUTH_SECRET);
  if (!authSecret) errors.push('Falta AUTH_SECRET');
  else if (authSecret.length < 32)
    errors.push('AUTH_SECRET debe tener al menos 32 caracteres');

  const encryptionKey = text(raw.ENCRYPTION_KEY);
  if (!encryptionKey) errors.push('Falta ENCRYPTION_KEY');
  else if (Buffer.from(encryptionKey, 'base64').length !== 32)
    errors.push('ENCRYPTION_KEY debe ser 32 bytes en base64');

  const publicBaseUrl = text(raw.PUBLIC_BASE_URL)?.replace(/\/+$/, '');
  if (publicBaseUrl && !/^https:\/\/[^/]+$/.test(publicBaseUrl))
    errors.push('PUBLIC_BASE_URL debe ser https:// y sin ruta');

  // https, o http solo en localhost para desarrollo.
  const frontendUrl = text(raw.FRONTEND_URL)?.replace(/\/+$/, '');
  if (
    frontendUrl &&
    !/^(https:\/\/[^/]+|http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?)$/.test(
      frontendUrl,
    )
  )
    errors.push(
      'FRONTEND_URL debe ser https:// sin ruta (o http://localhost en desarrollo)',
    );

  const port = Number(text(raw.PORT) ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535)
    errors.push('PORT debe ser un número de puerto');

  const jwtTtl = text(raw.JWT_TTL) ?? '12h';
  if (!isDuration(jwtTtl))
    errors.push('JWT_TTL debe tener la forma 15m, 12h o 1d');

  const corsOrigins = (text(raw.CORS_ORIGINS) ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const badOrigins = corsOrigins.filter((origin) => !ORIGIN.test(origin));
  if (badOrigins.length > 0)
    errors.push(
      `CORS_ORIGINS solo acepta orígenes como https://mi-demo.app (sin ruta ni *): ${badOrigins.join(', ')}`,
    );

  const invoicingOrigins = (text(raw.PUBLIC_INVOICING_ORIGINS) ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const badInvoicingOrigins = invoicingOrigins.filter(
    (origin) => !ORIGIN.test(origin),
  );
  if (badInvoicingOrigins.length > 0)
    errors.push(
      `PUBLIC_INVOICING_ORIGINS solo acepta orígenes como https://facturas.mi-negocio.com (sin ruta ni *): ${badInvoicingOrigins.join(', ')}`,
    );

  // WhatsApp: opcional, pero completo o nada.
  const whatsappPresent = WHATSAPP_VARS.filter((name) => text(raw[name]));
  const whatsappMissing = WHATSAPP_VARS.filter((name) => !text(raw[name]));
  if (whatsappPresent.length > 0 && whatsappMissing.length > 0)
    errors.push(`Para activar WhatsApp faltan: ${whatsappMissing.join(', ')}`);

  const frontProxySecret = text(raw.FRONT_PROXY_SECRET);
  if (frontProxySecret !== undefined && frontProxySecret.length < 32)
    errors.push('FRONT_PROXY_SECRET debe tener al menos 32 caracteres');

  // Demo pública: opcional.
  let demo: DemoConfig | null = null;
  const demoBusiness = text(raw.DEMO_BUSINESS_ID);
  if (demoBusiness !== undefined) {
    const businessId = Number(demoBusiness);
    const maxAmount = Number(text(raw.DEMO_MAX_AMOUNT) ?? 1);
    const chargesPerHour = Number(text(raw.DEMO_CHARGES_PER_HOUR) ?? 10);
    if (!Number.isInteger(businessId) || businessId <= 0)
      errors.push(
        'DEMO_BUSINESS_ID debe ser el id (número) del negocio de demostración',
      );
    if (!Number.isFinite(maxAmount) || maxAmount <= 0)
      errors.push('DEMO_MAX_AMOUNT debe ser un monto en pesos mayor a 0');
    if (!Number.isInteger(chargesPerHour) || chargesPerHour <= 0)
      errors.push('DEMO_CHARGES_PER_HOUR debe ser un entero mayor a 0');
    demo = {
      businessId,
      maxAmountCents: Math.round(maxAmount * 100),
      chargesPerHour,
    };
  }

  // Nombres de bucket de S3: 3-63 caracteres, minúsculas, números, puntos y guiones.
  const logoBucket = text(raw.LOGO_BUCKET);
  if (logoBucket && !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(logoBucket))
    errors.push('LOGO_BUCKET debe ser el nombre de un bucket de S3');

  const onlineStoreApiUrl = text(raw.ONLINE_STORE_API_URL)?.replace(/\/+$/, '');
  if (onlineStoreApiUrl && !/^https:\/\/[^/\s]+$/.test(onlineStoreApiUrl))
    errors.push('ONLINE_STORE_API_URL debe ser https://host, sin ruta');

  const facturapiMode = text(raw.FACTURAPI_MODE) ?? 'test';
  if (facturapiMode !== 'test' && facturapiMode !== 'live')
    errors.push('FACTURAPI_MODE debe ser test o live');

  const invoicePortalUrl = text(raw.INVOICE_PORTAL_URL);
  if (
    invoicePortalUrl &&
    !(
      /^https?:\/\/[^\s]+$/.test(invoicePortalUrl) &&
      invoicePortalUrl.includes('{code}')
    )
  )
    errors.push(
      'INVOICE_PORTAL_URL debe ser una liga http(s) con {code}, como https://facturas.mi-negocio.com/?codigo={code}',
    );

  if (errors.length > 0) {
    throw new Error(
      `Configuración inválida (revisa tu .env):\n- ${errors.join('\n- ')}`,
    );
  }

  return {
    DATABASE_URL: databaseUrl!,
    DATABASE_SSL: text(raw.DATABASE_SSL) === 'true',
    AUTH_SECRET: authSecret!,
    ENCRYPTION_KEY: encryptionKey!,
    PUBLIC_BASE_URL: publicBaseUrl,
    FRONTEND_URL: frontendUrl,
    PEY_BASE_URL: (text(raw.PEY_BASE_URL) ?? 'https://api.pey.mx').replace(
      /\/+$/,
      '',
    ),
    PORT: port,
    JWT_TTL: jwtTtl as Duration,
    EXPO_ACCESS_TOKEN: text(raw.EXPO_ACCESS_TOKEN),
    SWEEPER_ENABLED: text(raw.SWEEPER_ENABLED) !== 'false',
    TRUST_PROXY: text(raw.TRUST_PROXY) === 'true',
    CORS_ORIGINS: corsOrigins,
    PUBLIC_INVOICING_ORIGINS: invoicingOrigins,
    FRONT_PROXY_SECRET: frontProxySecret,
    WHATSAPP:
      whatsappMissing.length === 0
        ? {
            token: text(raw.WHATSAPP_TOKEN)!,
            phoneNumberId: text(raw.WHATSAPP_PHONE_NUMBER_ID)!,
            appSecret: text(raw.WHATSAPP_APP_SECRET)!,
            verifyToken: text(raw.WHATSAPP_VERIFY_TOKEN)!,
            apiVersion: text(raw.WHATSAPP_API_VERSION) ?? 'v23.0',
          }
        : null,
    DEMO: demo,
    LOGO_BUCKET: logoBucket,
    AWS_REGION: text(raw.AWS_REGION) ?? 'us-east-2',
    FACTURAPI_USER_KEY: text(raw.FACTURAPI_USER_KEY),
    FACTURAPI_MODE: facturapiMode as 'test' | 'live',
    INVOICE_PORTAL_URL: invoicePortalUrl,
    WHATSAPP_INVOICE_TEMPLATE: text(raw.WHATSAPP_INVOICE_TEMPLATE),
    SES_FROM: text(raw.SES_FROM),
    ONLINE_STORE_API_URL: onlineStoreApiUrl,
    SUPPORT_TEAM: (text(raw.SUPPORT_TEAM) ?? '')
      .split(',')
      .map((u) => u.trim().toLowerCase())
      .filter(Boolean),
  };
}
