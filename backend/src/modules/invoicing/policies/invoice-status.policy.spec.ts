import { publicInvoiceStatus } from './invoice-status.policy';

describe('publicInvoiceStatus', () => {
  it('una venta reservada o ya incluida en la global se ve como in_global', () => {
    expect(publicInvoiceStatus('in_global_pending')).toBe('in_global');
    expect(publicInvoiceStatus('in_global')).toBe('in_global');
  });

  it('los demás estados pasan igual y null es available', () => {
    expect(publicInvoiceStatus('available')).toBe('available');
    expect(publicInvoiceStatus('invoicing')).toBe('invoicing');
    expect(publicInvoiceStatus('invoiced')).toBe('invoiced');
    expect(publicInvoiceStatus(null)).toBe('available');
  });
});
