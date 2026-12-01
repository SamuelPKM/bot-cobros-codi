import { centsToPesos } from '../../../shared/money/money';
import {
  GLOBAL_CUSTOMER,
  GLOBAL_DEFAULT_LIST_DAYS,
  GLOBAL_MAX_LIST_DAYS,
  GLOBAL_RETRY_MINUTES,
  GLOBAL_TIME_ZONE,
  GLOBAL_USE,
  PUBLIC_PAYMENT_FORM,
  PUBLIC_PAYMENT_METHOD,
} from '../constants/invoicing.constants';
import type { CreateGlobalInvoiceInput } from '../interfaces/facturapi-api.interface';

const DAY_MS = 86_400_000;

/** El día calendario (YYYY-MM-DD) de un instante, en la hora de la Ciudad de México. */
export function mexicoDate(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: GLOBAL_TIME_ZONE,
  }).format(instant);
}

/** Suma (o resta) días a una fecha YYYY-MM-DD. */
export function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(value);
}

export type ListRange =
  { ok: true; from: string; to: string } | { ok: false; message: string };

/** Rango del listado de globales: por defecto los últimos 30 días; máximo 93. */
export function listRange(
  from: string | undefined,
  to: string | undefined,
  today: string,
): ListRange {
  const end = to ?? today;
  const start = from ?? shiftDate(end, -(GLOBAL_DEFAULT_LIST_DAYS - 1));
  if (!isRealDate(start) || !isRealDate(end))
    return { ok: false, message: 'Esa fecha no existe' };
  if (end < start)
    return { ok: false, message: 'La fecha final es anterior a la inicial' };
  const days =
    (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) /
      DAY_MS +
    1;
  if (days > GLOBAL_MAX_LIST_DAYS)
    return {
      ok: false,
      message: `El rango máximo es de ${GLOBAL_MAX_LIST_DAYS} días`,
    };
  return { ok: true, from: start, to: end };
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const parts: T[][] = [];
  for (let i = 0; i < items.length; i += size)
    parts.push(items.slice(i, i + size));
  return parts;
}

/** Identificador de la global para Facturapi (idempotency_key y external_id). */
export function globalExternalId(
  businessId: number,
  date: string,
  part: number,
): string {
  return `cobrale-global-${businessId}-${date}-${part}`;
}

/** Espera antes del reintento número `attempts` (1, 5, 15, 60 min y luego cada hora). */
export function retryDelayMinutes(attempts: number): number {
  return (
    GLOBAL_RETRY_MINUTES[Math.max(attempts, 1) - 1] ??
    GLOBAL_RETRY_MINUTES[GLOBAL_RETRY_MINUTES.length - 1]
  );
}

export interface GlobalSale {
  chargeId: number;
  /** Cobro sin propina. */
  subtotalCents: number;
  concept: string | null;
  invoiceCode: string | null;
}

/** El cuerpo de la global de un día: un concepto por venta, a público en general. */
export function buildGlobalInvoiceInput(args: {
  businessId: number;
  date: string;
  part: number;
  zip: string;
  product: { description: string; productKey: string; taxRate: number };
  sales: GlobalSale[];
}): CreateGlobalInvoiceInput {
  const { businessId, date, part, zip, product, sales } = args;
  const id = globalExternalId(businessId, date, part);
  return {
    customer: { ...GLOBAL_CUSTOMER, zip },
    use: GLOBAL_USE,
    paymentForm: PUBLIC_PAYMENT_FORM,
    paymentMethod: PUBLIC_PAYMENT_METHOD,
    global: {
      periodicity: 'day',
      months: date.slice(5, 7),
      year: Number(date.slice(0, 4)),
    },
    items: sales.map((sale) => ({
      description: sale.concept ?? product.description,
      productKey: product.productKey,
      price: centsToPesos(sale.subtotalCents),
      taxRate: product.taxRate,
      sku: sale.invoiceCode ?? `CB-${sale.chargeId}`,
    })),
    idempotencyKey: id,
    externalId: id,
  };
}
