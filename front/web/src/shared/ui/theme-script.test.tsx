import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeScript } from './theme-script';

describe('ThemeScript', () => {
  // Node trae su propio localStorage (sin archivo, queda vacío) y tapa el de jsdom.
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
      clear: () => data.clear(),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('en el navegador queda inerte, para que React no avise de un script que no corre', () => {
    const { container } = render(<ThemeScript />);
    expect(container.querySelector('script')).toHaveAttribute('type', 'text/plain');
  });

  it('aplica el tema guardado al llegar navegando, sin recargar', () => {
    localStorage.setItem('cobrale-tema', 'dark');
    const { container } = render(
      <div data-testid="envoltura">
        <ThemeScript />
      </div>,
    );
    expect(container.firstElementChild).toHaveAttribute('data-theme', 'dark');
  });

  it('ignora un valor guardado que no es un tema', () => {
    localStorage.setItem('cobrale-tema', 'azul');
    const { container } = render(
      <div>
        <ThemeScript />
      </div>,
    );
    expect(container.firstElementChild).not.toHaveAttribute('data-theme');
  });
});
