import {
  INVOICE_STATUS_AVAILABLE,
  INVOICE_STATUS_IN_GLOBAL,
  INVOICE_STATUS_IN_GLOBAL_PENDING,
} from '../constants/invoicing.constants';

/** El estado de facturación de un cobro como lo ven el panel y el portal. */
export function publicInvoiceStatus(status: string | null): string {
  if (status === null) return INVOICE_STATUS_AVAILABLE;
  return status === INVOICE_STATUS_IN_GLOBAL_PENDING
    ? INVOICE_STATUS_IN_GLOBAL
    : status;
}
