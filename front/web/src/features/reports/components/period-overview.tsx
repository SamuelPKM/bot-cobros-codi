import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatMoney } from '@/shared/format/format';
import { Card } from '@/shared/ui/card';
import { METHOD_LABELS, OVERVIEW_DAYS } from '../constants/overview.constants';
import type { DailySummary } from '../interfaces/daily-summary.interface';
import type { ReportOverview } from '../interfaces/report-overview.interface';
import { DailyChart } from './daily-chart';
import { TIPS_ENABLED } from '@/shared/config/features';

// Piezas del inicio del panel. Cada una es una tarjeta; la página las acomoda.

const percent = new Intl.NumberFormat('es-MX', { style: 'percent', maximumFractionDigits: 0 });
const rangeDate = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const asDate = (date: string) => new Date(`${date}T00:00:00Z`);
/** 1 → "1 cobro pagado", 3 → "3 cobros pagados": cada palabra en plural. */
const charges = (n: number, what = 'cobro') =>
  `${n} ${n === 1 ? what : what.split(' ').map((w) => `${w}s`).join(' ')}`;

/** 14 → "2–3 p.m.", 11 → "11 a.m.–12 p.m." */
export function hourRange(hour: number): string {
  const h12 = (h: number) => h % 12 || 12;
  const period = (h: number) => (h < 12 ? 'a.m.' : 'p.m.');
  const next = (hour + 1) % 24;
  return period(hour) === period(next)
    ? `${h12(hour)}–${h12(next)} ${period(hour)}`
    : `${h12(hour)} ${period(hour)}–${h12(next)} ${period(next)}`;
}

/** "Del 24 nov al 30 nov". */
export const periodRangeLabel = (overview: ReportOverview) =>
  `Del ${rangeDate.format(asDate(overview.from))} al ${rangeDate.format(asDate(overview.to))}`;

/** 7 / 30 / 90 días. Cambia la URL (?dias=) para poder compartirlo, sin apilar historial. */
export function PeriodSelector({ days }: { days: number }) {
  return (
    <nav aria-label="Periodo" className="inline-flex rounded-xl bg-zinc-100 p-1 text-sm">
      {OVERVIEW_DAYS.map((d) => (
        <Link
          key={d}
          href={d === 7 ? '/panel' : `/panel?dias=${d}`}
          // Cambiar de periodo no deja paso en el historial: Atrás sale del inicio.
          replace
          scroll={false}
          aria-current={d === days ? 'page' : undefined}
          className={`rounded-lg px-3 py-1.5 font-medium transition ${
            d === days ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          {d} días
        </Link>
      ))}
    </nav>
  );
}

function Kpi({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-col gap-1 rounded-2xl bg-white p-4 ring-1 ring-zinc-200/80 sm:p-5">
      <span className="text-xs font-medium text-zinc-500 sm:text-sm">{label}</span>
      <span className="truncate text-xl font-semibold tracking-tight tabular-nums text-zinc-900 sm:text-3xl">{value}</span>
      {detail && <span className="text-xs text-zinc-500 sm:text-sm">{detail}</span>}
    </div>
  );
}

/** Cambio contra el periodo anterior: flecha + texto, nunca solo color. */
function Change({ change, days }: { change: number | null; days: number }) {
  if (change === null) return <>Sin cobros en los {days} días anteriores</>;
  if (Math.abs(change) < 0.005) return <>Igual que los {days} días anteriores</>;
  const up = change > 0;
  return (
    <span className={up ? 'text-emerald-700' : 'text-red-700'}>
      <span aria-hidden="true">{up ? '▲' : '▼'} </span>
      {up ? '+' : '−'}
      {percent.format(Math.abs(change))} vs. {days} días anteriores
    </span>
  );
}

/**
 * Una sola fila de indicadores: hoy y el periodo elegido. Lo pendiente y los
 * vencidos de hoy van como detalle, no como tarjetas aparte.
 */
export function HomeKpis({ today, overview }: { today: DailySummary; overview: ReportOverview }) {
  const { days, paid } = overview;
  const pendingToday =
    today.pending.count > 0 ? `${formatMoney(today.pending.amount)} pendiente` : 'Nada pendiente';
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Kpi
        label="Cobrado hoy"
        value={formatMoney(today.paid.amount)}
        detail={`${charges(today.paid.count)} · ${pendingToday}`}
      />
      <Kpi
        label={`Últimos ${days} días`}
        value={formatMoney(paid.amount)}
        detail={<Change change={overview.paidChange} days={days} />}
      />
      <Kpi
        label="Ticket promedio"
        value={overview.averageTicket === null ? '—' : formatMoney(overview.averageTicket)}
        detail={
          TIPS_ENABLED && paid.tips > 0
            ? `${charges(paid.count, 'cobro pagado')} · ${formatMoney(paid.tips)} de propina`
            : charges(paid.count, 'cobro pagado')
        }
      />
      <Kpi
        label="Tasa de pago"
        value={overview.paymentRate === null ? '—' : percent.format(overview.paymentRate)}
        detail={
          today.expired.count > 0
            ? `${charges(today.expired.count, 'cobro vencido')} hoy`
            : 'De los cobros que ya terminaron'
        }
      />
    </div>
  );
}

/** Lo cobrado por día, con la hora pico como subtítulo. */
export function SalesChartCard({ overview }: { overview: ReportOverview }) {
  const peak = overview.peakHour === null ? null : hourRange(overview.peakHour);
  return (
    <Card
      title="Cobrado por día"
      titleId="sales-title"
      subtitle={peak ? `${periodRangeLabel(overview)} · Hora pico: ${peak}` : periodRangeLabel(overview)}
    >
      {overview.paid.count === 0 ? (
        <EmptyState>Todavía no hay cobros pagados en este periodo.</EmptyState>
      ) : (
        <DailyChart daily={overview.daily} />
      )}
    </Card>
  );
}

/** Cuánto entra por push, QR y liga de pago. */
export function PaymentMethodsCard({ overview }: { overview: ReportOverview }) {
  const total = overview.byMethod.reduce((sum, m) => sum + m.amount, 0);
  return (
    <Card title="Cómo te pagan" titleId="methods-title" subtitle={`Últimos ${overview.days} días`}>
      {total === 0 ? (
        <EmptyState>Aquí verás cuánto entra por push, QR y liga de pago.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-5">
          {overview.byMethod.map((m) => {
            const share = m.amount / total;
            return (
              <li key={m.method} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-zinc-800">{METHOD_LABELS[m.method]}</span>
                  <span className="tabular-nums text-zinc-600">
                    {formatMoney(m.amount)} · {percent.format(share)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100" aria-hidden="true">
                  <div
                    className="h-2 rounded-full bg-emerald-600"
                    style={{ width: m.amount > 0 ? `max(${share * 100}%, 4px)` : 0 }}
                  />
                </div>
                <span className="text-xs text-zinc-500">{charges(m.count)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-zinc-200 px-6 text-center text-sm text-zinc-500">
      {children}
    </div>
  );
}
