import { invoiceColumn } from './invoice-column.policy';

describe('invoiceColumn', () => {
  it('queda vacía sin factura', () => {
    expect(invoiceColumn(null, null)).toBe('');
  });
  it('factura del cliente', () => {
    expect(invoiceColumn('UUID-1', null)).toBe('cliente UUID-1');
  });
  it('global timbrada o pendiente', () => {
    expect(invoiceColumn(null, 'UUID-2')).toBe('global UUID-2');
    expect(invoiceColumn(null, '')).toBe('global pendiente');
  });
  it('la del cliente manda si hubiera ambas', () => {
    expect(invoiceColumn('UUID-1', 'UUID-2')).toBe('cliente UUID-1');
  });
});
