import { team } from '../content';
import { cssVars } from './kit';

const rows = [
  { initials: 'MO', tone: '1', seller: 'Mostrador', item: 'Corte de pelo · $150.00', status: 'Pagado', time: '13:02' },
  { initials: 'R1', tone: '3', seller: 'Repartidor 1', item: 'Pedido a domicilio · $340.00', status: 'Pendiente', time: '12:58' },
  { initials: 'MO', tone: '1', seller: 'Mostrador', item: 'Comida corrida · $104.50', status: 'Pagado', time: '12:40' },
  { initials: 'R2', tone: '4', seller: 'Repartidor 2', item: 'Garrafones · $90.00', status: 'Pendiente', time: '12:31' },
  { initials: 'MO', tone: '1', seller: 'Mostrador', item: 'Manicure · $280.00', status: 'Pagado', time: '10:30' },
  { initials: 'R1', tone: '3', seller: 'Repartidor 1', item: 'Pedido a domicilio · $415.00', status: 'Pagado', time: '10:12' },
  { initials: 'R2', tone: '4', seller: 'Repartidor 2', item: 'Garrafones · $135.00', status: 'Vencido', time: '9:48' },
  { initials: 'MO', tone: '1', seller: 'Mostrador', item: 'Tinte · $620.00', status: 'Pagado', time: '9:20' },
  { initials: 'R1', tone: '3', seller: 'Repartidor 1', item: 'Pedido a domicilio · $260.00', status: 'Pagado', time: '9:05' },
];

function statusClass(status: string) {
  if (status === 'Pagado') return 'ui-win__st is-done';
  if (status === 'Vencido') return 'ui-win__st is-you';
  return 'ui-win__st';
}

/**
 * Equipo y reportes (chapter del kit) sobre el fondo de superficie. Al entrar, el fondo
 * se abre en círculo (momento iris-opens). La ventana es el corte de hoy por vendedor:
 * los cobros pendientes pasan a pagados (fragmento window).
 */
export function Team() {
  return (
    <section
      className="section ground-surface"
      id="equipo"
      aria-labelledby="equipo-h"
      data-moment="iris-opens"
      data-moment-opts='{"from": "base"}'
    >
      <div className="wrap">
        <div className="grid">
          <h2 id="equipo-h" className="span-5">
            {team.title}
          </h2>
          <p className="t-lead span-6 start-7">{team.text}</p>
        </div>
        <div className="frame frame--hero frame--lit">
          <div className="stage stage--fade-b">
            <div className="at-rise fit to-edge" style={cssVars({ '--fit-max': '1040px', '--ay': '40px', '--ay-sm': '16px' })}>
              <div
                className="ui ui-panel ui-win"
                data-ui="window"
                data-open="Pendiente"
                data-work="Enviando"
                data-done="Pagado"
                role="img"
                aria-label="Corte de hoy en el panel web: cobros por vendedor con su monto, estado y hora"
              >
                <div className="ui-win__bar">
                  <span className="ui-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="ui-win__crumb">
                    Corte de hoy <i>/</i> <b>lun 30 nov</b>
                  </span>
                  <span className="ui-spacer" />
                  <span className="ui-win__search" aria-hidden="true">
                    <svg className="ui-icon" viewBox="0 0 16 16">
                      <circle cx="7" cy="7" r="4.5" />
                      <path d="m10.5 10.5 3 3" />
                    </svg>
                    <span className="ui-win__ph">Buscar</span>
                  </span>
                </div>
                <div className="ui-win__body">
                  <nav className="ui-win__side" aria-hidden="true">
                    <span className="ui-win__nav is-on">
                      Pagados<em>28</em>
                    </span>
                    <span className="ui-win__nav">
                      Pendientes<em>3</em>
                    </span>
                    <span className="ui-win__nav">
                      Vencidos<em>1</em>
                    </span>
                    <span className="ui-win__label">Vendedores</span>
                    <span className="ui-win__nav">
                      <span className="ui-win__hash">#</span>Mostrador
                    </span>
                    <span className="ui-win__nav">
                      <span className="ui-win__hash">#</span>Repartidor 1
                    </span>
                    <span className="ui-win__nav">
                      <span className="ui-win__hash">#</span>Repartidor 2
                    </span>
                  </nav>
                  <div className="ui-win__main">
                    <div className="ui-win__cols" aria-hidden="true">
                      <span>Vendedor</span>
                      <span>Cobro</span>
                      <span>Estado</span>
                      <span>Hora</span>
                    </div>
                    <ul className="ui-win__rows">
                      {rows.map((row) => (
                        <li key={`${row.item}-${row.time}`} className="ui-win__row" data-row>
                          <span className="ui-avatar" data-tone={row.tone}>
                            {row.initials}
                          </span>
                          <span className="ui-win__who">{row.seller}</span>
                          <span className="ui-win__sub">{row.item}</span>
                          <span className={statusClass(row.status)} data-st>
                            {row.status}
                          </span>
                          <span className="ui-win__age">{row.time}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="grid names">
          {team.names.map((item) => (
            <div key={item.name} className="span-3">
              <b>{item.name}</b>
              <span className="muted">{item.line}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
