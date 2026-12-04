'use client';

import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import { duration, ease } from '../motion';
import { figures, screen } from '../ui';

const base = 150;
const options = [0, 10, 15, 20] as const;

function money(value: number) {
  return `$${value.toFixed(2)}`;
}

/**
 * El cobro con propina, para probarlo: eliges el porcentaje y el total cambia. La propina
 * va aparte, como en los reportes.
 */
export function TipPicker() {
  const [tip, setTip] = useState<(typeof options)[number]>(10);
  const tipAmount = Math.round(base * tip) / 100;
  const total = base + tipAmount;

  return (
    <div className={`${screen} p-5 md:p-6`}>
      <div className="flex items-baseline justify-between">
        <span className="text-[0.8125rem] text-[#5d6268]">Nuevo cobro · Corte de pelo</span>
        <span className="text-[0.8125rem] font-semibold text-[#047857]">Propina</span>
      </div>

      <div role="radiogroup" aria-label="Propina" className="mt-4 grid grid-cols-4 gap-1.5 rounded-full bg-black/[0.05] p-1">
        {options.map((option) => {
          const on = option === tip;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setTip(option)}
              className={`relative isolate min-h-11 rounded-full text-[0.875rem] font-semibold transition-colors duration-200 ${on ? 'text-white' : 'text-[#3f4549] hover:text-[#16181a]'}`}
            >
              {on && (
                <m.span
                  layoutId="tip-active"
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-full bg-[#047857]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              {option === 0 ? (
                <>
                  Sin<span className="sr-only"> propina</span>
                </>
              ) : (
                `${option} %`
              )}
            </button>
          );
        })}
      </div>

      <dl className="mt-6 grid gap-2.5 text-[0.9375rem]">
        <div className="flex justify-between">
          <dt className="text-[#5d6268]">Corte de pelo</dt>
          <dd className={figures}>{money(base)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#5d6268]">Propina {tip ? `${tip} %` : ''}</dt>
          <dd className={figures}>{money(tipAmount)}</dd>
        </div>
        <div className="mt-2 flex items-baseline justify-between border-t border-dashed border-black/15 pt-4">
          <dt className="font-semibold">Total a pagar</dt>
          <dd className={`${figures} relative h-9 overflow-hidden text-[1.75rem] font-medium leading-9`} aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span
                key={total}
                className="block"
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-100%', opacity: 0 }}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                {money(total)}
              </m.span>
            </AnimatePresence>
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-[0.75rem] text-[#5d6268]">Tu cliente paga un solo total. En tus reportes la propina va aparte y no se factura.</p>
    </div>
  );
}
