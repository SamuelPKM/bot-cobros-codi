import { safety } from '../content';

/**
 * La frase de seguridad, grande (sección de declaración). El título se ondula como agua
 * cuando pasa el puntero (momento liquid-type del kit; en el celular queda quieto).
 */
export function Safety() {
  return (
    <section className="section" id="seguridad" aria-labelledby="seguridad-h">
      <div className="wrap">
        <div className="section-head" data-moment="liquid-type" style={{ maxWidth: 'none' }}>
          <h2 id="seguridad-h" className="mo-lt__type">
            {safety.title}
          </h2>
          <p className="t-lead">{safety.lede}</p>
        </div>
        <div className="grid">
          {safety.points.map((point) => (
            <div key={point.title} className="span-4">
              <h3>{point.title}</h3>
              <p>{point.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
