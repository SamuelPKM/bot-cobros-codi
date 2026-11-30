import {
  escapeHtml,
  formatMoney,
  invoiceEmail,
  invoiceEmailSubject,
  invoiceMessage,
  invoicePortalUrl,
  whatsappFallbackUrl,
} from './invoice-delivery-message.policy';

describe('formatMoney', () => {
  it.each([
    [123456, '$1,234.56'],
    [15000, '$150.00'],
    [5, '$0.05'],
    [100000000, '$1,000,000.00'],
  ])('%i centavos -> %s', (cents, expected) => {
    expect(formatMoney(cents)).toBe(expected);
  });
});

describe('invoicePortalUrl', () => {
  it('sustituye {code}', () => {
    expect(
      invoicePortalUrl(
        'https://facturas.ejemplo.mx/?codigo={code}',
        '7K3M9Q2X',
      ),
    ).toBe('https://facturas.ejemplo.mx/?codigo=7K3M9Q2X');
  });
});

describe('invoiceMessage', () => {
  it('es el texto único con negocio, monto, liga y código', () => {
    expect(
      invoiceMessage({
        businessName: 'Tacos Ana',
        subtotalCents: 123456,
        url: 'https://facturas.ejemplo.mx/?codigo=7K3M9Q2X',
        code: '7K3M9Q2X',
      }),
    ).toBe(
      'Tacos Ana: recibimos tu pago de $1,234.56. ¿Necesitas factura? Entra a https://facturas.ejemplo.mx/?codigo=7K3M9Q2X con tu código 7K3M9Q2X.',
    );
  });
});

describe('whatsappFallbackUrl', () => {
  it('arma wa.me con 52 + 10 dígitos y el mensaje codificado', () => {
    const url = whatsappFallbackUrl('5512345678', 'Hola: ¿factura? & más');
    expect(url).toBe(
      `https://wa.me/525512345678?text=${encodeURIComponent('Hola: ¿factura? & más')}`,
    );
    expect(url).not.toContain(' ');
  });
});

describe('invoiceEmailSubject', () => {
  it('menciona al negocio', () => {
    expect(invoiceEmailSubject('Tacos Ana')).toBe(
      'Tu código para facturar tu compra en Tacos Ana',
    );
  });
});

describe('escapeHtml', () => {
  it('escapa los caracteres especiales', () => {
    expect(escapeHtml(`<b>"a" & 'b'</b>`)).toBe(
      '&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/b&gt;',
    );
  });
});

describe('invoiceEmail', () => {
  const input = {
    businessName: 'Tacos <Ana> & "Hijos"',
    subtotalCents: 15000,
    url: 'https://facturas.ejemplo.mx/?a=1&codigo=7K3M9Q2X',
    code: '7K3M9Q2X',
  };

  it('texto plano con el mismo contenido sin escapar', () => {
    const { text } = invoiceEmail(input);
    expect(text).toContain('Tacos <Ana> & "Hijos"');
    expect(text).toContain('$150.00');
    expect(text).toContain(input.url);
    expect(text).toContain('7K3M9Q2X');
  });

  it('HTML con el código grande, valores escapados y sin imágenes', () => {
    const { html } = invoiceEmail(input);
    expect(html).toContain('Tacos &lt;Ana&gt; &amp; &quot;Hijos&quot;');
    expect(html).not.toContain('<Ana>');
    expect(html).toContain(
      'href="https://facturas.ejemplo.mx/?a=1&amp;codigo=7K3M9Q2X"',
    );
    expect(html).toContain('font-size:32px');
    expect(html).toContain('7K3M9Q2X');
    expect(html).not.toContain('<img');
  });
});
