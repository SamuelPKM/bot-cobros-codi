import { describe, expect, it } from 'vitest';
import type { PublicBusiness } from '../interfaces/public-business.interface';
import { peyConnection, timeAgo } from './pey-connection.policy';

const base: PublicBusiness = {
  id: 1,
  name: 'Tacos',
  businessType: 'abarrotes',
  peyApiKeyLast4: 'ab12',
  webhookConfigured: true,
  webhookUrl: 'https://api.test/webhooks/pey/x',
  logoVersion: null,
  logosEnabled: false,
  lastWebhookAt: null,
  lastWebhookRejection: null,
};

describe('peyConnection', () => {
  it('sin clave secreta pide pegarla, y dice si pey ya intenta avisar', () => {
    expect(peyConnection({ ...base, webhookConfigured: false })).toEqual({
      state: 'needs_secret',
      peyIsSending: false,
    });
    expect(
      peyConnection({
        ...base,
        webhookConfigured: false,
        lastWebhookRejection: { at: '2026-12-01T10:00:00Z', reason: 'no_secret' },
      }),
    ).toEqual({ state: 'needs_secret', peyIsSending: true });
  });

  it('configurado y sin avisos: esperando el primero', () => {
    expect(peyConnection(base)).toEqual({ state: 'waiting' });
  });

  it('un aviso válido: funciona', () => {
    expect(peyConnection({ ...base, lastWebhookAt: '2026-12-01T10:00:00Z' })).toEqual({
      state: 'working',
      at: '2026-12-01T10:00:00Z',
    });
  });

  it('rechazado después del último válido: avisa con el motivo', () => {
    expect(
      peyConnection({
        ...base,
        lastWebhookAt: '2026-12-01T10:00:00Z',
        lastWebhookRejection: { at: '2026-12-01T11:00:00Z', reason: 'signature' },
      }),
    ).toEqual({ state: 'rejected', reason: 'signature', at: '2026-12-01T11:00:00Z' });
  });

  it('un rechazo viejo no cuenta si después llegó uno válido', () => {
    expect(
      peyConnection({
        ...base,
        lastWebhookAt: '2026-12-01T12:00:00Z',
        lastWebhookRejection: { at: '2026-12-01T11:00:00Z', reason: 'signature' },
      }).state,
    ).toBe('working');
  });
});

describe('timeAgo', () => {
  const now = Date.parse('2026-12-01T12:00:00Z');
  it('dice hace cuánto, en la unidad que toca', () => {
    expect(timeAgo('2026-12-01T11:57:00Z', now)).toBe('hace 3 minutos');
    expect(timeAgo('2026-11-29T12:00:00Z', now)).toBe('anteayer');
  });
});
