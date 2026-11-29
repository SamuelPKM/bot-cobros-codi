import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollToSection } from './scroll-to-section';

function setup() {
  return render(
    <section id="avisos-de-pago">
      <h3 id="avisos-title" tabIndex={-1}>
        Avisos de pago
      </h3>
      <ScrollToSection sectionId="avisos-de-pago" headingId="avisos-title" />
    </section>,
  );
}

describe('ScrollToSection', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });
  afterEach(() => {
    window.location.hash = '';
  });

  it('con el # de la sección baja a ella y enfoca el título', () => {
    window.location.hash = '#avisos-de-pago';
    setup();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    expect(screen.getByRole('heading', { name: 'Avisos de pago' })).toHaveFocus();
  });

  it('sin el # no hace nada', () => {
    setup();
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Avisos de pago' })).not.toHaveFocus();
  });
});
