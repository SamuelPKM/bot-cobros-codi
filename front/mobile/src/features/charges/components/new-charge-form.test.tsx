import { render, screen, userEvent } from '@testing-library/react-native';
import { ApiError } from '@/shared/api/api-client';
import { NewChargeForm } from './new-charge-form';

const COBRAR = { name: /^Cobrar/ };
const SI_MANDAR = { name: 'Sí, mandar cobro' };

describe('NewChargeForm', () => {
  it('abre con el monto enfocado y en grande', async () => {
    await render(<NewChargeForm onSubmit={jest.fn()} />);

    const amount = screen.getByLabelText('Monto');
    expect(amount).toHaveProp('autoFocus', true);
    expect(amount).toHaveProp('placeholder', '0.00');
    expect(amount).toHaveProp('keyboardType', 'decimal-pad');
  });

  it('métodos como tarjetas con su explicación', async () => {
    await render(<NewChargeForm onSubmit={jest.fn()} />);

    expect(screen.getByRole('radio', { name: 'Push al celular' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'QR' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Liga de pago' })).not.toBeChecked();
    expect(screen.getByText('Le llega la solicitud a la app de su banco')).toBeOnTheScreen();
    expect(screen.getByText('Lo escanea con la app de su banco')).toBeOnTheScreen();
    expect(screen.getByText('Compártela por WhatsApp o mensaje')).toBeOnTheScreen();
  });

  it('el botón dice cuánto y cómo se cobra', async () => {
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Cobrar' })).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Monto'), '100');
    expect(screen.getByRole('button', { name: 'Cobrar $100.00 por push' })).toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: 'QR' }));
    expect(screen.getByRole('button', { name: 'Cobrar $100.00 por QR' })).toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: 'Liga de pago' }));
    await user.press(screen.getByRole('radio', { name: '15% · $15.00' }));
    expect(screen.getByRole('button', { name: 'Cobrar $115.00 con liga' })).toBeOnTheScreen();
  });

  it('formatea el celular al escribir y manda 10 dígitos tras confirmar', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Celular del cliente'), '5512345678');
    expect(screen.getByLabelText('Celular del cliente')).toHaveDisplayValue('55 1234 5678');
    await user.type(screen.getByLabelText('Monto'), '0.01');
    await user.type(screen.getByLabelText('Concepto (opcional)'), 'prueba');
    await user.press(screen.getByRole('button', COBRAR));
    await user.press(screen.getByRole('button', SI_MANDAR));

    expect(onSubmit).toHaveBeenCalledWith({
      method: 'push',
      phone: '5512345678',
      amount: 0.01,
      concept: 'prueba',
    });
  });

  it('normaliza un celular pegado con lada', async () => {
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={jest.fn()} />);

    await user.paste(screen.getByLabelText('Celular del cliente'), '+52 55 1234 5678');
    expect(screen.getByLabelText('Celular del cliente')).toHaveDisplayValue('55 1234 5678');
  });

  it('push: pide confirmar y no envía hasta "Sí, mandar cobro"', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Celular del cliente'), '5512345678');
    await user.type(screen.getByLabelText('Monto'), '100');
    await user.press(screen.getByRole('radio', { name: '15% · $15.00' }));
    await user.type(screen.getByLabelText('Concepto (opcional)'), 'Tacos');
    await user.press(screen.getByRole('button', COBRAR));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('¿Mandar el cobro?')).toBeOnTheScreen();
    expect(screen.getByText('$115.00')).toBeOnTheScreen();
    expect(screen.getByText('A 55 1234 5678')).toBeOnTheScreen();
    expect(screen.getByText('Tacos')).toBeOnTheScreen();
    expect(screen.getAllByText('Cobro $100.00 + propina $15.00').length).toBeGreaterThan(0);

    await user.press(screen.getByRole('button', SI_MANDAR));
    expect(onSubmit).toHaveBeenCalledWith({
      method: 'push',
      phone: '5512345678',
      amount: 100,
      tip: 15,
      concept: 'Tacos',
    });
  });

  it('"Corregir" cierra la confirmación sin enviar', async () => {
    const onSubmit = jest.fn();
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Celular del cliente'), '5512345678');
    await user.type(screen.getByLabelText('Monto'), '100');
    await user.press(screen.getByRole('button', COBRAR));
    await user.press(screen.getByRole('button', { name: 'Corregir' }));

    expect(screen.queryByText('¿Mandar el cobro?')).not.toBeOnTheScreen();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Monto')).toHaveDisplayValue('100');
  });

  it('con QR no pide celular ni confirmación', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.press(screen.getByRole('radio', { name: 'QR' }));
    expect(screen.queryByLabelText('Celular del cliente')).not.toBeOnTheScreen();
    await user.type(screen.getByLabelText('Monto'), '80');
    await user.press(screen.getByRole('button', COBRAR));

    expect(screen.queryByText('¿Mandar el cobro?')).not.toBeOnTheScreen();
    expect(onSubmit).toHaveBeenCalledWith({ method: 'qr', amount: 80 });
  });

  it('dice qué corregir sin llamar a la API', async () => {
    const onSubmit = jest.fn();
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Celular del cliente'), '123');
    await user.press(screen.getByRole('button', { name: 'Cobrar' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByText('¿Mandar el cobro?')).not.toBeOnTheScreen();
    expect(screen.getByText('El celular debe tener 10 dígitos')).toBeOnTheScreen();
    expect(screen.getByText('Escribe el monto en pesos, con máximo 2 decimales')).toBeOnTheScreen();
  });

  it('muestra el error de la API y conserva lo escrito', async () => {
    const onSubmit = jest.fn().mockRejectedValue(new ApiError(422, 'Tu tope por cobro es de $1.00'));
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.press(screen.getByRole('radio', { name: 'Liga de pago' }));
    await user.type(screen.getByLabelText('Monto'), '5');
    await user.press(screen.getByRole('button', COBRAR));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu tope por cobro es de $1.00');
    expect(screen.getByLabelText('Monto')).toHaveDisplayValue('5');
  });

  it('el error de la API tras confirmar cierra la hoja y se ve en el formulario', async () => {
    const onSubmit = jest.fn().mockRejectedValue(new ApiError(422, 'Tu tope por cobro es de $1.00'));
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Celular del cliente'), '5512345678');
    await user.type(screen.getByLabelText('Monto'), '5');
    await user.press(screen.getByRole('button', COBRAR));
    await user.press(screen.getByRole('button', SI_MANDAR));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu tope por cobro es de $1.00');
    expect(screen.queryByText('¿Mandar el cobro?')).not.toBeOnTheScreen();
  });

  it('no manda dos cobros si se toca dos veces', async () => {
    let finish!: () => void;
    const onSubmit = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.press(screen.getByRole('radio', { name: 'QR' }));
    await user.type(screen.getByLabelText('Monto'), '1');
    await user.press(screen.getByRole('button', COBRAR));
    await user.press(screen.getByRole('button', COBRAR));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    finish();
  });

  it('no manda dos cobros si se toca dos veces "Sí, mandar cobro"', async () => {
    let finish!: () => void;
    const onSubmit = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Celular del cliente'), '5512345678');
    await user.type(screen.getByLabelText('Monto'), '1');
    await user.press(screen.getByRole('button', COBRAR));
    await user.press(screen.getByRole('button', SI_MANDAR));
    await user.press(screen.getByRole('button', SI_MANDAR));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    finish();
  });

  it('propina: chips con su monto, total en vivo y se manda en tip', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    expect(screen.getByLabelText('Propina')).toHaveProp('accessibilityRole', 'radiogroup');
    expect(screen.getByRole('radio', { name: 'Sin propina' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '15%' })).toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: 'QR' }));
    await user.type(screen.getByLabelText('Monto'), '100');
    expect(screen.getByRole('radio', { name: '10% · $10.00' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: '20% · $20.00' })).toBeOnTheScreen();
    expect(screen.getByText('Total a cobrar: $100.00')).toBeOnTheScreen();
    expect(screen.queryByText(/propina \$/)).not.toBeOnTheScreen();

    await user.press(screen.getByRole('radio', { name: '15% · $15.00' }));
    expect(screen.getByText('Total a cobrar: $115.00')).toBeOnTheScreen();
    expect(screen.getByText('Cobro $100.00 + propina $15.00')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cobrar $115.00 por QR' }));

    expect(onSubmit).toHaveBeenCalledWith({ method: 'qr', amount: 100, tip: 15 });
  });

  it('propina: otra pide los pesos y valida', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    await render(<NewChargeForm onSubmit={onSubmit} />);

    await user.press(screen.getByRole('radio', { name: 'QR' }));
    await user.type(screen.getByLabelText('Monto'), '100');
    expect(screen.queryByLabelText('Propina (pesos)')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: 'Otra' }));
    await user.type(screen.getByLabelText('Propina (pesos)'), '200');
    await user.press(screen.getByRole('button', COBRAR));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('La propina no puede ser mayor que el cobro')).toBeOnTheScreen();

    await user.clear(screen.getByLabelText('Propina (pesos)'));
    await user.type(screen.getByLabelText('Propina (pesos)'), '12.5');
    expect(screen.getByText('Total a cobrar: $112.50')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', COBRAR));
    expect(onSubmit).toHaveBeenCalledWith({ method: 'qr', amount: 100, tip: 12.5 });
  });

  describe('según el giro', () => {
    it('abarrotes: sin propina y con ejemplo de tienda', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      const user = userEvent.setup();
      await render(<NewChargeForm onSubmit={onSubmit} businessType="abarrotes" />);

      expect(screen.queryByLabelText('Propina')).not.toBeOnTheScreen();
      expect(screen.getByLabelText('Concepto (opcional)')).toHaveProp('placeholder', 'Despensa');
      await user.press(screen.getByRole('radio', { name: 'QR' }));
      await user.type(screen.getByLabelText('Monto'), '85');
      await user.press(screen.getByRole('button', { name: 'Cobrar $85.00 por QR' }));
      expect(onSubmit).toHaveBeenCalledWith({ method: 'qr', amount: 85 });
    });

    it('restaurante: con propina y ejemplo de mesa', async () => {
      await render(<NewChargeForm onSubmit={jest.fn()} businessType="restaurante" />);

      expect(screen.getByLabelText('Propina')).toBeOnTheScreen();
      expect(screen.getByLabelText('Concepto (opcional)')).toHaveProp('placeholder', 'Mesa 4');
    });

    it('mientras carga el giro no ofrece propina', async () => {
      await render(<NewChargeForm onSubmit={jest.fn()} businessType={null} />);

      expect(screen.queryByLabelText('Propina')).not.toBeOnTheScreen();
    });
  });
});
