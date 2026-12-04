import { demoAction, hero, heroWindow, mainAction, routes } from '../content';
import { Arrow, CobraleMark } from './kit';

/**
 * Primera pantalla (hero "centred" del kit): el título centrado y, debajo, una ventana
 * de WhatsApp donde se manda un cobro y llega el pago. La ventana repite su historia
 * (layout.js, data-ly-steps) y el fondo es el efecto gradient-mesh (data-fx).
 */
export function Hero() {
  return (
    <section className="hero hero--centred" data-enter aria-labelledby="hero-h">
      <div className="wrap">
        <div className="hero-text">
          <div className="hero__c">
            <p className="pill">
              <span>{hero.pill}</span>
            </p>
            <h1 id="hero-h">
              <CobraleMark id="cm-h1" className="ly-logo" />
              {hero.title}
            </h1>
            <p className="hero__lead">{hero.lede}</p>
            <div className="btn-row">
              <a className="btn btn--primary" href={routes.register}>
                {mainAction}
                <Arrow />
              </a>
              <a className="btn btn--secondary" href={routes.demo}>
                {demoAction}
              </a>
            </div>
          </div>
          <div
            className="hero__window"
            data-fx="gradient-mesh"
            data-fx-seed="41"
            data-fx-palette='{"bg":"#cdd6c6","surface":"#dce3d6","ink":"#262d24","accent":"#6c8e63"}'
            role="img"
            aria-label={heroWindow.label}
          >
            <div className="ly-piece ui w-win" aria-hidden="true">
              <div className="w-win__bar">
                <span className="w-win__dots">
                  <i />
                  <i />
                  <i />
                </span>
                <img data-icon="whatsapp" src="/assets/icons/whatsapp.svg" alt="" width="18" height="18" />
                <span>
                  <b>Cóbrale</b> · WhatsApp
                </span>
                <span className="sp" />
                <span>Hoy · 4 cobros</span>
              </div>
              <div className="w-win__body">
                <div className="w-list">
                  <div className="q">Buscar un cobro</div>
                  {heroWindow.charges.map((charge) => (
                    <div key={charge.title} className={charge.on ? 't is-on' : 't'}>
                      <i style={{ background: charge.tone }}>{charge.initials}</i>
                      <b>{charge.title}</b>
                      <time>{charge.time}</time>
                      <span>{charge.line}</span>
                    </div>
                  ))}
                </div>
                <div className="w-chat" data-ly-steps="900">
                  <div className="w-msg w-msg--me">
                    {heroWindow.command}
                    <small>13:02</small>
                  </div>
                  <div className="w-tool" data-step>
                    {heroWindow.sent}
                  </div>
                  <div className="w-msg w-msg--bot w-paid" data-step>
                    <b>{heroWindow.paidTitle}</b>
                    <strong>{heroWindow.paidAmount}</strong>
                    <span>
                      {heroWindow.paidLine}
                      <small>13:03</small>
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
