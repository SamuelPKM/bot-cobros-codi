import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GlobalInvoice } from '../interfaces/global-invoice.interface';

const generateGlobal = vi.fn();
vi.mock('../actions/generate-global.action', () => ({ generateGlobal }));

const { GlobalInvoicesTable } = await import('./global-invoices-table');
const { GenerateGlobalForm } = await import('./generate-global-form');
const { GlobalsRangeForm } = await import('./globals-range-form');

const global = (over: Partial<GlobalInvoice>): GlobalInvoice => ({
  id: 1,
  date: '2026-12-04',
  part: 1,
  status: 'valid',
  uuid: 'AAAA-1111',
  total: 1250.5,
  salesCount: 8,
  error: null,
  issuedAt: '2026-12-05T09:00:00Z',
  creditNotes: [],
  netTotal: 1250.5,
  ...over,
});

describe('GlobalInvoicesTable', () => {
  beforeEach(() => generateGlobal.mockReset());

  it('sin facturas: estado vacío', () => {
    render(<GlobalInvoicesTable globals={[]} />);
    expect(screen.getByText('Todavía no hay facturas globales.')).toBeInTheDocument();
  });

  it('timbrada: fecha, ventas, total, estado y descargas PDF y XML', () => {
    render(<GlobalInvoicesTable globals={[global({})]} />);
    const row = screen.getAllByRole('row')[1];
    expect(within(row).getByText('04/12/2026')).toBeInTheDocument();
    expect(within(row).getByText('8')).toBeInTheDocument();
    expect(within(row).getByText('$1,250.50')).toBeInTheDocument();
    expect(within(row).getByText('Timbrada')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: /PDF/ })).toHaveAttribute('href', '/panel/facturas/1/pdf');
    expect(within(row).getByRole('link', { name: /XML/ })).toHaveAttribute('href', '/panel/facturas/1/xml');
  });

  it('en proceso (pending e issuing) y cancelada: sin descargas', () => {
    render(
      <GlobalInvoicesTable
        globals={[
          global({ id: 1, status: 'pending' }),
          global({ id: 2, status: 'issuing' }),
          global({ id: 3, status: 'cancelled' }),
        ]}
      />,
    );
    expect(screen.getAllByText('En proceso')).toHaveLength(2);
    expect(screen.getByText('Cancelada')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /PDF/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull();
  });

  it('fallida: muestra el motivo y permite reintentar ese día', async () => {
    generateGlobal.mockResolvedValue({});
    render(
      <GlobalInvoicesTable
        globals={[global({ status: 'failed', error: 'El SAT no respondió.', date: '2026-12-03' })]}
      />,
    );
    expect(screen.getByText('Falló')).toBeInTheDocument();
    expect(screen.getByText('El SAT no respondió.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /PDF/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    const form = generateGlobal.mock.calls[0][1] as FormData;
    expect(form.get('date')).toBe('2026-12-03');
  });

  it('sin notas de crédito: no muestra el bloque', () => {
    render(<GlobalInvoicesTable globals={[global({})]} />);
    expect(screen.queryByText(/Notas de crédito/)).toBeNull();
    expect(screen.queryByText(/Total neto/)).toBeNull();
  });

  it('con notas de crédito: conteo, total neto y enlaces por nota', () => {
    render(
      <GlobalInvoicesTable
        globals={[
          global({
            total: 1000,
            netTotal: 700,
            creditNotes: [
              { id: 21, uuid: 'N-1', total: 100, code: 'FAC-AAA1', issuedAt: '2026-12-06T10:00:00Z' },
              { id: 22, uuid: 'N-2', total: 200, code: 'FAC-BBB2', issuedAt: '2026-12-07T10:00:00Z' },
            ],
          }),
        ]}
      />,
    );
    const row = screen.getAllByRole('row')[1];
    expect(within(row).getByText('Notas de crédito: 2 (−$300.00)')).toBeInTheDocument();
    expect(within(row).getByText('Total neto $700.00')).toBeInTheDocument();
    expect(within(row).getByText('Ver notas de crédito')).toBeInTheDocument();
    expect(within(row).getByText('FAC-AAA1')).toBeInTheDocument();
    expect(within(row).getByText('FAC-BBB2')).toBeInTheDocument();
    const pdfs = within(row).getAllByRole('link', { name: /PDF/ }).map((a) => a.getAttribute('href'));
    expect(pdfs).toContain('/panel/facturas/documentos/21/pdf');
    expect(pdfs).toContain('/panel/facturas/documentos/22/pdf');
    const xmls = within(row).getAllByRole('link', { name: /XML/ }).map((a) => a.getAttribute('href'));
    expect(xmls).toContain('/panel/facturas/documentos/21/xml');
  });

  it('varias partes del mismo día: una fila por parte', () => {
    render(<GlobalInvoicesTable globals={[global({ id: 1 }), global({ id: 2, part: 2 })]} />);
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getByText('04/12/2026 (parte 2)')).toBeInTheDocument();
  });
});

describe('GenerateGlobalForm', () => {
  beforeEach(() => generateGlobal.mockReset());

  it('el día no puede ser después de ayer', () => {
    render(<GenerateGlobalForm maxDate="2026-12-04" />);
    expect(screen.getByLabelText('Día')).toHaveAttribute('max', '2026-12-04');
  });

  it('manda el día elegido', async () => {
    generateGlobal.mockResolvedValue({ notice: 'No hubo ventas sin factura ese día.' });
    render(<GenerateGlobalForm maxDate="2026-12-04" />);
    await userEvent.type(screen.getByLabelText('Día'), '2026-12-03');
    await userEvent.click(screen.getByRole('button', { name: 'Generar' }));
    expect((generateGlobal.mock.calls[0][1] as FormData).get('date')).toBe('2026-12-03');
    expect(await screen.findByText('No hubo ventas sin factura ese día.')).toBeInTheDocument();
  });

  it('muestra el error de la API', async () => {
    generateGlobal.mockResolvedValue({
      formError: 'Primero termina de configurar tu facturación.',
    });
    render(<GenerateGlobalForm maxDate="2026-12-04" />);
    await userEvent.type(screen.getByLabelText('Día'), '2026-12-03');
    await userEvent.click(screen.getByRole('button', { name: 'Generar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Primero termina de configurar tu facturación.',
    );
  });
});

describe('GlobalsRangeForm', () => {
  it('filtra por GET con desde y hasta, sin recargar la página', () => {
    render(<GlobalsRangeForm from="2026-11-06" to="2026-12-05" />);
    expect(screen.getByLabelText('Desde')).toHaveValue('2026-11-06');
    expect(screen.getByLabelText('Hasta')).toHaveValue('2026-12-05');
    const form = screen.getByRole('button', { name: 'Ver' }).closest('form');
    expect(form).toHaveAttribute('action', '/panel/facturas');
    expect(form?.method).toBe('get');
  });
});
