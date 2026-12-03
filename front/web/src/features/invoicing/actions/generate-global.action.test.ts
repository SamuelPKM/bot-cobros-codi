import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-client';
import { createServerMocks, formOf } from '../../../../test/mocks/server-mocks';

const m = createServerMocks();
vi.mock('@/features/auth/services/authed-api.service', () => ({ authedRequest: m.authedRequest }));
vi.mock('next/cache', () => ({ refresh: m.refresh }));

const { generateGlobal } = await import('./generate-global.action');

describe('generateGlobal', () => {
  beforeEach(() => m.reset());

  it('con éxito: manda la fecha una sola vez y refresca', async () => {
    m.authedRequest.mockResolvedValue({ globals: [{ id: 1 }] });
    const state = await generateGlobal({}, formOf({ date: '2026-12-04' }));
    expect(m.authedRequest).toHaveBeenCalledTimes(1);
    expect(m.authedRequest).toHaveBeenCalledWith('/businesses/me/invoicing/globals', {
      method: 'POST',
      body: { date: '2026-12-04' },
    });
    expect(state.notice).toBe('Listo, la factura global quedó en proceso.');
    expect(m.refresh).toHaveBeenCalledTimes(1);
  });

  it('sin ventas: muestra el mensaje de la API', async () => {
    m.authedRequest.mockResolvedValue({ globals: [], message: 'No hubo ventas sin factura ese día.' });
    const state = await generateGlobal({}, formOf({ date: '2026-12-04' }));
    expect(state.notice).toBe('No hubo ventas sin factura ese día.');
    expect(m.refresh).toHaveBeenCalled();
  });

  it('422: muestra el error y no reintenta', async () => {
    m.authedRequest.mockRejectedValue(
      new ApiError(422, 'Solo puedes generar la global de días que ya terminaron.'),
    );
    const state = await generateGlobal({}, formOf({ date: '2026-12-04' }));
    expect(state.formError).toBe('Solo puedes generar la global de días que ya terminaron.');
    expect(m.authedRequest).toHaveBeenCalledTimes(1);
    expect(m.refresh).toHaveBeenCalled();
  });

  it('fecha inválida: no llama a la API', async () => {
    const state = await generateGlobal({}, formOf({ date: 'ayer' }));
    expect(state.fieldErrors?.date).toBe('Elige el día.');
    expect(m.authedRequest).not.toHaveBeenCalled();
  });
});
