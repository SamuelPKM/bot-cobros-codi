import type { GlobalInvoice, GlobalInvoiceStatus } from '../interfaces/global-invoice.interface';

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MAX_DAYS = 93;
const DEFAULT_DAYS = 30;
const DAY_MS = 86_400_000;

const mexicoDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Hoy en la Ciudad de México, AAAA-MM-DD. */
export const todayInMexicoCity = (now: Date = new Date()): string => mexicoDay.format(now);

/** Ayer en la Ciudad de México: el último día del que se puede generar la global. */
export const yesterdayInMexicoCity = (now: Date = new Date()): string =>
  fromMs(toMs(todayInMexicoCity(now)) - DAY_MS);

export type GlobalsRange =
  | { ok: true; from: string; to: string; query: string }
  | { ok: false; error: string };

/** Rango de la lista: las dos fechas o ninguna (últimos 30 días). Máximo 93 días. */
export function parseGlobalsRange(params: URLSearchParams, now: Date = new Date()): GlobalsRange {
  let from = params.get('from')?.trim() || '';
  let to = params.get('to')?.trim() || '';
  if (!from && !to) {
    to = todayInMexicoCity(now);
    from = fromMs(toMs(to) - (DEFAULT_DAYS - 1) * DAY_MS);
  } else if (!from || !to) {
    return { ok: false, error: 'Elige las dos fechas o ninguna.' };
  } else if (!DATE.test(from) || !DATE.test(to)) {
    return { ok: false, error: 'Revisa las fechas.' };
  } else if (from > to) {
    return { ok: false, error: 'La fecha inicial debe ser anterior a la final.' };
  } else if ((toMs(to) - toMs(from)) / DAY_MS + 1 > MAX_DAYS) {
    return { ok: false, error: `El rango puede ser de máximo ${MAX_DAYS} días.` };
  }
  return { ok: true, from, to, query: `?${new URLSearchParams({ from, to }).toString()}` };
}

const STATUS_LABELS: Record<GlobalInvoiceStatus, string> = {
  valid: 'Timbrada',
  pending: 'En proceso',
  issuing: 'En proceso',
  failed: 'Falló',
  cancelled: 'Cancelada',
};

export const globalStatusLabel = (status: GlobalInvoiceStatus): string => STATUS_LABELS[status];

/** "2026-12-04" → "04/12/2026". */
export const formatDay = (day: string): string => day.split('-').reverse().join('/');

/** Fecha de la fila; si el día tiene varias partes, indica cuál. */
export const globalRowLabel = (g: Pick<GlobalInvoice, 'date' | 'part'>): string =>
  g.part > 1 ? `${formatDay(g.date)} (parte ${g.part})` : formatDay(g.date);
