import { render, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { RichText } from './components/rich-text';
import { LandingPage } from './landing-page';

// next/font solo existe al compilar con Next; aquí basta con un nombre de letra.
vi.mock('next/font/google', () => {
  const font = () => ({ className: '', variable: '', style: { fontFamily: 'sans-serif' } });
  return { Hanken_Grotesk: font, DM_Mono: font };
});

// jsdom no trae IntersectionObserver: las piezas que se animan al verse lo necesitan.
beforeAll(() => {
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal('IntersectionObserver', Observer);
});

const plan = {
  name: 'Negocio',
  price: '$299',
  period: 'al mes',
  includes: ['Cobros por push, QR y liga'],
  conditions: 'Los primeros 30 días son gratis.',
};

describe('LandingPage', () => {
  it('con la sesión iniciada, la barra avisa y lleva al panel en lugar de Entrar', async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => Response.json({ signedIn: true })) as typeof fetch;
    try {
      render(<LandingPage pricing={null} contact={null} showPending={false} />);
      expect(await screen.findByRole('link', { name: /Ir a mi panel/ })).toHaveAttribute('href', '/panel');
      expect(screen.getByText('Sesión iniciada')).toBeInTheDocument();
      const banner = screen.getByRole('banner');
      expect(within(banner).queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument();
      expect(globalThis.fetch).toHaveBeenCalledWith('/api/sesion', expect.anything());
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('muestra el mensaje principal y lleva a registro y a la demo', () => {
    render(<LandingPage pricing={null} contact={null} showPending={false} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Cobra con un mensaje. Te pagan desde su banco.');
    const register = screen.getAllByRole('link', { name: 'Registrar mi negocio' });
    expect(register.length).toBeGreaterThan(0);
    for (const link of register) expect(link).toHaveAttribute('href', '/registro');
    expect(screen.getAllByRole('link', { name: 'Probar la demo' })[0]).toHaveAttribute('href', '/demo');
    expect(screen.getByRole('link', { name: 'Aviso de privacidad' })).toHaveAttribute('href', '/privacidad');
  });

  it('lleva las secciones del brief, el cierre dentro de main y el botón de tema', () => {
    const { container } = render(<LandingPage pricing={null} contact={null} showPending={false} />);
    for (const id of ['vida', 'para-quien', 'cobros', 'seguridad', 'factura', 'equipo', 'canales', 'empezar', 'preguntas']) {
      expect(container.querySelector(`main section#${id} h2`)).not.toBeNull();
    }
    expect(container.querySelector('#para-quien h2')).toHaveTextContent(/Deja de revisar\s*transferencias a mano/);
    expect(container.querySelector('#empezar h2')).toHaveTextContent(/De cero a tu\s*primer cobro\s*en una tarde/);
    expect(container.querySelector('main #registro')).not.toBeNull();
    expect(container.querySelector('main footer')).toBeNull();
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#contenido');
    expect(container.querySelector('main#contenido')).not.toBeNull();
    expect(screen.getByRole('button', { name: /Cambiar/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Facturar una compra' })).toHaveAttribute('href', '/facturar');
  });

  it('en producción oculta precio y contacto mientras no tengan datos', () => {
    const { container } = render(<LandingPage pricing={null} contact={null} showPending={false} />);
    expect(container.querySelector('#precio')).toBeNull();
    expect(container.querySelector('#preguntas a[href^="mailto:"]')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Precio' })).toBeNull();
    expect(screen.queryByText(/solo se ve en desarrollo/)).toBeNull();
  });

  it('en desarrollo avisa qué datos faltan', () => {
    render(<LandingPage pricing={null} contact={null} showPending />);
    expect(screen.getAllByText(/Pendiente \(solo se ve en desarrollo\)/)).toHaveLength(2);
  });

  it('con datos muestra el precio y el contacto', () => {
    render(<LandingPage pricing={plan} contact={{ email: 'hola@cobrale.mx' }} showPending={false} />);
    expect(screen.getByText('$299')).toBeInTheDocument();
    expect(screen.getByText('Los primeros 30 días son gratis.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Escríbenos a hola@cobrale.mx' })).toHaveAttribute('href', 'mailto:hola@cobrale.mx');
    expect(screen.getByRole('link', { name: 'Precio' })).toHaveAttribute('href', '#precio');
  });
});

describe('RichText', () => {
  it('convierte negritas y enlaces sin interpretar HTML', () => {
    const { container } = render(<RichText text={'Hola **mundo** <b>x</b> en [pey](https://portal.mipey.mx).'} />);
    expect(container.querySelector('b')).toHaveTextContent('mundo');
    expect(screen.getByRole('link', { name: 'pey' })).toHaveAttribute('href', 'https://portal.mipey.mx');
    expect(container).toHaveTextContent('<b>x</b>');
  });
});
