import { deliveryLine, parseInvoiceTarget } from './invoice-delivery.policy';

describe('parseInvoiceTarget', () => {
  it('celular: acepta formato y lada, devuelve 10 dígitos', () => {
    expect(parseInvoiceTarget('whatsapp', '55 1234 5678')).toEqual({ ok: true, to: '5512345678' });
    expect(parseInvoiceTarget('whatsapp', '+52 55 1234 5678')).toEqual({ ok: true, to: '5512345678' });
  });
  it('celular inválido', () => {
    expect(parseInvoiceTarget('whatsapp', '123')).toEqual({ ok: false, error: 'Escribe un celular de 10 dígitos.' });
  });
  it('correo válido se recorta', () => {
    expect(parseInvoiceTarget('email', ' ana@correo.com ')).toEqual({ ok: true, to: 'ana@correo.com' });
  });
  it('correo inválido', () => {
    expect(parseInvoiceTarget('email', 'ana@')).toEqual({ ok: false, error: 'Escribe un correo válido.' });
  });
});

describe('deliveryLine', () => {
  const at = '2026-12-01T18:05:00.000Z';
  it('ninguna enviada: null', () => {
    expect(deliveryLine([{ channel: 'email', to: 'a', sent: false, automatic: false, at }])).toBeNull();
    expect(deliveryLine([])).toBeNull();
  });
  it('la más reciente enviada', () => {
    const line = deliveryLine([
      { channel: 'email', to: 'a•••@x.com', sent: true, automatic: false, at: '2026-12-01T17:00:00.000Z' },
      { channel: 'whatsapp', to: '55 •••• 5678', sent: true, automatic: false, at },
      { channel: 'email', to: 'z', sent: false, automatic: false, at: '2026-12-01T19:00:00.000Z' },
    ]);
    expect(line).toBe('Enviado por WhatsApp a 55 •••• 5678 · 12:05');
  });
  it('automático', () => {
    expect(deliveryLine([{ channel: 'whatsapp', to: '55 •••• 5678', sent: true, automatic: true, at }])).toBe(
      'Enviado por WhatsApp (automático) a 55 •••• 5678 · 12:05',
    );
  });
});
