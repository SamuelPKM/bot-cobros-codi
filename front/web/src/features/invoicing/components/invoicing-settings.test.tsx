import { render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { InvoicingSettings as Settings } from '../interfaces/invoicing-settings.interface';

vi.mock('../actions/invoicing.actions', () => ({
  saveLegal: vi.fn(async () => ({})),
  uploadCertificate: vi.fn(async () => ({})),
  saveProduct: vi.fn(async () => ({})),
}));

const { InvoicingSettings } = await import('./invoicing-settings');

const LEGAL = { legalName: 'Tacos El Güero', taxId: 'XAXX010101000', taxSystem: '612', zip: '06600' };

const settings = (over: Partial<Settings> = {}): Settings => ({
  available: true,
  mode: 'test',
  legal: null,
  certificate: { uploaded: false, expiresAt: null },
  manifesto: { signed: null, url: 'https://sat.example/carta' },
  product: { productKey: '90101501', productDescription: 'Consumo de alimentos', taxRate: 0.16 },
  ready: false,
  pendingSteps: ['Datos fiscales', 'Certificado (CSD)'],
  ...over,
});

function section(s: Settings) {
  render(<InvoicingSettings invoicing={s} />);
  const el = document.getElementById('facturacion') as HTMLElement;
  expect(el).not.toBeNull();
  return within(el);
}

describe('InvoicingSettings', () => {
  it('no disponible: solo el aviso', () => {
    const view = section(settings({ available: false }));
    expect(view.getByRole('heading', { name: 'Facturación' })).toBeInTheDocument();
    expect(view.getByText('La facturación todavía no está disponible.')).toBeInTheDocument();
    expect(view.queryByRole('listitem')).toBeNull();
    expect(view.queryByLabelText('RFC')).toBeNull();
  });

  it('sin datos fiscales: pendiente, 4 pasos y certificado deshabilitado', () => {
    const view = section(settings());
    expect(view.getByText('Pendiente')).toBeInTheDocument();
    expect(view.getByText(/Te falta: Datos fiscales, Certificado \(CSD\)/)).toBeInTheDocument();
    expect(view.getByText(/Modo de pruebas: las facturas no tienen validez ante el SAT/)).toBeInTheDocument();
    const steps = view.getAllByRole('listitem');
    expect(steps).toHaveLength(4);
    ['Tus datos fiscales', 'Tu certificado de sello digital (CSD)', 'Firma la carta manifiesto', 'Qué se factura'].forEach(
      (t, i) => expect(steps[i]).toHaveTextContent(t),
    );
    expect(view.getByLabelText('Nombre o razón social')).toHaveValue('');
    expect(view.getByLabelText(/Régimen fiscal/)).toHaveValue('');
    expect(view.getByRole('option', { name: '612 · Personas Físicas con Actividades Empresariales y Profesionales' })).toBeInTheDocument();
    expect(view.getByText('Primero guarda tus datos fiscales.')).toBeInTheDocument();
    expect(view.getByLabelText('Archivo .cer')).toBeDisabled();
    expect(view.getByLabelText('Archivo .key')).toBeDisabled();
    expect(view.getByLabelText('Contraseña de la llave privada')).toBeDisabled();
    expect(view.getByRole('button', { name: 'Subir certificado' })).toBeDisabled();
    expect(view.getByText('Se revisa después de subir tu certificado')).toBeInTheDocument();
  });

  it('el texto no pide cuenta de Facturapi', () => {
    section(settings());
    expect(document.getElementById('facturacion')?.textContent).not.toMatch(/facturapi/i);
  });

  it('datos guardados y certificado pendiente: formulario relleno y subida habilitada', () => {
    const view = section(settings({ legal: LEGAL, pendingSteps: ['Certificado (CSD)'] }));
    expect(view.getByLabelText('Nombre o razón social')).toHaveValue('Tacos El Güero');
    expect(view.getByLabelText('RFC')).toHaveValue('XAXX010101000');
    expect(view.getByLabelText(/Régimen fiscal/)).toHaveValue('612');
    expect(view.getByLabelText('Código postal fiscal')).toHaveValue('06600');
    expect(view.queryByText('Primero guarda tus datos fiscales.')).toBeNull();
    const cer = view.getByLabelText('Archivo .cer');
    expect(cer).toBeEnabled();
    expect(cer).toHaveAttribute('accept', '.cer');
    expect(view.getByLabelText('Archivo .key')).toHaveAttribute('accept', '.key');
    expect(view.getByLabelText('Contraseña de la llave privada')).toHaveAttribute('type', 'password');
    expect(view.getByRole('button', { name: 'Subir certificado' })).toBeEnabled();
    expect(view.getByText(/no guarda tus archivos ni tu contraseña/)).toBeInTheDocument();
    expect(view.queryByText('✓ Certificado cargado')).toBeNull();
  });

  it('todo listo en pruebas: indicador, certificado cargado con vigencia y carta opcional', () => {
    const view = section(
      settings({
        legal: LEGAL,
        ready: true,
        pendingSteps: [],
        certificate: { uploaded: true, expiresAt: '2030-05-20T00:00:00.000Z' },
        manifesto: { signed: false, url: 'https://sat.example/carta' },
      }),
    );
    expect(view.getByText('✅ Lista (modo de pruebas)')).toBeInTheDocument();
    expect(view.queryByText(/Te falta/)).toBeNull();
    expect(view.getByText('✓ Certificado cargado')).toBeInTheDocument();
    expect(view.getByText(/Vigente hasta/)).toBeInTheDocument();
    const details = view.getByText('Cambiar certificado').closest('details') as HTMLElement;
    expect(within(details).getByLabelText('Archivo .cer')).toBeInTheDocument();
    expect(view.getByText(/En modo de pruebas este paso es opcional/)).toBeInTheDocument();
  });

  it('en vivo con carta pendiente: enlace a la carta y sin aviso de pruebas', () => {
    const view = section(
      settings({
        mode: 'live',
        legal: LEGAL,
        certificate: { uploaded: true, expiresAt: null },
        manifesto: { signed: false, url: 'https://sat.example/carta' },
        pendingSteps: ['Carta manifiesto'],
      }),
    );
    expect(view.getAllByText('Pendiente')).toHaveLength(2);
    expect(view.queryByText(/Modo de pruebas/)).toBeNull();
    expect(view.queryByText(/es opcional/)).toBeNull();
    const link = view.getByRole('link', { name: 'Firmar carta manifiesto' });
    expect(link).toHaveAttribute('href', 'https://sat.example/carta');
    expect(link).toHaveAttribute('target', '_blank');
    expect(view.getByText('Firma la carta manifiesto').closest('li')).toHaveTextContent('Pendiente');
  });

  it('en vivo todo listo y carta firmada', () => {
    const view = section(
      settings({
        mode: 'live',
        legal: LEGAL,
        ready: true,
        pendingSteps: [],
        certificate: { uploaded: true, expiresAt: null },
        manifesto: { signed: true, url: 'https://sat.example/carta' },
      }),
    );
    expect(view.getByText('✅ Lista')).toBeInTheDocument();
    expect(view.getByText('Firma la carta manifiesto').closest('li')).toHaveTextContent('✓ Firmada');
  });

  it('siempre muestra "Qué se factura" con los valores actuales', () => {
    const view = section(
      settings({ product: { productKey: '90101501', productDescription: 'Consumo', taxRate: 0 } }),
    );
    expect(view.getByLabelText('Descripción en la factura')).toHaveValue('Consumo');
    expect(view.getByLabelText('Clave de producto del SAT')).toHaveValue('90101501');
    expect(view.getByLabelText('16%')).not.toBeChecked();
    expect(view.getByLabelText('0%')).toBeChecked();
  });
});
