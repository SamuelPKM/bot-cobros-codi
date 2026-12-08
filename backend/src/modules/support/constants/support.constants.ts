/** De qué trata el mensaje (lo elige la persona; el asistente lo propone). */
export const SUPPORT_TOPICS = [
  'conectar-pey',
  'avisos-de-pago',
  'cobros',
  'equipo',
  'whatsapp',
  'facturacion',
  'tienda-en-linea',
  'plugin-woocommerce',
  'otro',
] as const;
export type SupportTopic = (typeof SUPPORT_TOPICS)[number];

export const SUPPORT_SOURCES = ['panel', 'web', 'plugin'] as const;
export type SupportSource = (typeof SUPPORT_SOURCES)[number];

export const SUPPORT_STATUSES = ['nuevo', 'respondido', 'cerrado'] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

/** Mensajes sin sesión: pocos por IP, para que no se llene de basura. */
export const PUBLIC_SUPPORT_LIMIT = {
  default: { limit: 5, ttl: 60 * 60 * 1000 },
};
