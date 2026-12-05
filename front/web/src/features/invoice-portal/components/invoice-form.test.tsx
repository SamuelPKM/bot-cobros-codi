import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { InvoicingCatalogs } from '../interfaces/invoice-portal.interface';

vi.mock('../actions/issue-invoice.action', () => ({ issueInvoice: vi.fn(async () => ({})) }));

const { InvoiceForm } = await import('./invoice-form');

const catalogs: InvoicingCatalogs = {
  taxSystems: [
    { code: '601', name: 'General de Ley Personas Morales', persona: 'moral' },
    { code: '612', name: 'Personas Físicas con Actividades Empresariales', persona: 'fisica' },
  ],
  uses: [
    { code: 'G03', name: 'Gastos en general', taxSystems: ['601', '612'] },
    { code: 'D01', name: 'Honorarios médicos', taxSystems: ['612'] },
  ],
};

describe('InvoiceForm', () => {
  it('las listas se habilitan y filtran según el RFC y el régimen', async () => {
    const user = userEvent.setup();
    render(<InvoiceForm code="ABCD2345" catalogs={catalogs} />);

    const regimen = screen.getByRole('combobox', { name: /Régimen fiscal/ });
    const uso = screen.getByRole('combobox', { name: /Uso de la factura/ });
    expect(regimen).toBeDisabled();
    expect(uso).toBeDisabled();

    await user.type(screen.getByRole('textbox', { name: /RFC/ }), 'pela800101ab1');
    expect(screen.getByRole('textbox', { name: /RFC/ })).toHaveValue('PELA800101AB1');
    expect(screen.getByText('Persona física (13 caracteres).')).toBeInTheDocument();
    expect(regimen).toBeEnabled();
    expect(screen.queryByRole('option', { name: /601/ })).toBeNull();

    await user.selectOptions(regimen, '612');
    expect(uso).toBeEnabled();
    expect(screen.getByRole('option', { name: /D01/ })).toBeInTheDocument();
  });
});
