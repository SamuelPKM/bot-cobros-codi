'use client';

import { AnimatePresence, m, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { methods } from '../content';
import { ease } from '../motion';
import { figures } from '../ui';
import { ArrowRightIcon } from './icons';
import { PhoneFrame } from './phone-frame';
import { AppScreen, Shot, shots } from './shot';
import { TIPS_ENABLED } from '@/shared/config/features';

/**
 * Plan A, B y C sobre la pantalla real de "Nuevo cobro": un anillo se pasa de la opción push
 * a QR y a liga, y a un lado sale lo que ve el negocio con esa forma de cobro. Avanza solo
 * mientras está a la vista, hasta que alguien elige una; con movimiento reducido, no avanza.
 */
const plans = [
  { id: 'push', plan: 'Plan A', label: 'Al celular', ...methods.push, row: { top: 478, bottom: 707 } },
  { id: 'qr', plan: 'Plan B', label: 'QR', ...methods.qr, row: { top: 733, bottom: 957 } },
  { id: 'liga', plan: 'Plan C', label: 'Liga de pago', ...methods.link, row: { top: 983, bottom: 1206 } },
] as const;

/** Pixeles de la captura → cqw del celular (la captura empieza bajo la barra de estado de 12cqw). */
const y = (px: number) => `${(12 + px / 11.7).toFixed(3)}cqw`;
const x = (px: number) => `${(px / 11.7).toFixed(3)}cqw`;

const phoneSizes = '(min-width: 1024px) 290px, 62vw';

function Detail({ id }: { id: (typeof plans)[number]['id'] }) {
  if (id === 'push') {
    if (!TIPS_ENABLED) return <PushCardWithoutTip />;
    return (
      <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_0_0_1px_rgb(15_36_29/0.08)]">
        <Shot shot={shots.appNuevoCobro} crop={{ x: 0, y: 2135, width: 1170, height: 397 }} sizes="260px" />
      </div>
    );
  }
  if (id === 'qr') {
    return (
      <div className="overflow-hidden rounded-[18px] bg-[#fafafa] p-2 shadow-[0_0_0_1px_rgb(15_36_29/0.08)]">
        <Shot shot={shots.appCobroQr} crop={{ x: 48, y: 1328, width: 1074, height: 1126 }} sizes="260px" />
      </div>
    );
  }
  return (
    <div className="bg-[#fffdf7] px-5 py-5 text-[#16181a] [mask:radial-gradient(circle_at_7px_0,transparent_5px,#000_5.5px)_0_0/14px_51%_repeat-x,radial-gradient(circle_at_7px_100%,transparent_5px,#000_5.5px)_0_100%/14px_51%_repeat-x]">
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[#5d6268]">Liga de pago</p>
      <p className={`${figures} mt-3 text-[1.875rem] font-medium leading-none tracking-[-0.03em]`}>
        {TIPS_ENABLED ? '$165.00' : '$150.00'}
      </p>
      <p className="mt-1 text-[0.8125rem] text-[#5d6268]">{TIPS_ENABLED ? 'Corte de pelo · con propina' : 'Corte de pelo'}</p>
      <dl className="mt-4 grid gap-1.5 border-t border-dashed border-[#d6d3c8] pt-3 text-[0.75rem]">
        <div className="flex justify-between gap-3">
          <dt className="text-[#5d6268]">Paga con</dt>
          <dd>CoDi o tarjeta</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#5d6268]">Vence en</dt>
          <dd className={figures}>24 horas</dd>
        </div>
      </dl>
    </div>
  );
}

export function MethodsSwitcher() {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const visible = useInView(ref, { margin: '-20% 0px' });
  const reduce = useReducedMotion() ?? false;
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState(false);

  useEffect(() => {
    if (reduce || chosen || !visible) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % plans.length), 3800);
    return () => window.clearTimeout(timer);
  }, [active, chosen, visible, reduce]);

  const choose = (i: number) => {
    setChosen(true);
    setActive(i);
  };

  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next = active;
    if (event.key in keys) next = (active + keys[event.key] + plans.length) % plans.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = plans.length - 1;
    else return;
    event.preventDefault();
    choose(next);
    tabRefs.current[next]?.focus();
  };

  const plan = plans[active];

  return (
    <div ref={ref} className="grid items-center gap-x-10 gap-y-14 lg:grid-cols-12">
      <div role="tablist" aria-label="Formas de cobro" aria-orientation="vertical" className="grid gap-2 lg:col-span-5">
        {plans.map((p, i) => {
          const on = i === active;
          return (
            <button
              key={p.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${p.id}`}
              aria-selected={on}
              aria-controls={`${id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={onKey}
              className={`group relative isolate rounded-[20px] px-5 py-4 text-left transition-[background-color,box-shadow,transform] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
                on ? '' : 'hover:translate-x-1 hover:bg-pine-soft hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--l-pine)_35%,transparent)] active:scale-[0.99]'
              }`}
            >
              {on && (
                <m.span
                  layoutId="plan-active"
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-[20px] bg-card shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--l-pine)_55%,transparent),0_18px_30px_-24px_rgb(15_36_29/0.35)]"
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                />
              )}
              <span className="flex items-baseline gap-3">
                <span className={`${figures} shrink-0 whitespace-nowrap text-[0.8125rem] text-pine`}>{p.plan}</span>
                <span className={`text-[1.25rem] font-semibold tracking-[-0.02em] transition-colors ${on ? '' : 'group-hover:text-pine'}`}>{p.title}</span>
                {!on && (
                  <span
                    aria-hidden="true"
                    className="ml-auto self-center text-pine opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0.5 group-hover:opacity-100"
                  >
                    <ArrowRightIcon className="size-4" />
                  </span>
                )}
              </span>
              <AnimatePresence initial={false}>
                {on && (
                  <m.span
                    className="block overflow-hidden"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: ease.out }}
                  >
                    <span className="block pt-2 text-muted">{p.text}</span>
                  </m.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${plan.id}`}
        className="relative mx-auto w-full max-w-[34rem] lg:col-span-7 lg:max-w-none"
      >
        <div className="relative w-[min(62vw,16rem)] sm:w-[17rem] lg:ml-[8%] lg:w-[18rem]">
          <PhoneFrame
            label={
              TIPS_ENABLED
                ? `Pantalla de nuevo cobro en la app de Cóbrale: $150 con propina del 10 %, total $165.00. Opción elegida: ${plan.label}.`
                : `Pantalla de nuevo cobro en la app de Cóbrale: $150 por corte de pelo. Opción elegida: ${plan.label}.`
            }
          >
            <AppScreen shot={shots.appNuevoCobro} sizes={phoneSizes} />
            {!TIPS_ENABLED && <ScreenWithoutTip />}
            <m.span
              aria-hidden="true"
              className="pointer-events-none absolute rounded-[3.2cqw] ring-[0.9cqw] ring-pine shadow-[0_0_0_2.4cqw_rgb(4_120_87/0.12)]"
              style={{ left: x(40), width: x(1090) }}
              initial={false}
              animate={{ top: y(plan.row.top - 8), height: x(plan.row.bottom - plan.row.top + 16) }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            />
          </PhoneFrame>
        </div>

        {/* Lo que ve el negocio con esa forma de cobro: la tarjeta cambia con el plan. */}
        <div className="absolute -right-2 bottom-[8%] w-[min(52vw,15rem)] sm:right-0 lg:right-[4%] lg:w-[16.5rem]">
          <AnimatePresence mode="popLayout" initial={false}>
            <m.div
              key={plan.id}
              className="drop-shadow-[0_26px_32px_rgb(15_36_29/0.22)]"
              initial={{ opacity: 0, x: 40, rotate: 6 }}
              animate={{ opacity: 1, x: 0, rotate: plan.id === 'liga' ? -3 : 2 }}
              exit={{ opacity: 0, x: -30, rotate: -4, transition: { duration: 0.25 } }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              <Detail id={plan.id} />
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/**
 * Mientras la web no ofrece propina (TIPS_ENABLED), la captura de la app se
 * tapa desde "Propina" hasta abajo con lo mismo sin propina: el concepto, el
 * total de $150.00 y el botón. Coordenadas en pixeles de la captura (x(), y()).
 */
function ScreenWithoutTip() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#fafafa]" style={{ top: y(1580) }}>
      <div className="absolute text-[#16181a]" style={{ left: x(50), top: x(20), fontSize: x(40) }}>
        Concepto (opcional)
      </div>
      <div
        className="absolute rounded-[2.2cqw] border-[0.25cqw] border-[#d4d4d8] bg-white text-[#16181a]"
        style={{ left: x(50), right: x(50), top: x(85), height: x(142), paddingLeft: x(38), fontSize: x(44), lineHeight: x(137) }}
      >
        Corte de pelo
      </div>
      <div className="absolute inset-x-0 bottom-0 border-t-[0.2cqw] border-[#e4e4e7] bg-white" style={{ height: x(400) }}>
        <div className="absolute font-semibold text-[#16181a]" style={{ left: x(50), top: x(55), fontSize: x(46) }}>
          Total a cobrar: $150.00
        </div>
        <div
          className="absolute flex items-center justify-center rounded-[2.4cqw] bg-[#059669] font-semibold text-white"
          style={{ left: x(50), right: x(50), bottom: x(50), height: x(155), fontSize: x(46) }}
        >
          Cobrar $150.00 por push
        </div>
      </div>
    </div>
  );
}

/** La tarjeta del push sin propina: lo que se cobra y a quién le llega. */
function PushCardWithoutTip() {
  return (
    <div className="rounded-[18px] bg-white px-5 py-5 text-[#16181a] shadow-[0_0_0_1px_rgb(15_36_29/0.08)]">
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[#5d6268]">Push al celular</p>
      <p className={`${figures} mt-3 text-[1.875rem] font-medium leading-none tracking-[-0.03em]`}>$150.00</p>
      <p className="mt-1 text-[0.8125rem] text-[#5d6268]">Corte de pelo</p>
      <dl className="mt-4 grid gap-1.5 border-t border-[#eceae3] pt-3 text-[0.75rem]">
        <div className="flex justify-between gap-3">
          <dt className="text-[#5d6268]">Le llega a</dt>
          <dd className={figures}>55 1234 5678</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#5d6268]">Acepta en</dt>
          <dd>la app de su banco</dd>
        </div>
      </dl>
    </div>
  );
}
