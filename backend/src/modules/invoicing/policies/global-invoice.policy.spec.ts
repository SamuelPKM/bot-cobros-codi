import {
  buildGlobalInvoiceInput,
  chunk,
  globalExternalId,
  isRealDate,
  listRange,
  mexicoDate,
  retryDelayMinutes,
  shiftDate,
} from './global-invoice.policy';

describe('mexicoDate', () => {
  it('cuenta el día en la hora de la Ciudad de México (UTC-6)', () => {
    expect(mexicoDate(new Date('2026-11-29T05:59:59.000Z'))).toBe('2026-11-28');
    expect(mexicoDate(new Date('2026-11-29T06:00:00.000Z'))).toBe('2026-11-29');
    expect(mexicoDate(new Date('2026-11-30T05:59:59.999Z'))).toBe('2026-11-29');
  });
});

describe('shiftDate', () => {
  it('suma y resta días, cruzando mes y año', () => {
    expect(shiftDate('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftDate('2026-02-27', 2)).toBe('2026-03-01');
  });
});

describe('isRealDate', () => {
  it('acepta solo fechas que existen', () => {
    expect(isRealDate('2026-02-28')).toBe(true);
    expect(isRealDate('2026-02-30')).toBe(false);
    expect(isRealDate('2026-13-01')).toBe(false);
    expect(isRealDate('26-1-1')).toBe(false);
  });
});

describe('listRange', () => {
  const today = '2026-11-30';
  it('por defecto son los últimos 30 días, hoy incluido', () => {
    expect(listRange(undefined, undefined, today)).toEqual({
      ok: true,
      from: '2026-11-01',
      to: '2026-11-30',
    });
  });
  it('acepta un rango de hasta 93 días', () => {
    expect(listRange('2026-08-30', '2026-11-30', today)).toEqual({
      ok: true,
      from: '2026-08-30',
      to: '2026-11-30',
    });
  });
  it('rechaza fechas inexistentes, invertidas o de más de 93 días', () => {
    expect(listRange('2026-02-30', '2026-03-01', today).ok).toBe(false);
    expect(listRange('2026-11-30', '2026-11-01', today).ok).toBe(false);
    expect(listRange('2026-08-29', '2026-11-30', today).ok).toBe(false);
  });
});

describe('chunk', () => {
  it('parte en grupos del tamaño pedido', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 2)).toEqual([]);
  });
  it('1001 ventas son dos partes: 1000 y 1', () => {
    const parts = chunk(
      Array.from({ length: 1001 }, (_, i) => i),
      1000,
    );
    expect(parts.map((p) => p.length)).toEqual([1000, 1]);
  });
});

describe('globalExternalId', () => {
  it('lleva negocio, día y parte', () => {
    expect(globalExternalId(7, '2026-11-29', 2)).toBe(
      'cobrale-global-7-2026-11-29-2',
    );
  });
});

describe('retryDelayMinutes', () => {
  it('espera 1, 5, 15 y 60 minutos y luego una hora', () => {
    expect([1, 2, 3, 4, 5, 9].map(retryDelayMinutes)).toEqual([
      1, 5, 15, 60, 60, 60,
    ]);
  });
});

describe('buildGlobalInvoiceInput', () => {
  const base = {
    businessId: 7,
    date: '2026-11-29',
    part: 1,
    zip: '44100',
    product: {
      description: 'Consumo',
      productKey: '90101501',
      taxRate: 0.16,
    },
    sales: [
      {
        chargeId: 10,
        subtotalCents: 15000,
        concept: 'Tacos',
        invoiceCode: 'ABCD2345',
      },
      { chargeId: 11, subtotalCents: 5050, concept: null, invoiceCode: null },
    ],
  };

  it('va a público en general con uso S01, transferencia, PUE y periodo diario', () => {
    const input = buildGlobalInvoiceInput(base);
    expect(input.customer).toEqual({
      legalName: 'PUBLICO EN GENERAL',
      taxId: 'XAXX010101000',
      taxSystem: '616',
      zip: '44100',
    });
    expect(input.use).toBe('S01');
    expect(input.paymentForm).toBe('03');
    expect(input.paymentMethod).toBe('PUE');
    expect(input.global).toEqual({
      periodicity: 'day',
      months: '11',
      year: 2026,
    });
  });

  it('arma un concepto por venta, con subtotal (sin propina), concepto o descripción del negocio y NoIdentificacion', () => {
    const { items } = buildGlobalInvoiceInput(base);
    expect(items).toEqual([
      {
        description: 'Tacos',
        productKey: '90101501',
        price: 150,
        taxRate: 0.16,
        sku: 'ABCD2345',
      },
      {
        description: 'Consumo',
        productKey: '90101501',
        price: 50.5,
        taxRate: 0.16,
        sku: 'CB-11',
      },
    ]);
  });

  it('idempotency_key y external_id son los mismos y cambian con la parte', () => {
    const one = buildGlobalInvoiceInput(base);
    expect(one.idempotencyKey).toBe('cobrale-global-7-2026-11-29-1');
    expect(one.externalId).toBe(one.idempotencyKey);
    expect(buildGlobalInvoiceInput({ ...base, part: 2 }).externalId).toBe(
      'cobrale-global-7-2026-11-29-2',
    );
  });
});
