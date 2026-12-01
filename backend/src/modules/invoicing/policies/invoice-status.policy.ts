import {
  INVOICE_STATUS_AVAILABLE,
  INVOICE_STATUS_CREDITED,
  INVOICE_STATUS_CREDITING,
  INVOICE_STATUS_IN_GLOBAL,
  INVOICE_STATUS_IN_GLOBAL_PENDING,
  INVOICE_STATUS_INVOICED,
  INVOICE_STATUS_INVOICING,
} from '../constants/invoicing.constants';
import { isWithinInvoiceWindow } from './invoice-window.policy';

/** El estado de facturación de un cobro como lo ve el panel del negocio. */
export function publicInvoiceStatus(status: string | null): string {
  if (status === null) return INVOICE_STATUS_AVAILABLE;
  if (status === INVOICE_STATUS_IN_GLOBAL_PENDING)
    return INVOICE_STATUS_IN_GLOBAL;
  // Con la nota emitida o por emitirse, la factura del cliente va en camino.
  if (status === INVOICE_STATUS_CREDITING || status === INVOICE_STATUS_CREDITED)
    return INVOICE_STATUS_INVOICING;
  return status;
}

export type PortalInvoiceStatus = 'available' | 'invoiced' | 'expired';

/**
 * El estado que ve el cliente en el portal, sin detalles internos: una venta
 * en la global dentro del plazo se puede facturar ('available'); fuera de
 * plazo es 'expired'. Lo que está en proceso (incluida la nota ya emitida,
 * que el cliente puede terminar) se sigue viendo 'available'.
 */
export function portalInvoiceStatus(
  status: string | null,
  paidAt: Date,
  now: Date,
): PortalInvoiceStatus {
  if (status === INVOICE_STATUS_INVOICED) return 'invoiced';
  if (
    (status === INVOICE_STATUS_IN_GLOBAL ||
      status === INVOICE_STATUS_IN_GLOBAL_PENDING) &&
    !isWithinInvoiceWindow(paidAt, now)
  )
    return 'expired';
  return 'available';
}
