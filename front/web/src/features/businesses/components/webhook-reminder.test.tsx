import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PublicBusiness } from '../interfaces/public-business.interface';
import { WebhookReminder } from './webhook-reminder';

const business = (webhookConfigured: boolean): PublicBusiness => ({
  id: 1,
  name: 'Tacos Ana',
  peyApiKeyLast4: '1234',
  webhookConfigured,
  webhookUrl: 'https://api.ejemplo.test/webhooks/pey/abc',
  logoVersion: null,
  logosEnabled: false,
});

describe('WebhookReminder', () => {
  it('invita a activar los avisos de pago con un enlace a Ajustes', () => {
    const { container } = render(<WebhookReminder business={business(false)} />);
    expect(
      screen.getByText('Te falta un último paso: activa los avisos de pago'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Toma 2 minutos y se hace una sola vez/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Configurar ahora' })).toHaveAttribute(
      'href',
      '/panel/ajustes?seccion=avisos#avisos-de-pago',
    );
    expect(screen.getByText(/Mientras tanto puedes cobrar/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/webhook|https?:\/\//i);
  });

  it('no se muestra si los avisos ya están configurados', () => {
    const { container } = render(<WebhookReminder business={business(true)} />);
    expect(container).toBeEmptyDOMElement();
  });
});
