import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-client';
import { createServerMocks, formOf } from '../../../../test/mocks/server-mocks';

const m = createServerMocks();
vi.mock('@/features/auth/services/authed-api.service', () => ({ authedRequest: m.authedRequest }));
vi.mock('next/cache', () => ({ refresh: m.refresh }));

const { sendInvoiceCode } = await import('./send-invoice-code.action');

const form = (over: Record<string, string> = {}) =>
  formOf({ chargeId: '7', channel: 'whatsapp', to: '55 1234 5678', ...over });

describe('sendInvoiceCode', () => {
  beforeEach(() => m.reset());

  it('envío hecho: avisa con el destino enmascarado y refresca', async () => {
    m.authedRequest.mockResolvedValue({
      delivery: { channel: 'whatsapp', to: '55 •••• 5678', sent: true },
    });
    const state = await sendInvoiceCode({}, form());
    expect(m.authedRequest).toHaveBeenCalledWith('/charges/7/invoice-code/send', {
      method: 'POST',
      body: { channel: 'whatsapp', to: '5512345678' },
    });
    expect(state).toEqual({ sent: true, notice: 'Listo, se lo mandamos a 55 •••• 5678.' });
    expect(m.refresh).toHaveBeenCalledTimes(1);
  });

  it('sin envío automático: regresa la liga para abrirlo a mano', async () => {
    m.authedRequest.mockResolvedValue({
      delivery: {
        channel: 'whatsapp',
        to: '55 •••• 5678',
        sent: false,
        fallbackUrl: 'https://wa.me/525512345678?text=x',
      },
    });
    const state = await sendInvoiceCode({}, form());
    expect(state).toEqual({ fallbackUrl: 'https://wa.me/525512345678?text=x' });
    expect(m.refresh).toHaveBeenCalled();
  });

  it('valida antes de llamar a la API', async () => {
    const state = await sendInvoiceCode({}, form({ to: '123' }));
    expect(state.fieldErrors?.to).toBe('Escribe un celular de 10 dígitos.');
    expect(state.values).toEqual({ to: '123' });
    expect(m.authedRequest).not.toHaveBeenCalled();
  });

  it('datos manipulados', async () => {
    expect((await sendInvoiceCode({}, form({ chargeId: 'abc' }))).formError).toBeDefined();
    expect(m.authedRequest).not.toHaveBeenCalled();
  });

  it.each([
    [503, 'Falta configurar la página donde tus clientes piden su factura.'],
    [429, 'Ya mandaste este código varias veces. Espera un poco.'],
    [422, 'Escribe un celular de 10 dígitos.'],
  ])('error %s: muestra el mensaje de la API y no reintenta', async (status, message) => {
    m.authedRequest.mockRejectedValue(new ApiError(status, message));
    const state = await sendInvoiceCode({}, form());
    expect(state.formError).toBe(message);
    expect(m.authedRequest).toHaveBeenCalledTimes(1);
  });
});
