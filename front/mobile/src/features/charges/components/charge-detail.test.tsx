import { act, render, screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { Share } from 'react-native';
import { aCharge } from '../../../../test/fixtures';
import { ApiError } from '@/shared/api/api-client';
import type { PublicAttempt } from '../interfaces/public-charge.interface';
import { ChargeDetail } from './charge-detail';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Success: 'success' },
}));

const attempt = (over: Partial<PublicAttempt>): PublicAttempt => ({
  id: 2,
  kind: 'push',
  status: 'pending',
  expiresAt: null,
  error: null,
  qrString: null,
  linkUrl: null,
  ...over,
});

describe('ChargeDetail', () => {
  it('con propina: el monto grande es el total y desglosa', async () => {
    await render(
      <ChargeDetail charge={aCharge({ amount: 115, subtotal: 100, tip: 15 })} onFallback={jest.fn()} />,
    );
    expect(screen.getByText('$115.00')).toBeOnTheScreen();
    expect(screen.getByText('Cobro $100.00 · Propina $15.00')).toBeOnTheScreen();
  });

  it('sin propina no desglosa', async () => {
    await render(<ChargeDetail charge={aCharge()} onFallback={jest.fn()} />);
    expect(screen.queryByText(/Propina/)).not.toBeOnTheScreen();
  });

  it('pendiente: monto, estado y plan B', async () => {
    await render(<ChargeDetail charge={aCharge()} onFallback={jest.fn()} />);
    expect(screen.getByText('$150.00')).toBeOnTheScreen();
    expect(screen.getByText('Esperando el pago')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Mostrar QR' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Liga de pago' })).toBeOnTheScreen();
  });

  it('pagado: lo dice y ya no ofrece plan B', async () => {
    await render(
      <ChargeDetail
        charge={aCharge({ status: 'paid', paidVia: 'push', paidAt: '2026-12-01T18:07:00Z' })}
        onFallback={jest.fn()}
      />,
    );
    expect(screen.getByText('Pagado')).toBeOnTheScreen();
    expect(screen.getByText('Push al celular · 12:07')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Mostrar QR' })).not.toBeOnTheScreen();
  });

  it('pide el plan B del mismo cobro', async () => {
    const onFallback = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    await render(<ChargeDetail charge={aCharge()} onFallback={onFallback} />);
    await user.press(screen.getByRole('button', { name: 'Mostrar QR' }));
    expect(onFallback).toHaveBeenCalledWith('qr');
  });

  it('si el plan B falla lo explica', async () => {
    const onFallback = jest.fn().mockRejectedValue(new ApiError(409, 'El cobro ya no está pendiente'));
    const user = userEvent.setup();
    await render(<ChargeDetail charge={aCharge()} onFallback={onFallback} />);
    await user.press(screen.getByRole('button', { name: 'Liga de pago' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('El cobro ya no está pendiente');
  });

  it('con QR vigente lo dibuja con su vencimiento', async () => {
    const charge = aCharge({
      attempts: [attempt({ kind: 'qr', qrString: 'codi-qr', expiresAt: '2026-12-01T18:20:00Z' })],
    });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.getByLabelText('Código QR CoDi del cobro')).toBeOnTheScreen();
    expect(screen.getByText('Vence a las 12:20')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Mostrar QR' })).not.toBeOnTheScreen();
  });

  it('con liga vigente la comparte', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    const user = userEvent.setup();
    const charge = aCharge({
      attempts: [attempt({ kind: 'link', linkUrl: 'https://pay.pey.mx/l/abc' })],
    });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);

    expect(screen.getByText('https://pay.pey.mx/l/abc')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Compartir liga' }));
    expect(share).toHaveBeenCalledWith({
      message: 'Paga $150.00 (corte) aquí: https://pay.pey.mx/l/abc',
    });
  });

  it('muestra por qué falló un intento', async () => {
    const charge = aCharge({
      attempts: [attempt({ status: 'failed', error: 'El celular no tiene CoDi activo' })],
    });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.getByText(/El celular no tiene CoDi activo/)).toBeOnTheScreen();
  });

  it('vibra al pasar de pendiente a pagado, una sola vez', async () => {
    jest.clearAllMocks();
    const { rerender } = await render(<ChargeDetail charge={aCharge()} onFallback={jest.fn()} />);
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    const paid = aCharge({ status: 'paid', paidVia: 'push', paidAt: '2026-12-01T18:07:00Z' });
    await rerender(<ChargeDetail charge={paid} onFallback={jest.fn()} />);
    await rerender(<ChargeDetail charge={{ ...paid }} onFallback={jest.fn()} />);
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  });

  it('si ya llegó pagado no vibra', async () => {
    jest.clearAllMocks();
    const paid = aCharge({ status: 'paid', paidVia: 'push', paidAt: '2026-12-01T18:07:00Z' });
    await render(<ChargeDetail charge={paid} onFallback={jest.fn()} />);
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('muestra la cuenta regresiva del QR y baja cada segundo', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T18:15:28Z'));
    const charge = aCharge({
      attempts: [attempt({ kind: 'qr', qrString: 'codi-qr', expiresAt: '2026-12-01T18:20:00Z' })],
    });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.getByText('Vence en 4:32')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByText('Vence en 4:30')).toBeOnTheScreen();
    jest.useRealTimers();
  });

  it('el QR se abre en grande y se cierra', async () => {
    const user = userEvent.setup();
    const charge = aCharge({
      attempts: [attempt({ kind: 'qr', qrString: 'codi-qr', expiresAt: '2026-12-01T18:20:00Z' })],
    });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.queryByText('Toca para cerrar')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Mostrar en grande' }));
    expect(screen.getByText('Toca para cerrar')).toBeOnTheScreen();
    expect(screen.getAllByLabelText('Código QR CoDi del cobro')).toHaveLength(2);
    await user.press(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByText('Toca para cerrar')).not.toBeOnTheScreen();
  });

  it('push pendiente: la cuenta regresiva sale en el hero y baja', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T18:00:00Z'));
    const charge = aCharge({ attempts: [attempt({ kind: 'push', expiresAt: '2026-12-01T18:05:12Z' })] });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.getByText('Vence en 5:12')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByText('Vence en 5:09')).toBeOnTheScreen();
    jest.useRealTimers();
  });

  it('con QR la cuenta regresiva sale una sola vez', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T18:15:28Z'));
    const charge = aCharge({
      attempts: [attempt({ kind: 'qr', qrString: 'codi-qr', expiresAt: '2026-12-01T18:20:00Z' })],
    });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.getAllByText('Vence en 4:32')).toHaveLength(1);
    jest.useRealTimers();
  });

  it('pagado no muestra cuenta regresiva', async () => {
    const charge = aCharge({
      status: 'paid',
      paidVia: 'push',
      paidAt: '2026-12-01T18:07:00Z',
      attempts: [attempt({ status: 'paid', expiresAt: '2099-12-01T18:05:12Z' })],
    });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.queryByText(/Vence en/)).not.toBeOnTheScreen();
  });
});
