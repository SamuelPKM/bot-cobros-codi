import type { BusinessType } from '../constants/business-type.constants';
/** GET /businesses/me (solo admin): nunca trae la API key ni el secreto. */
export interface PublicBusiness {
  id: number;
  name: string;
  businessType: BusinessType;
  peyApiKeyLast4: string;
  webhookConfigured: boolean;
  /** URL que el admin registra en el portal de pey. */
  webhookUrl: string;
  /** Cambia con cada logo nuevo; null sin logo. */
  logoVersion: string | null;
  /** false si el servidor no tiene dónde guardar logos. */
  logosEnabled: boolean;
  /** Último aviso de pey con firma válida (ISO 8601); null si nunca llegó uno. */
  lastWebhookAt: string | null;
  /** Último aviso de pey rechazado y por qué; null si nunca se rechazó uno. */
  lastWebhookRejection: { at: string; reason: WebhookRejectionReason } | null;
}

/** Por qué la API rechazó un aviso de pey. */
export type WebhookRejectionReason = 'signature' | 'timestamp' | 'no_secret' | 'malformed';
