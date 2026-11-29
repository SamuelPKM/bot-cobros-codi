import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated } from 'react-native';
import { aCharge } from '../../../../test/fixtures';
import { ChargeHero } from './charge-hero';

describe('ChargeHero', () => {
  afterEach(() => jest.restoreAllMocks());

  it('pendiente: título, total y línea según el método', async () => {
    await render(<ChargeHero charge={aCharge()} celebrate={false} />);
    expect(screen.getByText('Esperando el pago')).toBeOnTheScreen();
    expect(screen.getByText('$150.00')).toBeOnTheScreen();
    expect(screen.getByText('Le llegó la solicitud a la app de su banco')).toBeOnTheScreen();
  });

  it('pagado: check, método y hora', async () => {
    await render(
      <ChargeHero
        charge={aCharge({ status: 'paid', paidVia: 'link', paidAt: '2026-12-01T18:07:00Z' })}
        celebrate={false}
      />,
    );
    expect(screen.getByText('Pagado')).toBeOnTheScreen();
    expect(screen.getByText('Liga · 12:07')).toBeOnTheScreen();
    expect(screen.getByTestId('hero-check')).toBeOnTheScreen();
  });

  it('vencido y cancelado en gris', async () => {
    const { rerender } = await render(<ChargeHero charge={aCharge({ status: 'expired' })} celebrate={false} />);
    expect(screen.getByText('Venció sin pagarse')).toBeOnTheScreen();
    await rerender(<ChargeHero charge={aCharge({ status: 'cancelled' })} celebrate={false} />);
    expect(screen.getByText('Cancelado')).toBeOnTheScreen();
  });

  it('el pulso se anima', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const loop = jest.spyOn(Animated, 'loop');
    await render(<ChargeHero charge={aCharge()} celebrate={false} />);
    await act(async () => {});
    expect(loop).toHaveBeenCalled();
  });

  it('con reducir movimiento no anima', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const loop = jest.spyOn(Animated, 'loop');
    await render(<ChargeHero charge={aCharge()} celebrate={false} />);
    await act(async () => {});
    expect(loop).not.toHaveBeenCalled();
  });
});
