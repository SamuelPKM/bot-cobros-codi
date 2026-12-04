import QRCode from 'qrcode';
import { methods, routes } from '../content';
import { cssVars } from './kit';

/** Los cuatro fondos pintados de las tarjetas (painterly-landscape, quietos). */
const grounds = {
  painting: '{"bg":"#a3b0b6","accent":"#c49a6c"}',
  sage: '{"bg":"#cdd6c6","surface":"#dce3d6","ink":"#262d24","accent":"#6c8e63"}',
  sand: '{"bg":"#d9ccb7","surface":"#e9e0d2","ink":"#2a2622","accent":"#a8794a"}',
  sky: '{"bg":"#c6d3df","surface":"#d6e0e9","ink":"#25303a","accent":"#3f6a92"}',
};
const still = '{"drift":0,"speed":0,"blur":1,"brush":0.35,"slope":0,"hillY":0.3,"horizon":0.62}';

/** Un QR de verdad (lleva a la demo), dibujado como un solo trazo SVG. */
function QrCode({ text }: { text: string }) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const size = modules.size;
  let d = '';
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (modules.get(row, col)) d += `M${col + 2} ${row + 2}h1v1h-1z`;
    }
  }
  return (
    <svg viewBox={`0 0 ${size + 4} ${size + 4}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect width={size + 4} height={size + 4} fill="#fff" />
      <path d={d} fill="#0f241d" />
    </svg>
  );
}

function Panel({ ground, seed, children }: { ground: string; seed: number; children: React.ReactNode }) {
  return (
    <div className="panel" data-fx="painterly-landscape" data-fx-seed={seed} data-fx-palette={ground} data-fx-params={still}>
      {children}
    </div>
  );
}

/**
 * Formas de cobro (features-2x2 del kit, dos pantallas): push, QR, liga y propina, cada
 * una con un pedazo de la interfaz. Solo la primera tarjeta se mueve sola (data-ui-loop);
 * las demás se quedan quietas.
 */
export function Methods({ siteUrl }: { siteUrl: string }) {
  return (
    <section className="section g2" id="cobros" aria-labelledby="cobros-h">
      <div className="wrap">
        <div className="group">
          <div className="section-head">
            <h2 id="cobros-h">
              {methods.title} <span className="muted">{methods.titleMuted}</span>
            </h2>
          </div>
          <div className="grid">
            <article className="card card--row card--open span-6 m-nolift" id="push">
              <h3>{methods.push.title}</h3>
              <p>{methods.push.text}</p>
              <Panel ground={grounds.painting} seed={11}>
                <div className="stage stage--fade-b">
                  <div
                    className="at-rise fit"
                    style={cssVars({ '--fit-max': '380px', '--ax': '32px', '--ay': 'calc(100% - 180px)', '--ay-sm': 'calc(100% - 180px)' })}
                    data-ui-loop
                  >
                    <div className="ui ui-notify" data-ui="notify">
                      <ul className="ui-notify__list" data-notify-list>
                        <li className="ui-note">
                          <span className="ui-agent ui-note__av" aria-hidden="true" />
                          <span className="ui-note__text">
                            <span className="ui-note__title">
                              Pago recibido<time>ahora</time>
                            </span>
                            <span className="ui-note__body">$150.00, corte de pelo</span>
                          </span>
                          <span className="ui-btn ui-btn--sm ui-note__btn">Ver</span>
                        </li>
                        <li className="ui-note">
                          <span className="ui-avatar ui-note__av" data-tone="5">
                            MO
                          </span>
                          <span className="ui-note__text">
                            <span className="ui-note__title">
                              Mostrador mandó un cobro<time>3 min</time>
                            </span>
                            <span className="ui-note__body">Comida corrida, $104.50 con propina</span>
                          </span>
                        </li>
                        <li className="ui-note">
                          <span className="ui-note__ico">
                            <svg className="ui-icon" viewBox="0 0 16 16">
                              <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
                            </svg>
                          </span>
                          <span className="ui-note__text">
                            <span className="ui-note__title">
                              Solicitud CoDi aceptada<time>9 min</time>
                            </span>
                            <span className="ui-note__body">Manicure, $280.00</span>
                          </span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </Panel>
            </article>
            <article className="card card--row card--open span-6 m-nolift" id="qr">
              <h3>{methods.qr.title}</h3>
              <p>{methods.qr.text}</p>
              <Panel ground={grounds.sage} seed={23}>
                <div className="stage">
                  <div className="at-rise fit" style={cssVars({ '--fit-max': '300px', '--ay': '56px', '--ay-sm': '24px' })}>
                    <div className="ui ui-panel m-qr" role="img" aria-label="Código QR de un cobro de $95.00 por comida corrida">
                      <QrCode text={`${siteUrl}${routes.demo}`} />
                      <div className="m-qr__t">
                        <span>Comida corrida</span>
                        <b>$95.00</b>
                        <span>Escanea con la app de tu banco</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Panel>
            </article>
          </div>
        </div>
        <div className="grid">
          <article className="card card--row card--open span-6 m-nolift" id="liga">
            <h3>{methods.link.title}</h3>
            <p>{methods.link.text}</p>
            <Panel ground={grounds.sand} seed={37}>
              <div className="stage">
                <div className="at-rise fit" style={cssVars({ '--fit-max': '320px', '--ay': '48px', '--ay-sm': '24px' })}>
                  <div className="ui m-link" role="img" aria-label="Mensaje de chat con una liga de pago de $1,200.00">
                    <div className="w-msg w-msg--me">
                      Listo, aquí está tu liga para pagar la reparación.
                      <span className="m-link__card">
                        <b>Fuga en cocina · $1,200.00</b>
                        <span className="m-link__url">Paga con CoDi o con tarjeta</span>
                        <span>Vence en 24 horas</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          </article>
          <article className="card card--row card--open span-6 m-nolift" id="propina">
            <h3>{methods.tip.title}</h3>
            <p>{methods.tip.text}</p>
            <Panel ground={grounds.sky} seed={53}>
              <div className="stage">
                <div className="at-rise fit" style={cssVars({ '--fit-max': '320px', '--ay': '48px', '--ay-sm': '24px' })}>
                  <div className="ui ui-panel m-tip" role="img" aria-label="Cobro de comida corrida con propina del 10 %: total $104.50">
                    <div className="m-tip__opts" aria-hidden="true">
                      <span>Sin propina</span>
                      <span className="is-on">10 %</span>
                      <span>15 %</span>
                      <span>20 %</span>
                      <span>Otra</span>
                    </div>
                    <div className="m-tip__rows" aria-hidden="true">
                      <span>
                        Comida corrida<b>$95.00</b>
                      </span>
                      <span>
                        Propina 10 %<b>$9.50</b>
                      </span>
                      <span>
                        Total a pagar<b>$104.50</b>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          </article>
        </div>
      </div>
    </section>
  );
}
