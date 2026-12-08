import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BottomNav, SideNav } from './app-nav';

vi.mock('next/navigation', () => ({ usePathname: () => '/panel/facturas' }));

describe('menú del panel', () => {
  it('el admin ve Facturas (y queda marcada en su página)', () => {
    render(<SideNav isAdmin />);
    const link = screen.getByRole('link', { name: 'Facturas' });
    expect(link).toHaveAttribute('href', '/panel/facturas');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('el vendedor no ve Facturas ni Equipo', () => {
    render(<BottomNav isAdmin={false} />);
    expect(screen.queryByRole('link', { name: 'Facturas' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Equipo' })).toBeNull();
  });

  it('QR vigentes va en el menú lateral, no en la barra del celular', () => {
    const { unmount } = render(<SideNav isAdmin={false} />);
    expect(screen.getByRole('link', { name: 'QR vigentes' })).toHaveAttribute('href', '/panel/qr');
    unmount();
    render(<BottomNav isAdmin />);
    expect(screen.queryByRole('link', { name: 'QR vigentes' })).toBeNull();
  });
});
