import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TIPS_ENABLED } from '@/shared/config/features';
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
  it.skipIf(TIPS_ENABLED)('con la propina apagada muestra el total sin desglose', async () => {
    render(await ChargeDetail({ charge: charge({}) }));
    expect(screen.getByText('$115.00')).toBeInTheDocument();
    expect(screen.queryByText(/Propina/)).not.toBeInTheDocument();
  });

  it.skipIf(!TIPS_ENABLED)('el monto grande es el total y desglosa la propina', async () => {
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
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'pending', deliveries: [], creditNote: null } }) }));
    expect(screen.getByText('¿Tu cliente quiere factura?')).toBeInTheDocument();
    expect(screen.getByText('Dale este código para que la pida:')).toBeInTheDocument();
    expect(screen.getByText('FAC-7K2M')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument();
  });

  it('pagado con código: ofrece mandarlo por WhatsApp o correo', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'pending', deliveries: [], creditNote: null } }) }));
    expect(screen.getByRole('button', { name: 'Mandar por WhatsApp' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mandar por correo' })).toBeInTheDocument();
  });

  it('en la global: nota y bloque completo para pedir factura', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'in_global', deliveries: [], creditNote: null } }) }));
    expect(
      screen.getByText(
        'Esta venta va en la factura global del día. Si tu cliente pide su factura en los próximos 3 meses, Cóbrale ajusta la global sola.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('¿Tu cliente quiere factura?')).toBeInTheDocument();
    expect(screen.getByText('FAC-7K2M')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mandar por WhatsApp' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mandar por correo' })).toBeInTheDocument();
  });

  it('ya facturada: avisa y no ofrece envío', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'invoiced', deliveries: [], creditNote: null } }) }));
    expect(screen.getByText('Tu cliente ya tiene su factura.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mandar por WhatsApp' })).toBeNull();
    expect(screen.queryByText('FAC-7K2M')).toBeNull();
  });

  it('ya facturada con nota de crédito: avisa del ajuste a la global', async () => {
    render(
      await ChargeDetail({
        charge: charge({ invoicing: { code: 'FAC-7K2M', status: 'invoiced', deliveries: [], creditNote: { uuid: 'N-1' } } }),
      }),
    );
    expect(
      screen.getByText(
        'Tu cliente ya tiene su factura. (se descontó de la factura global con una nota de crédito)',
      ),
    ).toBeInTheDocument();
  });

  it('pendiente: no hay bloque', async () => {
    render(
      await ChargeDetail({
        charge: charge({ status: 'pending', paidAt: null, invoicing: { code: 'FAC-7K2M', status: 'pending', deliveries: [], creditNote: null } }),
      }),
    );
    expect(screen.queryByText('¿Tu cliente quiere factura?')).toBeNull();
  });

  it('pagado sin facturación: no hay bloque', async () => {
    render(await ChargeDetail({ charge: charge({ invoicing: null }) }));
    expect(screen.queryByText('¿Tu cliente quiere factura?')).toBeNull();
  });
});
