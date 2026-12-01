import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Linking, Share } from 'react-native';
import { ApiError } from '@/shared/api/api-client';
import { aCharge } from '../../../../test/fixtures';
import { ChargeDetail } from './charge-detail';
import { ChargeInvoiceCode } from './charge-invoice-code';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Success: 'success' },
}));

const paid = (over = {}) =>
  aCharge({ status: 'paid', invoicing: { code: 'AB12CD', status: 'available', deliveries: [], creditNote: null }, ...over });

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

describe('ChargeInvoiceCode: estados', () => {
  const send = jest.fn();
  it.each(['available', 'invoicing'] as const)('%s: muestra código y botones', async (status) => {
    await render(<ChargeInvoiceCode code="AB12CD" status={status} onSend={send} />);
    expect(screen.getByText('AB12CD')).toBeOnTheScreen();
    expect(screen.getByText('Compartir código')).toBeOnTheScreen();
    expect(screen.getByText('Mandar por WhatsApp')).toBeOnTheScreen();
  });

  it('invoiced: solo el texto, sin código ni botones', async () => {
    await render(<ChargeInvoiceCode code="AB12CD" status="invoiced" onSend={send} />);
    expect(screen.getByText('✓ Tu cliente ya tiene su factura.')).toBeOnTheScreen();
    expect(screen.queryByText('AB12CD')).not.toBeOnTheScreen();
    expect(screen.queryByText('Compartir código')).not.toBeOnTheScreen();
    expect(screen.queryByText('Mandar por WhatsApp')).not.toBeOnTheScreen();
  });

  it('in_global: muestra la nota, el código y los botones', async () => {
    await render(<ChargeInvoiceCode code="AB12CD" status="in_global" onSend={send} />);
    expect(
      screen.getByText(
        'Esta venta va en la factura global del día. Si tu cliente pide su factura en los próximos 3 meses, Cóbrale ajusta la global sola.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('AB12CD')).toBeOnTheScreen();
    expect(screen.getByText('Compartir código')).toBeOnTheScreen();
    expect(screen.getByText('Mandar por WhatsApp')).toBeOnTheScreen();
    expect(screen.getByText('Mandar por correo')).toBeOnTheScreen();
  });

  it('invoiced con nota de crédito: lo aclara', async () => {
    await render(<ChargeInvoiceCode code="AB12CD" status="invoiced" creditNote={{ uuid: 'x' }} />);
    expect(screen.getByText('✓ Tu cliente ya tiene su factura.')).toBeOnTheScreen();
    expect(screen.getByText('(se descontó de la factura global con una nota de crédito)')).toBeOnTheScreen();
  });

  it('invoiced sin nota de crédito: no la menciona', async () => {
    await render(<ChargeInvoiceCode code="AB12CD" status="invoiced" creditNote={null} />);
    expect(screen.queryByText(/nota de crédito/)).not.toBeOnTheScreen();
  });

  it('ChargeDetail pasa el estado', async () => {
    const charge = aCharge({ status: 'paid', invoicing: { code: 'AB12CD', status: 'invoiced', deliveries: [], creditNote: null } });
    await render(<ChargeDetail charge={charge} onFallback={jest.fn()} />);
    expect(screen.getByText('✓ Tu cliente ya tiene su factura.')).toBeOnTheScreen();
    expect(screen.queryByText('AB12CD')).not.toBeOnTheScreen();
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

describe('ChargeInvoiceCode: mandar al cliente', () => {
  const ok = { channel: 'whatsapp' as const, to: '55 •••• 5678', sent: true };
  const setup = async (onSend: jest.Mock, extra = {}) => {
    await render(<ChargeInvoiceCode code="AB12CD" onSend={onSend} {...extra} />);
  };

  beforeEach(() => jest.restoreAllMocks());

  it('muestra los dos botones y ningún campo hasta elegir', async () => {
    await setup(jest.fn());
    expect(screen.getByText('Mandar por WhatsApp')).toBeOnTheScreen();
    expect(screen.getByText('Mandar por correo')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Celular del cliente')).not.toBeOnTheScreen();
  });

  it('sin onSend no hay botones de envío', async () => {
    await render(<ChargeInvoiceCode code="AB12CD" />);
    expect(screen.queryByText('Mandar por WhatsApp')).not.toBeOnTheScreen();
  });

  it('prellena el celular del cobro push, formateado', async () => {
    await setup(jest.fn(), { payerPhone: '5512345678' });
    await userEvent.press(screen.getByText('Mandar por WhatsApp'));
    expect(screen.getByLabelText('Celular del cliente').props.value).toBe('55 1234 5678');
    expect(screen.getByLabelText('Celular del cliente').props.keyboardType).toBe('phone-pad');
  });

  it('correo: teclado de correo y sin mayúsculas', async () => {
    await setup(jest.fn());
    await userEvent.press(screen.getByText('Mandar por correo'));
    const input = screen.getByLabelText('Correo del cliente');
    expect(input.props.keyboardType).toBe('email-address');
    expect(input.props.autoCapitalize).toBe('none');
  });

  it('éxito: manda 10 dígitos, avisa y cierra', async () => {
    const onSend = jest.fn().mockResolvedValue(ok);
    await setup(onSend, { payerPhone: '5512345678' });
    await userEvent.press(screen.getByText('Mandar por WhatsApp'));
    await userEvent.press(screen.getByText('Enviar'));
    expect(onSend).toHaveBeenCalledWith('whatsapp', '5512345678');
    expect(await screen.findByText('Listo, se lo mandamos a 55 •••• 5678.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Celular del cliente')).not.toBeOnTheScreen();
  });

  it('sin entregar con liga: abre WhatsApp', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onSend = jest.fn().mockResolvedValue({ ...ok, sent: false, fallbackUrl: 'https://wa.me/525512345678?text=x' });
    await setup(onSend, { payerPhone: '5512345678' });
    await userEvent.press(screen.getByText('Mandar por WhatsApp'));
    await userEvent.press(screen.getByText('Enviar'));
    expect(await screen.findByText('Abrimos WhatsApp para que lo mandes tú.')).toBeOnTheScreen();
    expect(open).toHaveBeenCalledWith('https://wa.me/525512345678?text=x');
  });

  it('si WhatsApp no abre, lo dice', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('x'));
    const onSend = jest.fn().mockResolvedValue({ ...ok, sent: false, fallbackUrl: 'https://wa.me/1' });
    await setup(onSend, { payerPhone: '5512345678' });
    await userEvent.press(screen.getByText('Mandar por WhatsApp'));
    await userEvent.press(screen.getByText('Enviar'));
    expect(await screen.findByText('No pudimos abrir WhatsApp.')).toBeOnTheScreen();
  });

  it('valida antes de llamar a la API', async () => {
    const onSend = jest.fn();
    await setup(onSend);
    await userEvent.press(screen.getByText('Mandar por correo'));
    await userEvent.type(screen.getByLabelText('Correo del cliente'), 'ana@');
    await userEvent.press(screen.getByText('Enviar'));
    expect(screen.getByText('Escribe un correo válido.')).toBeOnTheScreen();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('error de la API: muestra su mensaje y deja reintentar', async () => {
    const onSend = jest
      .fn()
      .mockRejectedValue(new ApiError(429, 'Ya mandaste este código varias veces. Espera un poco.'));
    await setup(onSend, { payerPhone: '5512345678' });
    await userEvent.press(screen.getByText('Mandar por WhatsApp'));
    await userEvent.press(screen.getByText('Enviar'));
    expect(await screen.findByText('Ya mandaste este código varias veces. Espera un poco.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Celular del cliente')).toBeOnTheScreen();
  });

  it('doble toque: el botón se bloquea y solo hay un envío', async () => {
    let finish: (v: unknown) => void = () => undefined;
    const onSend = jest.fn().mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await setup(onSend, { payerPhone: '5512345678' });
    await userEvent.press(screen.getByText('Mandar por WhatsApp'));
    await userEvent.press(screen.getByText('Enviar'));
    expect(screen.queryByText('Enviar')).not.toBeOnTheScreen();
    expect(onSend).toHaveBeenCalledTimes(1);
    await act(async () => finish(ok));
  });

  it('Cancelar cierra el campo', async () => {
    await setup(jest.fn());
    await userEvent.press(screen.getByText('Mandar por correo'));
    await userEvent.press(screen.getByText('Cancelar'));
    expect(screen.queryByLabelText('Correo del cliente')).not.toBeOnTheScreen();
  });

  it('historial: línea del último envío', async () => {
    await setup(jest.fn(), {
      deliveries: [{ channel: 'whatsapp', to: '55 •••• 5678', sent: true, automatic: false, at: '2026-12-01T18:05:00.000Z' }],
    });
    expect(screen.getByText('Enviado por WhatsApp a 55 •••• 5678 · 12:05')).toBeOnTheScreen();
  });
});
