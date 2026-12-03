import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RichText } from './components/rich-text';
import { LandingPage } from './landing-page';

const plan = {
  name: 'Negocio',
  price: '$299',
  period: 'al mes',
  includes: ['Cobros por push, QR y liga'],
  conditions: 'Los primeros 30 días son gratis.',
};

describe('LandingPage', () => {
  it('muestra el mensaje principal y lleva a registro y a la demo', () => {
    render(<LandingPage pricing={null} contact={null} showPending={false} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Cobra con un mensaje');
    const register = screen.getAllByRole('link', { name: 'Registrar mi negocio' });
    expect(register.length).toBeGreaterThan(0);
    for (const link of register) expect(link).toHaveAttribute('href', '/registro');
    expect(screen.getAllByRole('link', { name: 'Probar la demo' })[0]).toHaveAttribute('href', '/demo');
    expect(screen.getByRole('link', { name: 'Aviso de privacidad' })).toHaveAttribute('href', '/privacidad');
  });

  it('en producción oculta precio y contacto mientras no tengan datos', () => {
    const { container } = render(<LandingPage pricing={null} contact={null} showPending={false} />);
    expect(container.querySelector('#precio')).toBeNull();
    expect(container.querySelector('#contacto')).toBeNull();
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
    expect(screen.getByText('hola@cobrale.mx')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar correo' })).toBeInTheDocument();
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
