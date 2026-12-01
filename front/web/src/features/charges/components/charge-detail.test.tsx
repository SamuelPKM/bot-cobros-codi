import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PublicCharge } from '../interfaces/public-charge.interface';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../actions/charge-fallback.action', () => ({ showFallback: vi.fn(async () => ({})) }));
vi.mock('@/features/invoicing/actions/send-invoice-code.action', () => ({ sendInvoiceCode: vi.fn(async () => ({})) }));

const { ChargeDetail } = await import('./charge-detail');

const charge = (over: Partial<PublicCharge>): PublicCharge => ({
  id: 3,
  status: 'paid',
  amount: 115,
  subtotal: 100,
  tip: 15,
  concept: 'corte',
  payerPhone: '5512345678',
  seller: { id: 1, name: 'Ana' },
  paidVia: 'qr',
  paidAt: '2026-12-01T18:10:00Z',
  createdAt: '2026-12-01T18:05:00Z',
  attempts: [],
  invoicing: null,
  ...over,
});

describe('ChargeDetail', () => {
  it('el monto grande es el total y desglosa la propina', async () => {
    render(await ChargeDetail({ charge: charge({}) }));
    expect(screen.getByText('$115.00')).toBeInTheDocument();
    expect(screen.getByText('Cobro $100.00 · Propina $15.00')).toBeInTheDocument();
  });

  it('sin propina no hay desglose', async () => {
    render(await ChargeDetail({ charge: charge({ amount: 100, tip: 0 }) }));
    expect(screen.getByText('$100.00')).toBeInTheDocument();
    expect(screen.queryByText(/Propina/)).not.toBeInTheDocument();
  });
});

describe('ChargeDetail · facturación', () => {
  it('pagado con código: lo muestra con botón de copiar', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'pending', deliveries: [] } }) }));
    expect(screen.getByText('¿Tu cliente quiere factura?')).toBeInTheDocument();
    expect(screen.getByText('Dale este código para que la pida:')).toBeInTheDocument();
    expect(screen.getByText('FAC-7K2M')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument();
  });

  it('pagado con código: ofrece mandarlo por WhatsApp o correo', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'pending', deliveries: [] } }) }));
    expect(screen.getByRole('button', { name: 'Mandar por WhatsApp' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mandar por correo' })).toBeInTheDocument();
  });

  it('en la global: avisa y no ofrece código ni envío', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'in_global', deliveries: [] } }) }));
    expect(
      screen.getByText(
        'Esta venta ya va en la factura global del día (público en general). Si tu cliente necesita su propia factura, por ahora hay que hacerla aparte.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('¿Tu cliente quiere factura?')).toBeNull();
    expect(screen.queryByText('FAC-7K2M')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mandar por WhatsApp' })).toBeNull();
  });

  it('ya facturada: avisa y no ofrece envío', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'invoiced', deliveries: [] } }) }));
    expect(screen.getByText('Tu cliente ya tiene su factura.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mandar por WhatsApp' })).toBeNull();
    expect(screen.queryByText('FAC-7K2M')).toBeNull();
  });

  it('pendiente: no hay bloque', async () => {
    render(
      await ChargeDetail({
        charge: charge({ status: 'pending', paidAt: null, invoicing: { code: 'FAC-7K2M', status: 'pending', deliveries: [] } }),
      }),
    );
    expect(screen.queryByText('¿Tu cliente quiere factura?')).toBeNull();
  });

  it('pagado sin facturación: no hay bloque', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: null }) }));
    expect(screen.queryByText('¿Tu cliente quiere factura?')).toBeNull();
  });
});
