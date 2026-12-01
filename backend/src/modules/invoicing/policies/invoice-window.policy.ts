import { GLOBAL_INVOICE_WINDOW_MONTHS } from '../constants/invoicing.constants';
import { mexicoDate } from './global-invoice.policy';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Último día (YYYY-MM-DD) para facturar: la fecha de la venta más `months`
 * meses; si ese mes no tiene el día (30 de febrero), su último día.
 */
function deadline(saleDate: string, months: number): string {
  const [year, month, day] = saleDate.split('-').map(Number);
  const index = year * 12 + (month - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${pad(m)}-${pad(Math.min(day, lastDay))}`;
}

/**
 * ¿Todavía se puede pedir la factura de una venta que ya va en la global?
 * Hasta el mismo día, `windowMonths` meses después de la venta (todo ese día),
 * con fechas de la Ciudad de México.
 */
export function isWithinInvoiceWindow(
  paidAt: Date,
  now: Date,
  windowMonths: number = GLOBAL_INVOICE_WINDOW_MONTHS,
): boolean {
  const sale = mexicoDate(paidAt);
  const today = mexicoDate(now);
  return today >= sale && today <= deadline(sale, windowMonths);
}
