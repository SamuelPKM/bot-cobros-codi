import { channels } from '../content';
import { cssVars } from './kit';

const bars = [52, 61, 48, 70, 66, 74, 58, 80, 72, 85, 77, 90, 83, 98];

function WhatsAppScreen() {
  return (
    <div className="ui w-win c-wa" role="img" aria-label="Chat de WhatsApp con los comandos cobra, qr, liga y resumen">
      <div className="w-win__bar">
        <img data-icon="whatsapp" src="/assets/icons/whatsapp.svg" alt="" width="18" height="18" />
        <span>
          <b>Cóbrale</b> · en línea
        </span>
      </div>
      <div className="w-chat">
        <div className="w-msg w-msg--me c-cmd">qr 95 comida corrida</div>
        <div className="w-msg w-msg--bot">Aquí está el QR de $95.00 por comida corrida. Te aviso cuando paguen.</div>
        <div className="w-msg w-msg--me c-cmd">liga 1200 fuga en cocina</div>
        <div className="w-msg w-msg--bot">Tu liga de $1,200.00 está lista. Vence en 24 horas.</div>
        <div className="w-msg w-msg--me c-cmd">resumen</div>
        <div className="w-msg w-msg--bot">
          Hoy: <b>$7,480.00</b> pagado en 28 cobros, $1,150.00 pendiente.
        </div>
      </div>
    </div>
  );
}

function AppScreen() {
  return (
    <div className="ui ui-panel c-new" role="img" aria-label="Pantalla de nuevo cobro en la app: monto, concepto, celular y forma de cobro">
      <div className="ui-title">Nuevo cobro</div>
      <div className="c-new__f">
        Monto<span>$150.00</span>
      </div>
      <div className="c-new__f">
        Concepto<span>Corte de pelo</span>
      </div>
      <div className="c-new__f">
        Celular del cliente<span>55 1234 5678</span>
      </div>
      <div className="c-new__how" aria-hidden="true">
        <span className="is-on">Push</span>
        <span>QR</span>
        <span>Liga</span>
      </div>
      <div className="c-new__go">Cobrar $150.00</div>
    </div>
  );
}

function WebScreen() {
  return (
    <div className="ui ui-panel ui-stat" data-ui="stat" role="img" aria-label="Reporte del panel web: lo cobrado en los últimos 14 días, día por día">
      <div className="ui-stat__head">
        <div className="ui-stat__top">
          <span className="ui-stat__label">Cobrado</span>
          <span className="ui-stat__range">Últimos 14 días</span>
        </div>
        <div className="ui-stat__line">
          <span className="ui-stat__num" data-stat-num>
            $18,940
          </span>
          <span className="ui-stat__sub">en 212 cobros pagados</span>
        </div>
      </div>
      <div className="ui-stat__chart">
        <svg className="ui-stat__svg" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <path className="ui-stat__grid" d="M0 30.5H400M0 60.5H400M0 90.5H400" />
          <path className="ui-stat__cover" fillRule="evenodd" d="" />
          <g className="ui-stat__bars">
            {bars.map((value, i) => (
              <rect key={i} rx="3" x={(i * 29.14).toFixed(2)} y={(120 - value * 1.1).toFixed(2)} width="21.14" height={(value * 1.1).toFixed(2)} />
            ))}
          </g>
        </svg>
        <div className="ui-stat__axis" aria-hidden="true">
          <span>17 nov</span>
          <span>24 nov</span>
          <span>Hoy</span>
        </div>
      </div>
    </div>
  );
}

const screens = { whatsapp: WhatsAppScreen, app: AppScreen, web: WebScreen };

/**
 * Canales (tabs-tour del kit), sobre el fondo de superficie: tres pestañas que cambian
 * con un clic (system.js), cada una con su pantalla en el marco de la derecha.
 */
export function Channels() {
  return (
    <section className="section ground-surface" id="canales" aria-labelledby="canales-h">
      <div className="wrap">
        <div className="grid">
          <div className="span-5 stack-6">
            <div className="section-head">
              <h2 id="canales-h">{channels.title}</h2>
              <p className="t-lead">{channels.lede}</p>
            </div>
            <div className="tabs" role="tablist" aria-label="Canales">
              {channels.tabs.map((tab, i) => (
                <button
                  key={tab.id}
                  className="tab"
                  type="button"
                  role="tab"
                  id={`tab-btn-${tab.id}`}
                  aria-selected={i === 0}
                  aria-controls={`tab-${tab.id} screen-${tab.id}`}
                  tabIndex={i === 0 ? 0 : -1}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {channels.tabs.map((tab, i) => (
              <div key={tab.id} role="tabpanel" id={`tab-${tab.id}`} aria-labelledby={`tab-btn-${tab.id}`} hidden={i !== 0} className="stack-4">
                <p>{tab.text}</p>
              </div>
            ))}
          </div>
          <div className="frame frame--split frame--lit span-6 start-7">
            <div className="stage stage--fade-b">
              {channels.tabs.map((tab, i) => {
                const Screen = screens[tab.id as keyof typeof screens];
                return (
                  <div
                    key={tab.id}
                    id={`screen-${tab.id}`}
                    className="at-rise fit"
                    hidden={i !== 0}
                    style={cssVars({ '--fit-max': tab.id === 'web' ? '420px' : tab.id === 'app' ? '360px' : '420px', '--ay': '48px', '--ay-sm': '24px' })}
                  >
                    <Screen />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
