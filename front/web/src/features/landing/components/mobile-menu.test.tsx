import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { MobileMenu } from './mobile-menu';

const links = [
  { href: '#metodos', label: 'Formas de cobro' },
  { href: '/facturar', label: 'Facturar' },
];

describe('MobileMenu', () => {
  it('abre y cierra las secciones con el botón, con Escape y al elegir una', async () => {
    const user = userEvent.setup();
    render(<MobileMenu links={links} />);

    const button = screen.getByRole('button', { name: 'Abrir menú' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Facturar' })).toBeNull();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Facturar' })).toHaveAttribute('href', '/facturar');
    expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);
    await user.click(screen.getByRole('link', { name: 'Formas de cobro' }));
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});
