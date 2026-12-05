'use client';

import { animate, m, useInView, useMotionValue, useReducedMotion, useTransform, type Variants } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { duration, ease } from '../motion';
import { figures } from '../ui';

/** El corte de hoy de Barbería El Faro (los mismos cobros de ejemplo que las capturas). */
const rows = [
  { seller: 'Luis Herrera', item: 'Corte de pelo', amount: 165, status: 'Pagado', time: '19:12' },
  { seller: 'Karla Méndez', item: 'Corte y barba', amount: 250, status: 'Pendiente', time: '19:04' },
  { seller: 'Ana Ramírez', item: 'Tinte y peinado', amount: 1200, status: 'Pagado', time: '18:31' },
  { seller: 'Karla Méndez', item: 'Arreglo de barba', amount: 90, status: 'Pagado', time: '17:15' },
  { seller: 'Luis Herrera', item: 'Corte de pelo', amount: 150, status: 'Pagado', time: '13:30' },
  { seller: 'Luis Herrera', item: 'Corte de pelo', amount: 150, status: 'Pagado', time: '11:02' },
] as const;

const views = [
  { id: 'admin', label: 'Administrador', who: 'Todo el negocio' },
  { id: 'seller', label: 'Luis (vendedor)', who: 'Solo los cobros de Luis' },
] as const;

type View = (typeof views)[number]['id'];

function money(value: number) {
  return `$${value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Cada renglón sale como de una impresora: se destapa de arriba abajo, uno tras otro. */
const printLine: Variants = {
  hidden: { opacity: 0, clipPath: 'inset(0 0 100% 0)' },
  show: (i: number) => ({
    opacity: 1,
    clipPath: 'inset(0 0 0% 0)',
    transition: { duration: 0.32, ease: ease.out, delay: 0.15 + i * 0.14 },
  }),
};

/** Un total que cuenta hasta su valor cuando aparece o cambia. */
function CountUp({ value, start, delay, className }: { value: number; start: boolean; delay: number; className?: string }) {
  const reduce = useReducedMotion() ?? false;
  const amount = useMotionValue(0);
  const text = useTransform(amount, money);
  useEffect(() => {
    if (!start) return;
    if (reduce) {
      amount.set(value);
      return;
    }
    const controls = animate(amount, value, { duration: 0.9, ease: ease.out, delay });
    return () => controls.stop();
  }, [amount, value, start, delay, reduce]);
  return <m.dd className={className}>{text}</m.dd>;
}

/**
 * El corte del día como recibo que se imprime: al llegar a la pantalla (y cada vez que cambias
 * quién lo ve) salen los renglones uno por uno y los totales cuentan hasta su valor. El
 * administrador ve a todo el equipo; un vendedor, solo lo suyo.
 */
export function TeamCut() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: '-15% 0px' });
  const [view, setView] = useState<View>('admin');
  const visible = rows.filter((row) => view === 'admin' || row.seller === 'Luis Herrera');
  const paid = visible.filter((row) => row.status === 'Pagado').reduce((sum, row) => sum + row.amount, 0);
  const pending = visible.filter((row) => row.status !== 'Pagado').reduce((sum, row) => sum + row.amount, 0);
  const totalsDelay = 0.2 + visible.length * 0.14;

  return (
    <div ref={ref} className="grid gap-5">
      <div role="radiogroup" aria-label="Ver el corte como" className="grid w-full max-w-[26rem] grid-cols-2 gap-1 rounded-full border border-line bg-card p-1">
        {views.map((option) => {
          const on = option.id === view;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setView(option.id)}
              className={`relative isolate min-h-11 rounded-full px-4 text-[0.875rem] font-semibold transition-colors duration-200 ${on ? 'text-paper' : 'text-muted hover:text-ink'}`}
            >
              {on && (
                <m.span
                  layoutId="team-view"
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-full bg-ink"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                />
              )}
              {option.label}
            </button>
          );
        })}
      </div>

      <m.div
        layout
        transition={{ duration: duration.base, ease: ease.out }}
        className="relative bg-[#fffdf7] px-5 pb-9 pt-6 text-[#16181a] shadow-[0_0_0_1px_rgb(15_36_29/0.06),0_30px_60px_-30px_rgb(15_36_29/0.45)] [mask:radial-gradient(circle_at_10px_100%,transparent_7px,#000_7.5px)_0_100%/20px_14px_repeat-x,linear-gradient(#000,#000)_0_0/100%_calc(100%-13px)_no-repeat] md:px-7"
      >
        <m.div layout="position" className="flex items-baseline justify-between gap-4 border-b border-dashed border-black/15 pb-4">
          <span>
            <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[#5d6268]">Corte de hoy · jue 3 dic</span>
            <span className="mt-1 block font-semibold">{views.find((v) => v.id === view)?.who}</span>
          </span>
          <span className={`${figures} text-[0.75rem] text-[#5d6268]`}>{visible.length} cobros</span>
        </m.div>

        <m.ul key={view} className="mt-2" initial="hidden" animate={seen ? 'show' : 'hidden'}>
          {visible.map((row, i) => (
            <m.li key={`${row.seller}-${row.time}`} custom={i} variants={printLine}>
              <span className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 border-b border-dotted border-black/15 py-3 text-[0.875rem] sm:grid-cols-[7.5rem_1fr_auto_auto]">
                <span className="font-medium">{row.seller}</span>
                <span className="col-start-1 row-start-2 text-[#5d6268] sm:col-start-auto sm:row-start-auto">
                  {row.item} <span className={figures}>· {row.time}</span>
                </span>
                <span
                  className={`row-span-2 w-fit justify-self-end rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold sm:row-span-1 ${
                    row.status === 'Pagado' ? 'bg-[#e7f6ef] text-[#047857]' : 'bg-[#fdf3dc] text-[#8a5a00]'
                  }`}
                >
                  {row.status}
                </span>
                <span className={`${figures} hidden text-right sm:block`}>{money(row.amount)}</span>
              </span>
            </m.li>
          ))}
        </m.ul>

        <m.dl layout="position" className="mt-4 grid gap-1.5 text-[0.875rem]">
          <div className="flex justify-between">
            <dt className="text-[#5d6268]">Pendiente</dt>
            <CountUp key={`p-${view}`} value={pending} start={seen} delay={totalsDelay} className={figures} />
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="font-semibold">Pagado</dt>
            <CountUp key={`t-${view}`} value={paid} start={seen} delay={totalsDelay} className={`${figures} text-[1.625rem] font-medium`} />
          </div>
        </m.dl>
      </m.div>
    </div>
  );
}
