import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TIPS_ENABLED } from '@/shared/config/features';
import type { DailySummary } from '../interfaces/daily-summary.interface';
import { TeamToday } from './today-summary';

const summary: DailySummary = {
  date: '2026-12-01',
  paid: { count: 3, amount: 450, tips: 0 },
  pending: { count: 1, amount: 80 },
  expired: { count: 2 },
  byPerson: [
    { userId: 1, name: 'Ana', role: 'admin', paidCount: 2, paidAmount: 300, paidTips: 45, pendingCount: 0 },
    { userId: 2, name: 'Leo', role: 'seller', paidCount: 1, paidAmount: 150, paidTips: 0, pendingCount: 1 },
  ],
};

describe('TeamToday', () => {
  it.skipIf(TIPS_ENABLED)('con la propina apagada: lo cobrado, pagados y pendientes, sin propina', () => {
    render(<TeamToday summary={summary} />);
    const rows = within(screen.getByRole('region', { name: 'Tu equipo hoy' })).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('$300.00')).toBeInTheDocument();
    expect(within(rows[0]).getByText(/2 pagados · 0 pendientes/)).toBeInTheDocument();
    expect(screen.queryByText(/propina/)).not.toBeInTheDocument();
  });

  it.skipIf(!TIPS_ENABLED)('una fila por persona, con lo cobrado, pagados, pendientes y propina', () => {
    render(<TeamToday summary={summary} />);
    const rows = within(screen.getByRole('region', { name: 'Tu equipo hoy' })).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Ana')).toBeInTheDocument();
    expect(within(rows[0]).getByText('$300.00')).toBeInTheDocument();
    expect(within(rows[0]).getByText(/2 pagados · 0 pendientes · \$45\.00 de propina/)).toBeInTheDocument();
    expect(within(rows[1]).getByText(/1 pagado · 1 pendiente/)).toBeInTheDocument();
  });

  it('marca a quien más cobró, solo si cobró algo', () => {
    render(<TeamToday summary={summary} />);
    expect(screen.getAllByText('Más cobró')).toHaveLength(1);
  });

  it('el vendedor no tiene desglose: no se muestra la tarjeta', () => {
    const { container } = render(<TeamToday summary={{ ...summary, byPerson: null }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
