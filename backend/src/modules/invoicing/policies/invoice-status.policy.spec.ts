import {
  portalInvoiceStatus,
  publicInvoiceStatus,
} from './invoice-status.policy';

describe('publicInvoiceStatus (panel)', () => {
  it('una venta reservada o ya incluida en la global se ve como in_global', () => {
    expect(publicInvoiceStatus('in_global_pending')).toBe('in_global');
    expect(publicInvoiceStatus('in_global')).toBe('in_global');
  });

  it('mientras se emite la nota o falta la factura del cliente se ve como invoicing', () => {
    expect(publicInvoiceStatus('crediting')).toBe('invoicing');
    expect(publicInvoiceStatus('credited')).toBe('invoicing');
  });

  it('los demás estados pasan igual y null es available', () => {
    expect(publicInvoiceStatus('available')).toBe('available');
    expect(publicInvoiceStatus('invoicing')).toBe('invoicing');
    expect(publicInvoiceStatus('invoiced')).toBe('invoiced');
    expect(publicInvoiceStatus(null)).toBe('available');
  });
});

describe('portalInvoiceStatus (portal del cliente)', () => {
  const paid = new Date('2026-11-10T18:00:00Z');
  const inTime = new Date('2026-11-20T18:00:00Z');
  // Un día después de vencer el plazo de 3 meses (10 de febrero).
  const late = new Date('2027-02-11T18:00:00Z');

  it('una venta en la global dentro del plazo se puede facturar: available', () => {
    expect(portalInvoiceStatus('in_global', paid, inTime)).toBe('available');
  });

  it('una venta en la global fuera de plazo (o reservada para ella) es expired', () => {
    expect(portalInvoiceStatus('in_global', paid, late)).toBe('expired');
    expect(portalInvoiceStatus('in_global_pending', paid, late)).toBe(
      'expired',
    );
  });

  it('ya facturada es invoiced sin importar el plazo', () => {
    expect(portalInvoiceStatus('invoiced', paid, late)).toBe('invoiced');
  });

  it('en proceso, con nota emitida, disponible o sin estado: available', () => {
    for (const status of [
      null,
      'available',
      'invoicing',
      'in_global_pending',
      'crediting',
      'credited',
    ])
      expect(portalInvoiceStatus(status, paid, inTime)).toBe('available');
    // Con la nota ya emitida el cliente puede terminar aunque pase el plazo.
    expect(portalInvoiceStatus('credited', paid, late)).toBe('available');
  });
});
