import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TIPS_ENABLED } from '@/shared/config/features';
import type { PublicCharge } from '../interfaces/public-charge.interface';
import { ChargesTable } from './charges-table';

const charge = (over: Partial<PublicCharge>): PublicCharge => ({
  id: 1,
  status: 'pending',
  amount: 150,
  subtotal: 150,
  tip: 0,
  concept: 'corte',
  payerPhone: '5512345678',
  seller: { id: 1, name: 'Ana' },
  paidVia: null,
  paidAt: null,
  createdAt: '2026-12-01T18:05:00Z',
  attempts: [],
  invoicing: null,
  ...over,
});

describe('ChargesTable', () => {
  it.skipIf(TIPS_ENABLED)('con la propina apagada no hay columna Propina, solo Total', () => {
    render(<ChargesTable charges={[charge({ id: 1, amount: 115, subtotal: 100, tip: 15 })]} showSeller={false} />);
    expect(screen.getByRole('columnheader', { name: 'Total' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Propina' })).not.toBeInTheDocument();
    expect(screen.getByText('$115.00')).toBeInTheDocument();
  });

  it('una fila por cobro con estado, monto, cliente y quién cobró', () => {
    render(
      <ChargesTable
        charges={[
          charge({ id: 1 }),
          charge({ id: 2, status: 'paid', amount: 80, payerPhone: null, concept: null, paidVia: 'qr' }),
        ]}
        showSeller
      />,
    );
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Pendiente')).toBeInTheDocument();
    expect(within(rows[0]).getByText('$150.00')).toBeInTheDocument();
    expect(within(rows[0]).getByText('55 1234 5678')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Ana')).toBeInTheDocument();
    expect(within(rows[0]).getByRole('link', { name: /Ver cobro 1/ })).toHaveAttribute('href', '/panel/cobros/1');
    expect(within(rows[1]).getByText('Pagado')).toBeInTheDocument();
  });

  it.skipIf(!TIPS_ENABLED)('columnas Total y Propina; la propina vacía se muestra como guion', () => {
    render(
      <ChargesTable
        charges={[charge({ id: 1, amount: 115, subtotal: 100, tip: 15 }), charge({ id: 2 })]}
        showSeller={false}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Total' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Propina' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Monto' })).not.toBeInTheDocument();
    const rows = screen.getAllByRole('row').slice(1);
    expect(within(rows[0]).getByText('$115.00')).toBeInTheDocument();
    expect(within(rows[0]).getByText('$15.00')).toBeInTheDocument();
    expect(within(rows[1]).getAllByText('—').length).toBeGreaterThanOrEqual(1);
  });

  it('el vendedor no ve la columna de quién cobró', () => {
    render(<ChargesTable charges={[charge({})]} showSeller={false} />);
    expect(screen.queryByRole('columnheader', { name: 'Cobró' })).not.toBeInTheDocument();
  });

  it('columna Factura: Cliente, Global, En proceso o guion', () => {
    const inv = (status: string, creditNote: { uuid: string } | null = null) => ({
      code: 'FAC-1',
      status,
      deliveries: [],
      creditNote,
    });
    render(
      <ChargesTable
        charges={[
          charge({ id: 1, status: 'paid', invoicing: inv('invoiced') }),
          charge({ id: 2, status: 'paid', invoicing: inv('in_global') }),
          charge({ id: 3, status: 'paid', invoicing: inv('invoicing') }),
          charge({ id: 4, status: 'paid', invoicing: inv('available') }),
          charge({ id: 5 }),
          charge({ id: 6, status: 'paid', invoicing: inv('invoiced', { uuid: 'N-1' }) }),
        ]}
        showSeller={false}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Factura' })).toBeInTheDocument();
    const rows = screen.getAllByRole('row').slice(1);
    const cell = (i: number) => rows[i].querySelector('[data-col="factura"]')?.textContent;
    expect(cell(0)).toBe('Cliente');
    expect(cell(1)).toBe('Global');
    expect(cell(2)).toBe('En proceso');
    expect(cell(3)).toBe('—');
    expect(cell(4)).toBe('—');
    expect(cell(5)).toBe('Cliente (ajuste a global)');
  });

  it('sin cobros invita a hacer el primero', () => {
    render(<ChargesTable charges={[]} showSeller />);
    expect(screen.getByText(/Aún no hay cobros/)).toBeInTheDocument();
  });
});
