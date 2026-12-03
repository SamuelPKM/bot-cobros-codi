import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PublicBusiness } from '../interfaces/public-business.interface';

vi.mock('../actions/update-business.action', () => ({
  updateBusiness: vi.fn(async () => ({})),
}));
vi.mock('../actions/business-logo.action', () => ({
  uploadLogo: vi.fn(async () => ({})),
  removeLogo: vi.fn(async () => ({})),
}));

const { BusinessSettings } = await import('./business-settings');

const business = (webhookConfigured: boolean): PublicBusiness => ({
  id: 1,
  name: 'Tacos Ana',
  businessType: 'abarrotes',
  peyApiKeyLast4: '4321',
  webhookConfigured,
  webhookUrl: 'https://api.ejemplo.test/webhooks/pey/abc',
  logoVersion: null,
  logosEnabled: false,
  lastWebhookAt: null,
  lastWebhookRejection: null,
});

describe('BusinessSettings · Avisos de pago', () => {
  it('pendiente: muestra "Pendiente" y los 6 pasos en orden', () => {
    render(<BusinessSettings business={business(false)} />);
    const section = document.getElementById('avisos-de-pago') as HTMLElement;
    expect(section).not.toBeNull();
    const view = within(section);
    expect(view.getByRole('heading', { name: 'Avisos de pago' })).toBeInTheDocument();
    expect(view.getByText('Pendiente')).toBeInTheDocument();

    const steps = view.getAllByRole('listitem');
    expect(steps).toHaveLength(6);
    const titles = [
      'Copia tu dirección de avisos',
      'Entra a pey',
      'Ve a Desarrollador',
      'Crea el aviso',
      'Copia la clave secreta',
      'Pégala aquí',
    ];
    titles.forEach((title, i) => expect(steps[i]).toHaveTextContent(title));

    expect(view.getByText('https://api.ejemplo.test/webhooks/pey/abc')).toBeInTheDocument();
    expect(view.getByRole('button', { name: 'Copiar dirección' })).toBeInTheDocument();
    expect(view.getByRole('link', { name: 'portal.pey.mx' })).toHaveAttribute(
      'href',
      'https://portal.pey.mx',
    );
    expect(steps[2]).toHaveTextContent('termina en …4321');
    expect(steps[3]).toHaveTextContent('Crear Webhook');
    expect(view.getByLabelText('Clave secreta de pey')).toHaveAttribute('placeholder', 'whsec_…');
    expect(view.getByRole('button', { name: 'Guardar' })).toBeInTheDocument();
    expect(view.getByText(/crea una API key nueva para Cóbrale/)).toBeInTheDocument();
  });

  it('listo: muestra "✅ Listo" y el formulario dentro de "Cambiar la clave secreta"', () => {
    render(<BusinessSettings business={business(true)} />);
    const section = document.getElementById('avisos-de-pago') as HTMLElement;
    const view = within(section);
    expect(view.getByText('✅ Listo')).toBeInTheDocument();
    expect(view.queryByRole('listitem')).toBeNull();
    const summary = view.getByText('Cambiar la clave secreta');
    const details = summary.closest('details') as HTMLElement;
    expect(details).not.toBeNull();
    expect(within(details).getByLabelText('Clave secreta de pey')).toBeInTheDocument();
  });

  it('el hint de la API key usa el lenguaje nuevo', () => {
    render(<BusinessSettings business={business(false)} />);
    expect(
      screen.getByText('Solo si la cambiaste en pey. La revisamos con pey antes de guardarla.'),
    ).toBeInTheDocument();
  });
});
