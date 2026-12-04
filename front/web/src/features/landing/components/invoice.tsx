import { invoice, routes } from '../content';
import { cssVars } from './kit';

/**
 * Factura con un código (split-text-left del kit): el texto a la izquierda y, a la
 * derecha, la página de facturación con el código y el RFC marcados (fragmento doc).
 */
export function Invoice() {
  return (
    <section className="section" id="factura" aria-labelledby="factura-h">
      <div className="wrap">
        <div className="grid">
          <div className="span-5 stack-6">
            <h2 id="factura-h">{invoice.title}</h2>
            <p className="t-lead">{invoice.text}</p>
            <ul className="stack-2">
              {invoice.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
            <p>
              <a className="link" href={routes.invoicePortal}>
                {invoice.link}
              </a>
            </p>
          </div>
          <div className="frame frame--split frame--lit span-6 start-7">
            <div className="stage stage--fade-b">
              <div className="at-corner to-edge" style={cssVars({ '--ax': '40px', '--ay': '40px' })}>
                <div className="ui ui-doc" data-ui="doc" role="img" aria-label="Página de facturación con el código de compra K7Q2-M9XP y los datos fiscales del cliente">
                  <article className="ui-doc__page">
                    <div className="ui-doc__label">Factura tu compra</div>
                    <div className="ui-doc__title">Barbería · corte de pelo · $150.00</div>
                    <div className="ui-doc__text">
                      Código de compra <mark className="ui-doc__mark is-on">K7Q2-M9XP</mark>, pagado el 30 de noviembre con CoDi.
                    </div>
                    <div className="ui-doc__text">
                      RFC, régimen fiscal y uso del CFDI del cliente:{' '}
                      <mark
                        className="ui-doc__mark"
                        data-kind="Listo"
                        data-msg="Factura timbrada en PDF y XML."
                        data-where="También llega a su correo"
                      >
                        XAXX010101000, sin obligaciones fiscales
                      </mark>
                      .
                    </div>
                    <div className="ui-doc__text">Código postal y correo para mandar la factura. La propina no se incluye en el CFDI.</div>
                    <div className="ui-doc__text">Descarga en PDF y XML en cuanto se timbra, desde esta misma página.</div>
                  </article>
                  <aside className="ui-doc__note ui-panel is-on" aria-live="polite">
                    <div className="ui-doc__kind">
                      <span className="ui-doc__dot" />
                      <span data-doc-kind>Código válido</span>
                    </div>
                    <div className="ui-doc__msg" data-doc-msg>
                      Un pago confirmado de $150.00, sin facturar.
                    </div>
                    <div className="ui-doc__where" data-doc-where>
                      Un código por cada pago
                    </div>
                  </aside>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
