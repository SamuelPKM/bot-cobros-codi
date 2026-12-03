import { isWithinInvoiceWindow } from './invoice-window.policy';

/** Hora de la Ciudad de México = UTC-6 (sin horario de verano). */
const cdmx = (iso: string) => new Date(`${iso}-06:00`);

describe('isWithinInvoiceWindow', () => {
  it('el mismo día de la venta sí', () => {
    const paid = cdmx('2026-11-28T14:30:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2026-11-28T15:00:00'))).toBe(true);
  });

  it('en el mes siguiente todavía sí', () => {
    const paid = cdmx('2026-11-28T14:30:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2026-12-01T00:00:00'))).toBe(true);
    expect(isWithinInvoiceWindow(paid, cdmx('2027-01-15T10:00:00'))).toBe(true);
  });

  it('hasta el mismo día, 3 meses después (hora de CDMX), todo el día', () => {
    const paid = cdmx('2026-11-28T14:30:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2027-02-28T23:59:59'))).toBe(true);
    // Ya es 1 de marzo en UTC, pero en CDMX aún es 28 de febrero.
    expect(isWithinInvoiceWindow(paid, new Date('2027-03-01T05:59:59Z'))).toBe(
      true,
    );
  });

  it('desde el día siguiente al vencimiento (hora de CDMX) ya no', () => {
    const paid = cdmx('2026-11-28T14:30:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2027-03-01T00:00:00'))).toBe(
      false,
    );
    expect(isWithinInvoiceWindow(paid, new Date('2027-03-01T06:00:00Z'))).toBe(
      false,
    );
  });

  it('si el mes de vencimiento es más corto, vence su último día', () => {
    // 30 de noviembre + 3 meses = 30 de febrero, que no existe: vence el 28.
    const paid = cdmx('2026-11-30T12:00:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2027-02-28T23:59:59'))).toBe(true);
    expect(isWithinInvoiceWindow(paid, cdmx('2027-03-01T00:00:00'))).toBe(
      false,
    );
  });

  it('una venta de las 23:00 del último día usa la fecha de CDMX, no la de UTC', () => {
    // 2026-12-01T05:00Z es 30 de noviembre, 23:00 en CDMX: vence el 28 de febrero.
    const paid = new Date('2026-12-01T05:00:00Z');
    expect(isWithinInvoiceWindow(paid, cdmx('2027-02-28T20:00:00'))).toBe(true);
    expect(isWithinInvoiceWindow(paid, cdmx('2027-03-01T08:00:00'))).toBe(
      false,
    );
  });

  it('cruza el fin de año', () => {
    const paid = cdmx('2026-12-31T20:00:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2027-03-31T23:59:59'))).toBe(true);
    expect(isWithinInvoiceWindow(paid, cdmx('2027-04-01T00:00:00'))).toBe(
      false,
    );
  });

  it('con otro plazo (1 mes) se recorre igual', () => {
    const paid = cdmx('2026-11-28T14:30:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2026-12-28T23:59:59'), 1)).toBe(
      true,
    );
    expect(isWithinInvoiceWindow(paid, cdmx('2026-12-29T00:00:00'), 1)).toBe(
      false,
    );
  });

  it('una fecha anterior a la venta no es válida', () => {
    const paid = cdmx('2026-11-28T14:30:00');
    expect(isWithinInvoiceWindow(paid, cdmx('2026-10-31T10:00:00'))).toBe(
      false,
    );
  });
});
