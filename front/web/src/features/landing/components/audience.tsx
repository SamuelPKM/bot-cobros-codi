import { audience } from '../content';
import { cssVars } from './kit';

/**
 * Para quién (split del kit): a la izquierda tres oficios con su monto; a la derecha, la
 * solicitud de cobro CoDi tal como la ve el cliente en la app de su banco.
 */
export function Audience() {
  return (
    <section className="section" id="para-quien" aria-labelledby="para-quien-h">
      <div className="wrap">
        <div className="grid">
          <div className="span-5 stack-6">
            <div className="section-head">
              <h2 id="para-quien-h">{audience.title}</h2>
              <p className="t-lead">{audience.lede}</p>
            </div>
            <ul className="trades">
              {audience.trades.map((item) => (
                <li key={item.trade} className="trade">
                  <span className="trade__head">
                    <span className="trade__name">{item.trade}</span>
                    <b className="trade__amount">{item.amount}</b>
                  </span>
                  <p>{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="frame frame--square frame--lit span-6 start-7">
            <div className="stage stage--fade-b">
              <div className="at-corner to-edge" style={cssVars({ '--ax': '40px', '--ay': '40px' })}>
                <div
                  className="ui ui-panel m-bank"
                  role="img"
                  aria-label="La solicitud de cobro CoDi como la ve tu cliente en la app de su banco: Barbería, corte de pelo, $150.00, con Aceptar y Rechazar"
                >
                  <div className="m-bank__top" aria-hidden="true">
                    <span>Tu banco</span>
                    <span>ahora</span>
                  </div>
                  <div className="m-bank__label">Solicitud de pago CoDi</div>
                  <div className="m-bank__who">Barbería · Corte de pelo</div>
                  <div className="m-bank__amt">$150.00</div>
                  <div className="m-bank__rows" aria-hidden="true">
                    <span>
                      Para<b>Barbería</b>
                    </span>
                    <span>
                      Concepto<b>Corte de pelo</b>
                    </span>
                  </div>
                  <div className="m-bank__acts" aria-hidden="true">
                    <span>Rechazar</span>
                    <span className="is-on">Aceptar</span>
                  </div>
                  <div className="m-bank__list" aria-hidden="true">
                    <span className="m-bank__h">Movimientos de hoy</span>
                    <span>
                      Fonda · Comida corrida<b>−$104.50</b>
                    </span>
                    <span>
                      Plomería · Fuga en cocina<b>−$1,200.00</b>
                    </span>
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
