import { describe, expect, it } from 'vitest';
import { formOf } from '../../../../test/mocks/server-mocks';
import { deliveryLine, parseInvoiceDelivery } from './invoice-delivery.policy';

describe('parseInvoiceDelivery', () => {
  it('celular: acepta +52, espacios y guiones y lo manda a 10 dígitos', () => {
    for (const to of ['5512345678', '55 1234 5678', '+52 55-1234-5678', '+525512345678']) {
      expect(parseInvoiceDelivery(formOf({ channel: 'whatsapp', to }))).toEqual({
        ok: true,
        data: { channel: 'whatsapp', to: '5512345678' },
      });
    }
  });

  it('celular inválido', () => {
    expect(parseInvoiceDelivery(formOf({ channel: 'whatsapp', to: '123' }))).toEqual({
      ok: false,
      fieldErrors: { to: 'Escribe un celular de 10 dígitos.' },
    });
  });

  it('correo: lo limpia y revisa', () => {
    expect(parseInvoiceDelivery(formOf({ channel: 'email', to: ' cliente@gmail.com ' }))).toEqual({
      ok: true,
      data: { channel: 'email', to: 'cliente@gmail.com' },
    });
    expect(parseInvoiceDelivery(formOf({ channel: 'email', to: 'cliente@' }))).toEqual({
      ok: false,
      fieldErrors: { to: 'Escribe un correo válido.' },
    });
  });

  it('canal manipulado', () => {
    expect(parseInvoiceDelivery(formOf({ channel: 'sms', to: '5512345678' })).ok).toBe(false);
  });
});

describe('deliveryLine', () => {
  const base = {
    channel: 'whatsapp' as const,
    to: '55 •••• 5678',
    sent: true,
    automatic: false,
    at: '2026-12-01T18:05:00Z',
  };

  it('arma la línea con la hora de México', () => {
    expect(deliveryLine(base)).toBe('Enviado por WhatsApp a 55 •••• 5678 · 12:05');
    expect(deliveryLine({ ...base, channel: 'email', to: 'cl•••@gmail.com', automatic: true })).toBe(
      'Enviado automático por correo a cl•••@gmail.com · 12:05',
    );
  });
});
