import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PublicBusiness } from '../interfaces/public-business.interface';
import { WebhookReminder } from './webhook-reminder';

const business = (webhookConfigured: boolean): PublicBusiness => ({
  id: 1,
  name: 'Tacos Ana',
  businessType: 'abarrotes',
  peyApiKeyLast4: '1234',
  webhookConfigured,
  webhookUrl: 'https://api.ejemplo.test/webhooks/pey/abc',
  logoVersion: null,
  logosEnabled: false,
  lastWebhookAt: null,
  lastWebhookRejection: null,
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
      '/panel/conectar',
    );
    expect(screen.getByText(/Mientras tanto puedes cobrar/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/webhook|https?:\/\//i);
  });

  it('no se muestra si los avisos ya están configurados', () => {
    const { container } = render(<WebhookReminder business={business(true)} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('si pey manda avisos pero la clave no coincide, avisa y lleva a revisar la conexión', () => {
    render(
      <WebhookReminder
        business={{
          ...business(true),
          lastWebhookRejection: { at: '2026-12-01T10:00:00Z', reason: 'signature' },
        }}
      />,
    );
    expect(screen.getByText(/la clave secreta no coincide/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Revisar la conexión' })).toHaveAttribute('href', '/panel/conectar');
  });
});
