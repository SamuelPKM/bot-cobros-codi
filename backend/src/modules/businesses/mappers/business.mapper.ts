import type { Business } from '../entities/business.entity';
import type { PublicBusiness } from '../interfaces/business.interfaces';
import { logoVersion } from '../policies/logo-image.policy';

/** Única salida de un Business hacia la API: nunca expone credenciales. */
export function toPublicBusiness(
  business: Business,
  publicBaseUrl: string | undefined,
  logosEnabled = false,
): PublicBusiness {
  return {
    id: business.id,
    name: business.name,
    businessType: business.businessType,
    peyApiKeyLast4: business.peyApiKeyLast4,
    webhookConfigured: Boolean(business.peyWebhookSecretSealed),
    webhookUrl: `${publicBaseUrl ?? ''}/webhooks/pey/${business.webhookSlug}`,
    logoVersion: logoVersion(business.logoKey),
    logosEnabled,
    lastWebhookAt: business.lastWebhookAt?.toISOString() ?? null,
    lastWebhookRejection:
      business.lastWebhookRejectedAt && business.lastWebhookRejection
        ? {
            at: business.lastWebhookRejectedAt.toISOString(),
            reason: business.lastWebhookRejection as NonNullable<
              PublicBusiness['lastWebhookRejection']
            >['reason'],
          }
        : null,
  };
}
