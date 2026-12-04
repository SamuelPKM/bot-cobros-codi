import { steps } from '../content';
import { cssVars } from './kit';

/**
 * Cómo empiezas (split del kit): lo que necesitas y los cuatro pasos hasta el primer aviso
 * de pago; a la derecha, el asistente que conecta tu cuenta de pey, en su paso 2 de 3.
 */
export function Steps() {
  return (
    <section className="section" id="empezar" aria-labelledby="empezar-h">
      <div className="wrap">
        <div className="grid">
          <div className="span-5 stack-6">
            <div className="section-head">
              <h2 id="empezar-h">{steps.title}</h2>
              <p className="t-lead">{steps.lede}</p>
            </div>
            <ol className="steps">
              {steps.items.map((item, i) => (
                <li key={item.title} className="step">
                  <b>
                    <span className="step__n" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {item.title}
                  </b>
                  <span>{item.text}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="frame frame--portrait frame--lit span-6 start-7">
            <div className="stage">
              <div className="at-rise fit" style={cssVars({ '--fit-max': '400px', '--ay': '48px', '--ay-sm': '24px' })}>
                <div
                  className="ui ui-panel m-wiz"
                  role="img"
                  aria-label="Asistente para conectar tu cuenta de pey, paso 2 de 3: la API key ya está validada y falta activar los avisos de pago"
                >
                  <div className="m-wiz__head">Paso 2 de 3</div>
                  <div className="m-wiz__step is-done">
                    <i aria-hidden="true">
                      <svg viewBox="0 0 16 16">
                        <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
                      </svg>
                    </i>
                    Tu API key de pey<span>Validada con pey</span>
                  </div>
                  <div className="m-wiz__step is-on">
                    <i aria-hidden="true">2</i>
                    Activa los avisos de pago
                  </div>
                  <div className="m-wiz__body" aria-hidden="true">
                    <span className="m-wiz__f">
                      Dirección de avisos<code>Copiar dirección</code>
                    </span>
                    <span className="m-wiz__f">
                      Clave secreta de pey<code>whsec_…</code>
                    </span>
                  </div>
                  <div className="m-wiz__step">
                    <i aria-hidden="true">3</i>
                    Prueba que funcione
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
