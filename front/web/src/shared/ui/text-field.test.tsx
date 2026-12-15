import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { TextField } from './text-field';

describe('TextField', () => {
  it('una contraseña se oculta y el ojo la muestra y la vuelve a ocultar', async () => {
    render(<TextField label="Contraseña" name="password" type="password" />);
    const input = screen.getByLabelText('Contraseña');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('un campo normal no trae el ojo', () => {
    render(<TextField label="Usuario" name="username" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
