'use client';

import { AnimatePresence, m, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { duration, ease } from '../motion';
import { figures } from '../ui';
import { CheckIcon } from './icons';
import { TIPS_ENABLED } from '@/shared/config/features';

const code = 'H3TZ8PWD';
const fields = [
  { label: 'RFC', value: 'XAXX010101000' },
  { label: 'Régimen fiscal', value: 'Sin obligaciones fiscales' },
  { label: 'Uso del CFDI', value: 'Sin efectos fiscales' },
];

/**
 * La página de facturación del cliente (/facturar), llenándose sola cuando llega a la
 * pantalla: se escribe el código del cobro pagado (el mismo de la captura de la app), aparecen
 * los datos y sale la factura en PDF y XML. Una vez. Va dentro de un marco de navegador, que
 * lleva la descripción para lectores de pantalla.
 */
export function InvoiceDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: '-20% 0px' });
  const reduce = useReducedMotion() ?? false;
  const [typedRaw, setTyped] = useState(0);
  const [stageRaw, setStage] = useState(0); // 0 código, 1 datos, 2 timbrada
  // con movimiento reducido se ve la factura ya timbrada
  const typed = reduce ? code.length : typedRaw;
  const stage = reduce ? 2 : stageRaw;

  useEffect(() => {
    if (!seen || reduce) return;
    if (typedRaw < code.length) {
      const t = window.setTimeout(() => setTyped((n) => n + 1), 90);
      return () => window.clearTimeout(t);
    }
    if (stageRaw < 2) {
      const t = window.setTimeout(() => setStage((s) => s + 1), stageRaw === 0 ? 450 : 1500);
      return () => window.clearTimeout(t);
    }
  }, [seen, reduce, typedRaw, stageRaw]);

  return (
    <div ref={ref} className="bg-white text-[#16181a]">
      <div className="border-b border-black/[0.06] px-5 py-4 md:px-7">
        <span className="block text-[1.125rem] font-semibold tracking-[-0.02em]">Factura tu compra</span>
        <span className="block text-[0.8125rem] text-[#5d6268]">Escribe el código que te dio el negocio al pagar.</span>
      </div>
      <div className="grid gap-4 p-5 md:px-7" aria-hidden="true">
        <label className="grid gap-1.5 text-[0.75rem] text-[#5d6268]">
          Código de compra
          <span className={`${figures} flex h-12 items-center rounded-xl border border-[#047857]/40 bg-[#f6fbf8] px-3.5 text-[1.125rem] tracking-[0.12em] text-[#16181a]`}>
            {code.slice(0, typed)}
            {typed < code.length && !reduce && (
              <m.span className="ml-0.5 inline-block h-5 w-px bg-[#16181a]" animate={{ opacity: [1, 0] }} transition={{ duration: 0.6, repeat: Infinity }} />
            )}
          </span>
        </label>

        <m.div
          initial={false}
          animate={{ opacity: stage >= 1 ? 1 : 0.35 }}
          transition={{ duration: duration.base }}
          className="grid gap-2.5 text-[0.8125rem]"
        >
          <span className="text-[0.75rem] text-[#5d6268]">Barbería El Faro · corte de pelo · $150.00{TIPS_ENABLED ? ' sin propina' : ''}, pagado con CoDi</span>
          {fields.map((field, i) => (
            <span key={field.label} className="flex items-center justify-between gap-4 rounded-lg bg-black/[0.035] px-3 py-2.5">
              <span className="text-[#5d6268]">{field.label}</span>
              <m.span
                initial={false}
                animate={{ opacity: stage >= 1 ? 1 : 0, x: stage >= 1 ? 0 : 6 }}
                transition={{ duration: duration.base, ease: ease.out, delay: stage >= 1 ? i * 0.12 : 0 }}
                className={`font-medium ${i === 0 ? figures : ''}`}
              >
                {field.value}
              </m.span>
            </span>
          ))}
        </m.div>

        <div className="min-h-[4.25rem]">
          <AnimatePresence>
            {stage >= 2 && (
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: duration.base, ease: ease.out }}
                className="flex items-center gap-3 rounded-xl border border-[#047857]/25 bg-[#e7f6ef] p-3.5"
              >
                <span className="grid size-9 place-items-center rounded-full bg-[#047857] text-white">
                  <CheckIcon className="size-4" />
                </span>
                <span className="flex-1">
                  <span className="block text-[0.875rem] font-semibold text-[#064e3b]">Factura timbrada</span>
                  <span className="block text-[0.75rem] text-[#3f6b5a]">También llega a su correo</span>
                </span>
                <span className="flex gap-1.5">
                  {['PDF', 'XML'].map((f) => (
                    <span key={f} className={`${figures} rounded-md bg-white px-2 py-1 text-[0.6875rem] font-medium text-[#064e3b]`}>
                      {f}
                    </span>
                  ))}
                </span>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
