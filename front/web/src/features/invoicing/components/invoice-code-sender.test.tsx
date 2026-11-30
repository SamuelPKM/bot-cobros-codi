import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SendInvoiceState } from '../actions/send-invoice-code.action';

const send = vi.fn<(s: SendInvoiceState, d: FormData) => Promise<SendInvoiceState>>();
vi.mock('../actions/send-invoice-code.action', () => ({
  sendInvoiceCode: (s: SendInvoiceState, d: FormData) => send(s, d),
}));

const { InvoiceCodeSender } = await import('./invoice-code-sender');

const delivery = (over = {}) => ({
  channel: 'whatsapp' as const,
  to: '55 •••• 5678',
  sent: true,
  automatic: false,
  at: '2026-12-01T18:05:00Z',
  ...over,
});

describe('InvoiceCodeSender', () => {
  beforeEach(() => send.mockReset());

  it('muestra los dos botones y abre cada formulario en línea', async () => {
    render(<InvoiceCodeSender chargeId={3} payerPhone={null} deliveries={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mandar por WhatsApp' }));
    expect(screen.getByLabelText('Celular del cliente')).toHaveValue('');
    expect(screen.getByLabelText('Celular del cliente')).toHaveAttribute('inputmode', 'tel');
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByLabelText('Celular del cliente')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Mandar por correo' }));
    expect(screen.getByLabelText('Correo del cliente')).toHaveAttribute('type', 'email');
  });

  it('prellena el celular del cobro por push', async () => {
    render(<InvoiceCodeSender chargeId={3} payerPhone="5512345678" deliveries={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mandar por WhatsApp' }));
    expect(screen.getByLabelText('Celular del cliente')).toHaveValue('55 1234 5678');
  });

  it('éxito: avisa y cierra el formulario', async () => {
    send.mockResolvedValue({ sent: true, notice: 'Listo, se lo mandamos a 55 •••• 5678.' });
    render(<InvoiceCodeSender chargeId={3} payerPhone="5512345678" deliveries={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mandar por WhatsApp' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText('Listo, se lo mandamos a 55 •••• 5678.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Celular del cliente')).toBeNull();
  });

  it('sin envío automático: enlace para abrir WhatsApp', async () => {
    send.mockResolvedValue({ fallbackUrl: 'https://wa.me/525512345678?text=x' });
    render(<InvoiceCodeSender chargeId={3} payerPhone="5512345678" deliveries={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mandar por WhatsApp' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText(/WhatsApp automático aún no está activo/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Abrir WhatsApp' });
    expect(link).toHaveAttribute('href', 'https://wa.me/525512345678?text=x');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('error: muestra el mensaje y deja el formulario abierto', async () => {
    send.mockResolvedValue({ formError: 'Ya mandaste este código varias veces. Espera un poco.' });
    render(<InvoiceCodeSender chargeId={3} payerPhone="5512345678" deliveries={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mandar por WhatsApp' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya mandaste este código');
    expect(screen.getByLabelText('Celular del cliente')).toBeInTheDocument();
  });

  it('historial: último envío exitoso y cuántos más', () => {
    render(
      <InvoiceCodeSender
        chargeId={3}
        payerPhone={null}
        deliveries={[
          delivery({ sent: false }),
          delivery(),
          delivery({ channel: 'email', to: 'cl•••@gmail.com' }),
        ]}
      />,
    );
    expect(
      screen.getByText('Enviado por WhatsApp a 55 •••• 5678 · 12:05 y 1 más'),
    ).toBeInTheDocument();
  });

  it('sin envíos exitosos no hay historial', () => {
    render(
      <InvoiceCodeSender chargeId={3} payerPhone={null} deliveries={[delivery({ sent: false })]} />,
    );
    expect(screen.queryByText(/Enviado/)).toBeNull();
  });
});
