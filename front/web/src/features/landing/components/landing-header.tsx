import { chargeMenu, mainAction, routes } from '../content';
import { CobraleMark } from './kit';
import { ThemeToggle } from './theme-toggle';

interface LandingHeaderProps {
  links: { href: string; label: string }[];
}

/**
 * La barra fija de arriba (nav-centre del kit): el logo a la izquierda, las palabras al
 * centro y el registro a la derecha. En el celular, system.js la convierte en un menú
 * de pantalla completa con el botón de tres rayas.
 */
export function LandingHeader({ links }: LandingHeaderProps) {
  return (
    <header className="nav nav--centre">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Saltar al contenido
        </a>
        <a className="nav__logo" href="#top">
          <CobraleMark id="cm-nav" />
          Cóbrale
        </a>
        <nav className="nav__links" aria-label="Principal">
          <div className="nav__item">
            <a className="nav__link" href="#cobros">
              Cobros{' '}
              <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <div className="nav__menu">
              <div className="wrap grid">
                <div className="menu-col span-3">
                  <p className="t-label">Formas de cobro</p>
                  {chargeMenu.slice(0, 2).map((item) => (
                    <a key={item.href} href={item.href}>
                      {item.label}
                      <span>{item.line}</span>
                    </a>
                  ))}
                </div>
                <div className="menu-col span-3">
                  <p className="t-label">En el mismo cobro</p>
                  {chargeMenu.slice(2).map((item) => (
                    <a key={item.href} href={item.href}>
                      {item.label}
                      <span>{item.line}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {links.map((link) => (
            <div key={link.href} className="nav__item">
              <a className="nav__link" href={link.href}>
                {link.label}
              </a>
            </div>
          ))}
        </nav>
        <div className="nav__actions">
          <ThemeToggle className="theme-btn" />
          <a className="nav__link" href={routes.login}>
            Entrar
          </a>
          <a className="btn btn--primary" href={routes.register}>
            {mainAction}
          </a>
        </div>
        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menú">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </header>
  );
}
