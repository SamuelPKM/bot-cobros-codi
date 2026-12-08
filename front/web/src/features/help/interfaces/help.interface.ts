/** Lo que el asistente sabe de la configuración de quien pregunta (se revisa en cada visita). */
export interface HelpFacts {
  name: string;
  isAdmin: boolean;
  /** Solo admin: datos de la conexión con pey. null para el vendedor. */
  pey: {
    apiKeyLast4: string;
    webhookConfigured: boolean;
    lastWebhookAt: string | null;
    lastRejection: string | null;
  } | null;
  hasPaidCharge: boolean;
  /** Personas en el equipo, contando al admin. null para el vendedor. */
  teamSize: number | null;
  whatsappLinked: boolean;
  /** null si la facturación no está disponible en el servidor o es vendedor. */
  invoicing: { ready: boolean; pendingSteps: string[] } | null;
  /** null si no hay conexión con tiendas en el servidor o es vendedor. */
  onlineStore: { linked: boolean; storeName: string | null } | null;
}

export const SUPPORT_TOPICS = {
  'conectar-pey': 'Conectar con pey',
  'avisos-de-pago': 'Avisos de pago (un cobro no se marca pagado)',
  cobros: 'Cobros, QR y ligas',
  equipo: 'Mi equipo',
  whatsapp: 'WhatsApp',
  facturacion: 'Facturación',
  'tienda-en-linea': 'Tienda en línea',
  'plugin-woocommerce': 'Plugin de WooCommerce',
  otro: 'Otra cosa',
} as const;
export type SupportTopic = keyof typeof SUPPORT_TOPICS;

export interface SupportMessage {
  id: number;
  topic: SupportTopic;
  body: string;
  status: 'nuevo' | 'respondido' | 'cerrado';
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface InboxMessage extends SupportMessage {
  source: 'panel' | 'web' | 'plugin';
  name: string;
  contactEmail: string | null;
  businessId: number | null;
  page: string | null;
}
