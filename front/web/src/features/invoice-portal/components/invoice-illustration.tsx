'use client';

import { AnimatePresence, m, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { MotionRoot } from '@/features/landing/components/motion-root';

const code = 'H3TZ-8PWD';

/** Cuánto dura cada momento de la animación, en milisegundos. */
const timeline = [
  { stage: 0, ms: 600 }, // aparece el comprobante
  { stage: 1, ms: 1400 }, // se escribe el código
  { stage: 2, ms: 900 }, // la flecha avanza
  { stage: 3, ms: 1100 }, // sale la factura
  { stage: 4, ms: 4200 }, // timbrada, con PDF y XML
] as const;

/**
 * Del comprobante a la factura, en bucle mientras se ve: el código del comprobante se
 * escribe, baja a la factura y esta sale timbrada con su PDF y XML. Es decorativa (el
 * texto de la página ya lo explica). Con movimiento reducido se ve el final, quieta.
 */
export function InvoiceIllustration() {
  return (
    <MotionRoot>
      <Scene />
    </MotionRoot>
  );
}

function Scene() {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: '-10% 0px' });
  const reduce = useReducedMotion() ?? false;
  const [frame, setFrame] = useState(0);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (reduce || !visible) return;
    const t = window.setTimeout(() => {
      const next = (frame + 1) % timeline.length;
      // Al volver a empezar, el código se borra para escribirse otra vez.
      if (next === 0) setTyped(0);
      setFrame(next);
    }, timeline[frame].ms);
    return () => window.clearTimeout(t);
  }, [frame, visible, reduce]);

  const stage = reduce ? 4 : timeline[frame].stage;

  useEffect(() => {
    if (stage !== 1) return;
    if (typed >= code.length) return;
    const t = window.setTimeout(() => setTyped((n) => n + 1), 110);
    return () => window.clearTimeout(t);
  }, [stage, typed]);

  const shown = stage >= 2 || reduce ? code.length : stage === 1 ? typed : 0;

  return (
    <div ref={ref} aria-hidden="true" className="relative mx-auto aspect-[5/6] w-full max-w-[24rem] select-none">
      {/* Fondo: un halo verde y puntos, para que la escena no flote en blanco. */}
      <div className="absolute inset-0 rounded-[2rem] bg-[radial-gradient(closest-side,rgb(4_120_87/0.14),transparent)]" />
      <div className="absolute inset-6 rounded-[2rem] bg-[radial-gradient(rgb(4_120_87/0.16)_1px,transparent_1.5px)] [background-size:18px_18px] [mask-image:radial-gradient(closest-side,#000,transparent)]" />

      {/* El comprobante del negocio, con el código. */}
      <m.div
        className="absolute left-[4%] top-[6%] w-[58%] -rotate-[5deg] bg-[#fffdf7] px-4 pb-6 pt-4 text-[#16181a] shadow-[0_24px_40px_-24px_rgb(15_36_29/0.45)] [mask:radial-gradient(circle_at_8px_100%,transparent_6px,#000_6.5px)_0_100%/16px_12px_repeat-x,linear-gradient(#000,#000)_0_0/100%_calc(100%-11px)_no-repeat]"
        initial={false}
        animate={{ opacity: 1, y: stage === 0 && !reduce ? 10 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      >
        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[#5d6268]">Comprobante</p>
        <p className="mt-1 text-[0.8125rem] font-semibold">Barbería El Faro</p>
        <div className="mt-2 flex justify-between border-t border-dashed border-black/15 pt-2 font-figures text-[0.75rem] tabular-nums">
          <span className="text-[#5d6268]">Corte de pelo</span>
          <span>$150.00</span>
        </div>
        <p className="mt-3 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[#5d6268]">Código de factura</p>
        <p className="mt-1 h-7 rounded-md bg-[#e7f6ef] px-2 py-1 font-figures text-[0.9375rem] font-semibold tracking-[0.14em] text-[#047857]">
          {code.slice(0, shown)}
          {stage === 1 && shown < code.length && <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-[#047857] align-middle" />}
        </p>
      </m.div>

      {/* La flecha que lleva el código a la factura. */}
      <svg viewBox="0 0 120 120" className="absolute left-[44%] top-[36%] w-[24%] text-pine" fill="none">
        <m.path
          d="M10 14 C 70 14, 96 40, 98 98"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="1 9"
          initial={false}
          animate={{ pathLength: stage >= 2 ? 1 : 0, opacity: stage >= 2 ? 1 : 0.2 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
        <m.path
          d="M86 88 L98 102 L110 88"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ opacity: stage >= 2 ? 1 : 0 }}
          transition={{ delay: stage >= 2 ? 0.6 : 0, duration: 0.2 }}
        />
      </svg>

      {/* La factura que sale timbrada. */}
      <m.div
        className="absolute bottom-[4%] right-[4%] w-[60%] rotate-[3deg] rounded-xl bg-card p-4 shadow-[0_30px_50px_-28px_rgb(15_36_29/0.55)] ring-1 ring-line"
        initial={false}
        animate={stage >= 3 ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0.35, y: 24, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
      >
        <div className="flex items-center justify-between">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted">Factura · CFDI 4.0</p>
          <AnimatePresence>
            {stage >= 4 && (
              <m.span
                key="stamp"
                className="rounded-full bg-pine px-2 py-0.5 text-[0.625rem] font-semibold text-paper"
                initial={reduce ? false : { opacity: 0, scale: 1.6, rotate: -12 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              >
                Timbrada
              </m.span>
            )}
          </AnimatePresence>
        </div>
        <div className="mt-3 grid gap-1.5">
          {['w-[80%]', 'w-[62%]', 'w-[70%]'].map((w, i) => (
            <m.span
              key={w}
              className={`block h-2 rounded-full bg-band ${w}`}
              initial={false}
              animate={{ scaleX: stage >= 3 ? 1 : 0.2 }}
              style={{ originX: 0 }}
              transition={{ delay: stage >= 3 ? 0.15 + i * 0.1 : 0, duration: 0.4 }}
            />
          ))}
        </div>
        <div className="mt-3 flex items-end justify-between border-t border-line pt-2">
          <span className="font-figures text-[0.6875rem] tracking-[0.1em] text-muted">{code}</span>
          <span className="font-figures text-[1rem] font-semibold tabular-nums">$150.00</span>
        </div>
        <div className="mt-3 flex gap-2">
          {['PDF', 'XML'].map((f, i) => (
            <m.span
              key={f}
              className="rounded-md bg-pine-soft px-2.5 py-1 font-figures text-[0.6875rem] font-semibold text-pine"
              initial={false}
              animate={stage >= 4 ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
              transition={{ delay: stage >= 4 ? 0.2 + i * 0.1 : 0, type: 'spring', stiffness: 380, damping: 24 }}
            >
              {f}
            </m.span>
          ))}
        </div>
      </m.div>
    </div>
  );
}
