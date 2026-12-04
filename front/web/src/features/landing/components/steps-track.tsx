'use client';

import { AnimatePresence, m, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { steps } from '../content';
import { ease } from '../motion';
import { figures } from '../ui';
import { CheckIcon } from './icons';

/**
 * Los cuatro pasos para empezar, como una línea de tiempo que avanza al bajar: la línea
 * se llena y cada paso se enciende al alcanzarlo. Cada tarjeta tiene su escena pequeña
 * (el asistente, el equipo, el cobro y el aviso) que se reproduce al encenderse.
 * Con movimiento reducido todo aparece encendido y quieto.
 */
export function StepsTrack() {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const fill = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const [reached, setReached] = useState(-1);

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const next = Math.min(steps.items.length - 1, Math.floor(v * steps.items.length + 0.15));
    setReached((prev) => (next > prev ? next : prev));
  });

  const lit = (i: number) => reduce || i <= reached;

  return (
    <div className="relative mt-14 lg:mt-16">
      {/* La línea de tiempo: vertical en celular, horizontal en escritorio. Se llena al bajar. */}
      <div aria-hidden="true" className="absolute bottom-0 left-[1.0625rem] top-0 w-px bg-line lg:hidden">
        <m.div className="h-full w-full origin-top bg-pine" style={reduce ? undefined : { scaleY: fill }} />
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 top-[1.0625rem] hidden h-px bg-line lg:block">
        <m.div className="h-full w-full origin-left bg-pine" style={reduce ? undefined : { scaleX: fill }} />
      </div>

      <ol ref={ref} className="relative grid gap-8 lg:grid-cols-4 lg:gap-6">
        {steps.items.map((item, i) => (
          <li key={item.title} className="relative grid grid-cols-[2.125rem_1fr] gap-x-4 lg:block">
            <span
              className={`${figures} relative z-10 grid size-[2.125rem] place-items-center rounded-full border text-[0.8125rem] font-medium transition-[background-color,border-color,color,transform] duration-500 ${
                lit(i) ? 'scale-100 border-pine bg-pine text-paper' : 'scale-90 border-line bg-paper text-muted'
              }`}
            >
              {lit(i) ? <CheckIcon size={14} /> : String(i + 1).padStart(2, '0')}
            </span>
            <div
              className={`rounded-2xl border bg-card p-4 transition-[border-color,box-shadow,transform] duration-500 lg:mt-6 ${
                lit(i) ? 'border-pine/35 shadow-[0_24px_48px_-32px_rgb(4_120_87/0.55)] lg:-translate-y-1' : 'border-line'
              }`}
            >
              <div aria-hidden="true" className="relative h-32 overflow-hidden rounded-xl bg-band">
                <Scene index={i} active={lit(i)} reduce={reduce} />
              </div>
              <p className={`${figures} mt-4 text-[0.75rem] text-pine`}>Paso {String(i + 1).padStart(2, '0')}</p>
              <h3 className="mt-1 text-[1.125rem] font-semibold tracking-[-0.015em]">{item.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{item.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Scene({ index, active, reduce }: { index: number; active: boolean; reduce: boolean }) {
  if (index === 0) return <WizardScene active={active} reduce={reduce} />;
  if (index === 1) return <TeamScene active={active} reduce={reduce} />;
  if (index === 2) return <ChargeScene active={active} reduce={reduce} />;
  return <NoticeScene active={active} reduce={reduce} />;
}

/** Un paso que aparece con un pequeño rebote cuando la tarjeta se enciende. */
function Pop({ show, delay = 0, className, children }: { show: boolean; delay?: number; className?: string; children: ReactNode }) {
  return (
    <m.div
      className={className}
      initial={false}
      animate={show ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.9, y: 8 }}
      transition={{ type: 'spring', stiffness: 380, damping: 26, delay: show ? delay : 0 }}
    >
      {children}
    </m.div>
  );
}

/** Paso 1: el asistente de tres pasos se completa y la API key queda validada. */
function WizardScene({ active, reduce }: { active: boolean; reduce: boolean }) {
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!active || reduce) return;
    if (done >= 3) return;
    const t = window.setTimeout(() => setDone((d) => d + 1), done === 0 ? 350 : 450);
    return () => window.clearTimeout(t);
  }, [active, reduce, done]);
  const filled = reduce ? 3 : active ? done : 0;

  return (
    <div className="absolute inset-0 grid content-center gap-3 px-5">
      <div className="flex items-center gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-1 items-center gap-2">
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full text-[0.625rem] font-semibold transition-colors duration-300 ${
                i < filled ? 'bg-pine text-paper' : 'bg-card text-muted ring-1 ring-line'
              }`}
            >
              {i < filled ? <CheckIcon size={11} /> : i + 1}
            </span>
            {i < 2 && (
              <span className="h-0.5 flex-1 overflow-hidden rounded-full bg-line">
                <m.span
                  className="block h-full origin-left bg-pine"
                  initial={false}
                  animate={{ scaleX: i < filled - 1 || filled === 3 ? 1 : 0 }}
                  transition={{ duration: 0.35, ease: ease.out }}
                />
              </span>
            )}
          </div>
        ))}
      </div>
      <Pop show={filled === 3} delay={0.15} className="flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[0.75rem] shadow-sm">
        <span className="grid size-4 place-items-center rounded-full bg-pine-soft text-pine">
          <CheckIcon size={10} />
        </span>
        <span className="font-semibold">API key de pey validada</span>
      </Pop>
    </div>
  );
}

/** Paso 2: llegan los vendedores y sale la invitación. */
function TeamScene({ active, reduce }: { active: boolean; reduce: boolean }) {
  const show = reduce || active;
  const people = [
    { initials: 'AR', name: 'Ana', role: 'Admin', tone: 'bg-pine text-paper' },
    { initials: 'LH', name: 'Luis', role: 'Vendedor', tone: 'bg-[#dff1e8] text-pine' },
    { initials: 'KM', name: 'Karla', role: 'Vendedora', tone: 'bg-[#fdf3dc] text-[#8a5a00]' },
  ];
  return (
    <div className="absolute inset-0 grid content-center gap-2.5 px-5">
      <div className="flex -space-x-2">
        {people.map((p, i) => (
          <Pop key={p.initials} show={show} delay={0.1 + i * 0.14}>
            <span className={`grid size-9 place-items-center rounded-full text-[0.6875rem] font-semibold ring-2 ring-band ${p.tone}`}>{p.initials}</span>
          </Pop>
        ))}
        <Pop show={show} delay={0.55}>
          <span className="grid size-9 place-items-center rounded-full border border-dashed border-pine/50 bg-card text-[1rem] text-pine ring-2 ring-band">+</span>
        </Pop>
      </div>
      <Pop show={show} delay={0.7} className="flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-2 text-[0.75rem] shadow-sm">
        <span className="whitespace-nowrap font-semibold">Invitación enviada</span>
        <span className={`${figures} whitespace-nowrap text-muted`}>7 días</span>
      </Pop>
    </div>
  );
}

/** Paso 3: se escribe el monto y se elige cómo cobrar. */
function ChargeScene({ active, reduce }: { active: boolean; reduce: boolean }) {
  const full = '$150.00';
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (!active || reduce || typed >= full.length) return;
    const t = window.setTimeout(() => setTyped((n) => n + 1), typed === 0 ? 300 : 90);
    return () => window.clearTimeout(t);
  }, [active, reduce, typed]);
  const count = reduce ? full.length : active ? typed : 0;
  const ready = count >= full.length;

  return (
    <div className="absolute inset-0 grid content-center gap-2.5 px-5">
      <div className="rounded-lg bg-card px-3 py-2 shadow-sm">
        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-muted">Corte de pelo</p>
        <p className={`${figures} mt-0.5 h-6 text-[1.125rem] font-medium`}>
          {full.slice(0, count)}
          {!ready && <span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-ink align-middle" />}
        </p>
      </div>
      <div className="flex gap-1.5">
        {['Push', 'QR', 'Liga'].map((label, i) => (
          <Pop key={label} show={ready} delay={0.08 + i * 0.08} className="flex-1">
            <span
              className={`block rounded-full py-1 text-center text-[0.6875rem] font-semibold ${
                i === 0 ? 'bg-pine text-paper' : 'bg-card text-muted ring-1 ring-line'
              }`}
            >
              {label}
            </span>
          </Pop>
        ))}
      </div>
    </div>
  );
}

/** Paso 4: llega el aviso de pago, como notificación. */
function NoticeScene({ active, reduce }: { active: boolean; reduce: boolean }) {
  const show = reduce || active;
  return (
    <div className="absolute inset-0 grid content-center px-4">
      <AnimatePresence initial={false}>
        {show && (
          <m.div
            key="toast"
            className="rounded-xl bg-card p-3 shadow-[0_14px_30px_-18px_rgb(15_36_29/0.5)]"
            initial={reduce ? false : { opacity: 0, y: -28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24, delay: 0.2 }}
          >
            <div className="flex items-center gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-pine text-paper">
                <CheckIcon size={14} />
              </span>
              <div className="min-w-0">
                <p className="text-[0.75rem] font-semibold">Pago recibido</p>
                <p className={`${figures} truncate text-[0.6875rem] text-muted`}>$165.00 · CODI20261203…</p>
              </div>
            </div>
            <m.div
              className="mt-2.5 flex items-center justify-between rounded-md bg-pine-soft px-2 py-1 text-[0.6875rem] text-pine"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.75, duration: 0.4 }}
            >
              <span>Código de factura</span>
              <span className={`${figures} font-semibold`}>H3TZ8PWD</span>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
