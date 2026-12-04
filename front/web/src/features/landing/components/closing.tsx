import { closing, demoAction, footer, mainAction, routes } from '../content';
import { Arrow, CobraleMark } from './kit';

/**
 * Cierre y pie en una sola pantalla (close-type sobre footer-dark del kit): la frase,
 * el botón grande de registro y los enlaces.
 */
export function Closing() {
  return (
    <section className="section closing footer footer--dark ground-inverse" id="contact" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">{closing.title}</h2>
            <p>
              {closing.lede}{' '}
              <a className="link" href={routes.demo}>
                {demoAction}
              </a>
            </p>
          </div>
          <a className="btn btn--primary btn--xl btn--wide" href={routes.register}>
            {mainAction}
            <Arrow />
          </a>
        </div>
        <footer className="closing__links">
          <div className="grid">
            <div className="span-4 stack-4">
              <a className="nav__logo" href="#top">
                <CobraleMark id="cm-footer" />
                Cóbrale
              </a>
              <p className="footer__lede">{footer.tagline}</p>
            </div>
            <div className="span-2 footer__col">
              <h3>Producto</h3>
              <ul>
                <li>
                  <a href="#cobros">Formas de cobro</a>
                </li>
                <li>
                  <a href="#empezar">Cómo empiezas</a>
                </li>
                <li>
                  <a href="#factura">Factura</a>
                </li>
                <li>
                  <a href="#equipo">Equipo</a>
                </li>
                <li>
                  <a href="#canales">Canales</a>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Clientes</h3>
              <ul>
                <li>
                  <a href={routes.invoicePortal}>Facturar una compra</a>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Cuenta</h3>
              <ul>
                <li>
                  <a href={routes.login}>Entrar</a>
                </li>
                <li>
                  <a href="#preguntas">Preguntas</a>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Legal</h3>
              <ul>
                <li>
                  <a href={routes.privacy}>Aviso de privacidad</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>© Cóbrale. {footer.disclaimer}</span>
          </div>
        </footer>
      </div>
    </section>
  );
}
