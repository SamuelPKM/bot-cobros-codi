import { fireEvent, render, screen } from '@testing-library/react-native';
import { TextField } from './text-field';

describe('TextField', () => {
  it('la contraseña se oculta y el ojo la muestra y la vuelve a ocultar', async () => {
    await render(<TextField label="Contraseña" secureTextEntry />);
    const input = screen.getByLabelText('Contraseña');
    expect(input.props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(true);
  });

  it('un campo normal no trae ojo', async () => {
    await render(<TextField label="Usuario" />);
    expect(screen.queryByRole('button', { name: 'Mostrar contraseña' })).toBeNull();
  });
});
