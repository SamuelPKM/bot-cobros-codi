import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SimulatedPush } from './simulated-push';

const push = { businessName: 'Tacos Ana', amount: 0.01, concept: 'prueba', phoneMasked: '55 •••• 5678' };

describe('SimulatedPush', () => {
  it('muestra la solicitud como en el banco, marcada como simulación', () => {
    render(<SimulatedPush push={push} />);
    expect(screen.getByText('Simulación')).toBeInTheDocument();
    expect(screen.getByText(/55 •••• 5678/)).toBeInTheDocument();
    expect(screen.getByText('Tacos Ana te cobra')).toBeInTheDocument();
    expect(screen.getByText('$0.01')).toBeInTheDocument();
    expect(screen.getByText(/no se mandó nada a este celular/)).toBeInTheDocument();
  });

  it('aceptar marca el pago como simulado, sin llamar a nada', async () => {
    render(<SimulatedPush push={push} />);
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(screen.getByRole('status')).toHaveTextContent('✅ Pagado (simulado): $0.01');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('rechazar lo dice y quita los botones', async () => {
    render(<SimulatedPush push={push} />);
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Rechazado (simulado)');
  });
});
