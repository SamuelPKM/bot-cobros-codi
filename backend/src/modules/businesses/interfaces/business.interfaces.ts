import type { BusinessType } from '../types/business-type';
import type { PeyApi } from '../../pey/interfaces/pey-api.interface';

export interface RegisterBusinessInput {
  businessName: string;
  adminName: string;
  username: string;
  password: string;
  peyApiKey: string;
  businessType: BusinessType;
}

export interface UpdateBusinessInput {
  name?: string;
  businessType?: BusinessType;
  peyApiKey?: string;
  peyWebhookSecret?: string;
}

/** El negocio como lo ve su admin: sin la API key ni el secreto. */
export interface PublicBusiness {
  id: number;
  name: string;
  businessType: BusinessType;
  peyApiKeyLast4: string;
  webhookConfigured: boolean;
  /** URL que el admin registra en el portal de pey. */
  webhookUrl: string;
  /** Cambia con cada logo nuevo (para no mostrar uno viejo de caché); null sin logo. */
  logoVersion: string | null;
  /** false si el servidor no tiene dónde guardar logos (sin LOGO_BUCKET). */
  logosEnabled: boolean;
  /** Último aviso de pey con firma válida (ISO 8601); null si nunca llegó uno. */
  lastWebhookAt: string | null;
  /** Último aviso de pey rechazado y por qué; null si nunca se rechazó uno. */
  lastWebhookRejection: {
    at: string;
    reason: 'signature' | 'timestamp' | 'no_secret' | 'malformed';
  } | null;
}

/** Lo necesario para cobrar a nombre de un negocio. */
export interface BusinessPaymentContext {
  businessName: string;
  businessType: BusinessType;
  pey: PeyApi;
}

/** A dónde va un webhook: el negocio y su secreto (null si aún no lo registra). */
export interface WebhookTarget {
  businessId: number;
  secret: string | null;
}
