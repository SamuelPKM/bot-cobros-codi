import { render, screen, userEvent } from '@testing-library/react-native';
import { Share } from 'react-native';
import { aCharge } from '../../../../test/fixtures';
import { ChargeDetail } from './charge-detail';
import { ChargeInvoiceCode } from './charge-invoice-code';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Success: 'success' },
}));

const paid = (over = {}) =>
  aCharge({ status: 'paid', invoicing: { code: 'AB12CD', status: 'open' }, ...over });

describe('ChargeInvoiceCode', () => {
  it('muestra el código y su etiqueta deletreada', async () => {
    await render(<ChargeInvoiceCode code="AB12CD" />);
    expect(screen.getByText('¿Tu cliente quiere factura?')).toBeOnTheScreen();
    expect(screen.getByText('Dale este código para que la pida:')).toBeOnTheScreen();
    expect(screen.getByText('AB12CD')).toBeOnTheScreen();
    expect(screen.getByLabelText('A B 1 2 C D')).toBeOnTheScreen();
  });

  it('comparte el código con el nombre del negocio si lo hay', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await render(<ChargeInvoiceCode code="AB12CD" businessName="Café Prueba" />);
    await userEvent.press(screen.getByText('Compartir código'));
    expect(share).toHaveBeenCalledWith({
      message: 'Para pedir tu factura de Café Prueba usa este código: AB12CD',
    });
  });

  it('sin negocio omite el nombre', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await render(<ChargeInvoiceCode code="AB12CD" />);
    await userEvent.press(screen.getByText('Compartir código'));
    expect(share).toHaveBeenCalledWith({ message: 'Para pedir tu factura usa este código: AB12CD' });
  });
});

describe('ChargeDetail con facturación', () => {
  it('pagado con invoicing: muestra el bloque', async () => {
    await render(<ChargeDetail charge={paid()} onFallback={jest.fn()} />);
    expect(screen.getByText('AB12CD')).toBeOnTheScreen();
  });

  it('pagado sin invoicing: no lo muestra', async () => {
    await render(<ChargeDetail charge={aCharge({ status: 'paid' })} onFallback={jest.fn()} />);
    expect(screen.queryByText('¿Tu cliente quiere factura?')).not.toBeOnTheScreen();
  });

  it.each(['pending', 'expired'] as const)('%s: no lo muestra', async (status) => {
    await render(<ChargeDetail charge={paid({ status })} onFallback={jest.fn()} />);
    expect(screen.queryByText('¿Tu cliente quiere factura?')).not.toBeOnTheScreen();
  });
});
