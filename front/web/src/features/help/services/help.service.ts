import 'server-only';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import { getMyBusiness } from '@/features/businesses/services/business.service';
import type { PublicCharge } from '@/features/charges/interfaces/public-charge.interface';
import { getInvoicingSettings } from '@/features/invoicing/services/invoicing.service';
import { getOnlineStore } from '@/features/qr/services/qr.service';
import { listTeam } from '@/features/team/services/team.service';
import { getWhatsAppLink } from '@/features/whatsapp/services/whatsapp.service';
import type { HelpFacts, InboxMessage, SupportMessage } from '../interfaces/help.interface';

/** Si una revisión falla, el asistente sigue funcionando con lo demás. */
const safely = <T,>(promise: Promise<T>, fallback: T): Promise<T> => promise.catch(() => fallback);

/** Revisa en paralelo todo lo que el asistente necesita saber. */
export async function getHelpFacts(): Promise<HelpFacts> {
  const user = await getCurrentUser();
  const isAdmin = user.role === 'admin';
  const [paid, whatsapp, business, team, invoicing, store] = await Promise.all([
    safely(authedRequest<{ charges: PublicCharge[] }>('/charges?status=paid&limit=1'), { charges: [] }),
    safely(getWhatsAppLink(), { linked: false as const }),
    isAdmin ? safely(getMyBusiness(), null) : null,
    isAdmin ? safely(listTeam(), null) : null,
    isAdmin ? safely(getInvoicingSettings(), null) : null,
    isAdmin ? safely(getOnlineStore(), null) : null,
  ]);
  return {
    name: user.name.split(' ')[0],
    isAdmin,
    pey: business && {
      apiKeyLast4: business.peyApiKeyLast4,
      webhookConfigured: business.webhookConfigured,
      lastWebhookAt: business.lastWebhookAt,
      lastRejection: business.lastWebhookRejection?.reason ?? null,
    },
    hasPaidCharge: paid.charges.length > 0,
    teamSize: team ? team.filter((member) => member.active).length : null,
    whatsappLinked: whatsapp.linked,
    invoicing: invoicing?.available ? { ready: invoicing.ready, pendingSteps: invoicing.pendingSteps } : null,
    onlineStore: store?.available ? { linked: store.linked, storeName: store.storeName } : null,
  };
}

export function listMySupportMessages(): Promise<{ messages: SupportMessage[]; staff: boolean }> {
  return authedRequest('/support/mine');
}

export function listSupportInbox(status?: string): Promise<{ messages: InboxMessage[] }> {
  return authedRequest(`/support/inbox${status ? `?status=${encodeURIComponent(status)}` : ''}`);
}
