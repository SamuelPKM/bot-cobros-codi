'use client';

import { m, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ease } from '../motion';
import { ChatShot, chatMessages, chatShot } from './chat-shot';
import { PhoneFrame } from './phone-frame';
import { ReceiptTicket } from './receipt-ticket';

/**
 * El celular de la portada: el chat real con el bot se escribe solo (cobra → confirmación →
 * sí → enviado → Pagado) y, al llegar "Pagado", sale el comprobante. Se repite mientras está
 * a la vista; con movimiento reducido se ve completo y quieto.
 */
const timeline: { shown: number; typing?: boolean; ms: number }[] = [
  { shown: 0, ms: 700 },
  { shown: 1, ms: 900 },
  { shown: 1, typing: true, ms: 900 },
  { shown: 2, ms: 1500 },
  { shown: 3, ms: 800 },
  { shown: 3, typing: true, ms: 900 },
  { shown: 4, ms: 1800 },
  { shown: 4, typing: true, ms: 1200 },
  { shown: 5, ms: 5200 },
];

export function HeroPhone() {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: '-10% 0px' });
  const reduce = useReducedMotion() ?? false;
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (reduce || !visible) return;
    const timer = window.setTimeout(() => setFrame((f) => (f + 1) % timeline.length), timeline[frame].ms);
    return () => window.clearTimeout(timer);
  }, [frame, visible, reduce]);

  const step = reduce ? { shown: chatMessages, typing: false } : timeline[frame];
  const paid = step.shown >= chatMessages;

  return (
    <div ref={ref} className="relative mx-auto w-[min(78vw,19rem)] lg:w-[21rem] xl:w-[22.5rem]">
      <div aria-hidden="true" className="absolute -inset-x-16 -inset-y-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(4_120_87/0.16),transparent)]" />
      <PhoneFrame label={chatShot.transcript}>
        <ChatShot shown={step.shown} typing={step.typing} sizes="(min-width: 1280px) 360px, (min-width: 1024px) 336px, 78vw" priority />
      </PhoneFrame>
      {/* El comprobante sale por debajo del celular, como de una impresora: se desenrolla hacia abajo. */}
      <div className="absolute -left-4 top-[91%] z-10 -rotate-[4deg] drop-shadow-[0_22px_28px_rgb(15_36_29/0.24)] sm:-left-14 lg:-left-20">
        <m.div
          initial={false}
          animate={paid ? { clipPath: 'inset(0 0 0% 0)', y: 0, opacity: 1 } : { clipPath: 'inset(0 0 100% 0)', y: -16, opacity: 0 }}
          transition={{ duration: paid ? 0.9 : 0.3, ease: ease.out, delay: paid ? 0.5 : 0 }}
        >
          <ReceiptTicket />
        </m.div>
      </div>
    </div>
  );
}
