const items = ['Tu código', 'Datos fiscales', 'Descarga'] as const;

/**
 * En qué paso va el cliente: escribir el código, capturar sus datos fiscales o descargar
 * la factura. `current` empieza en 1.
 */
export function PortalSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Pasos para facturar" className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[0.8125rem] font-semibold">
      {items.map((item, i) => {
        const n = i + 1;
        const state = n < current ? 'done' : n === current ? 'now' : 'next';
        return (
          <li key={item} aria-current={state === 'now' ? 'step' : undefined} className="flex items-center gap-2">
            <span
              className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${
                state === 'now' ? 'bg-pine text-paper' : state === 'done' ? 'bg-pine-soft text-pine' : 'bg-card text-muted ring-1 ring-line'
              }`}
            >
              <span
                className={`grid size-6 place-items-center rounded-full font-figures text-[0.75rem] ${
                  state === 'now' ? 'bg-paper/20' : state === 'done' ? 'bg-pine text-paper' : 'bg-band'
                }`}
              >
                {state === 'done' ? '✓' : n}
              </span>
              {item}
              {state === 'done' && <span className="sr-only">(listo)</span>}
            </span>
            {n < items.length && <span aria-hidden="true" className="h-px w-4 bg-line" />}
          </li>
        );
      })}
    </ol>
  );
}
