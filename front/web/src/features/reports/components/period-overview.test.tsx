import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TIPS_ENABLED } from '@/shared/config/features';
import { initials } from '@/shared/ui/avatar';
import { greeting } from '@/features/businesses/components/business-header';
import type { ReportOverview } from '../interfaces/report-overview.interface';
import type { DailySummary } from '../interfaces/daily-summary.interface';
import {
  HomeKpis,
  hourRange,
  PaymentMethodsCard,
  PeriodSelector,
  SalesChartCard,
} from './period-overview';

const day = (date: string, amount: number, count: number) => ({ date, amount, count });

const overview: ReportOverview = {
  businessName: 'Tacos La Esquina',
  logoVersion: null,
  days: 7,
  from: '2026-11-18',
  to: '2026-11-24',
  paid: { count: 4, amount: 400, tips: 0 },
  previousPaidAmount: 320,
  paidChange: 0.25,
  averageTicket: 100,
  paymentRate: 0.8,
  daily: [
    day('2026-11-18', 0, 0),
    day('2026-11-19', 100, 1),
    day('2026-11-20', 0, 0),
    day('2026-11-21', 0, 0),
    day('2026-11-22', 200, 2),
    day('2026-11-23', 0, 0),
    day('2026-11-24', 100, 1),
  ],
  byMethod: [
    { method: 'push', count: 1, amount: 100 },
    { method: 'qr', count: 3, amount: 300 },
    { method: 'link', count: 0, amount: 0 },
  ],
  peakHour: 14,
};

const today: DailySummary = {
  date: '2026-11-24',
  paid: { count: 2, amount: 175, tips: 0 },
  pending: { count: 3, amount: 410 },
  expired: { count: 1 },
  byPerson: null,
};
const empty: ReportOverview = {
  ...overview,
  paid: { count: 0, amount: 0, tips: 0 },
  paidChange: null,
  averageTicket: null,
  paymentRate: null,
  peakHour: null,
  daily: overview.daily.map((d) => ({ ...d, amount: 0, count: 0 })),
  byMethod: overview.byMethod.map((m) => ({ ...m, amount: 0, count: 0 })),
};

describe('HomeKpis', () => {
  it.skipIf(TIPS_ENABLED)('con la propina apagada no la menciona', () => {
    render(<HomeKpis today={today} overview={{ ...overview, paid: { count: 4, amount: 400, tips: 30 } }} />);
    expect(within(screen.getByRole('group', { name: 'Ticket promedio' })).getByText('4 cobros pagados')).toBeInTheDocument();
    expect(screen.queryByText(/propina/)).not.toBeInTheDocument();
  });

  it('una sola fila: hoy, el periodo con su cambio en texto, ticket y tasa de pago', () => {
    render(<HomeKpis today={today} overview={overview} />);
    expect(screen.getAllByRole('group')).toHaveLength(4);
    const hoy = screen.getByRole('group', { name: 'Cobrado hoy' });
    expect(within(hoy).getByText('$175.00')).toBeInTheDocument();
    expect(within(hoy).getByText('2 cobros · $410.00 pendiente')).toBeInTheDocument();
    const period = screen.getByRole('group', { name: 'Últimos 7 días' });
    expect(within(period).getByText('$400.00')).toBeInTheDocument();
    expect(within(period).getByText(/\+25\s?% vs\. 7 días anteriores/)).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Ticket promedio' })).getByText('$100.00')).toBeInTheDocument();
    const rate = screen.getByRole('group', { name: 'Tasa de pago' });
    expect(within(rate).getByText(/80\s?%/)).toBeInTheDocument();
    expect(within(rate).getByText('1 cobro vencido hoy')).toBeInTheDocument();
  });

  it.skipIf(!TIPS_ENABLED)('pluraliza bien y dice cuánto de propina incluye', () => {
    render(<HomeKpis today={today} overview={{ ...overview, paid: { count: 4, amount: 400, tips: 30 } }} />);
    expect(
      within(screen.getByRole('group', { name: 'Ticket promedio' })).getByText('4 cobros pagados · $30.00 de propina'),
    ).toBeInTheDocument();
  });

  it('sin cobros pendientes ni periodo anterior, lo dice en palabras', () => {
    render(<HomeKpis today={{ ...today, pending: { count: 0, amount: 0 } }} overview={empty} />);
    expect(screen.getByText(/Nada pendiente/)).toBeInTheDocument();
    expect(screen.getByText('Sin cobros en los 7 días anteriores')).toBeInTheDocument();
  });
});

describe('PeriodSelector', () => {
  it('marca el periodo elegido y enlaza los otros', () => {
    render(<PeriodSelector days={7} />);
    expect(screen.getByRole('link', { name: '7 días' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: '30 días' })).toHaveAttribute('href', '/panel?dias=30');
  });
});

describe('PaymentMethodsCard', () => {
  it('reparte lo cobrado por medio de pago', () => {
    render(<PaymentMethodsCard overview={overview} />);
    expect(screen.getByText('QR')).toBeInTheDocument();
    expect(screen.getByText(/\$300\.00 · 75\s?%/)).toBeInTheDocument();
  });
});

describe('SalesChartCard', () => {
  it('trae la hora pico y una tabla con los días para lectores de pantalla', () => {
    render(<SalesChartCard overview={overview} />);
    expect(screen.getByText(/Hora pico: 2–3 p\.m\./)).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Cobrado por día' });
    expect(within(table).getAllByRole('row')).toHaveLength(8);
  });

  it('sin cobros pagados, explica en lugar de dibujar un gráfico vacío', () => {
    render(<SalesChartCard overview={empty} />);
    expect(screen.getByText('Todavía no hay cobros pagados en este periodo.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

describe('hourRange', () => {
  it('escribe la hora pico corta, en formato de 12 horas', () => {
    expect(hourRange(14)).toBe('2–3 p.m.');
    expect(hourRange(11)).toBe('11 a.m.–12 p.m.');
    expect(hourRange(23)).toBe('11 p.m.–12 a.m.');
  });
});

describe('initials', () => {
  it('toma hasta dos iniciales e ignora signos', () => {
    expect(initials('Tacos La Esquina')).toBe('TL');
    expect(initials('ana')).toBe('A');
    expect(initials('  Óscar  ·  Núñez ')).toBe('ÓN');
  });
});

describe('greeting', () => {
  it('saluda según la hora de la Ciudad de México (UTC−6)', () => {
    expect(greeting(new Date('2026-11-24T15:00:00Z'))).toBe('Buenos días');
    expect(greeting(new Date('2026-11-24T21:00:00Z'))).toBe('Buenas tardes');
    expect(greeting(new Date('2026-11-25T03:00:00Z'))).toBe('Buenas noches');
  });
});
