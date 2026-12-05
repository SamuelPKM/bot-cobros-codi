'use client';

import Image from 'next/image';
import { AnimatePresence, m, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { chargeLife } from '../content';
import { ease } from '../motion';
import { figures } from '../ui';
import { BankScreen } from './bank-screen';
import { ChatShot, chatShot } from './chat-shot';
import { PhoneFrame } from './phone-frame';

const phoneSizes = '(min-width: 1024px) 300px, 46vw';

/** "Pagado" llega con su "escribiendo…" antes, cada vez que se entra a este paso. */
function PaidChat() {
  const [phase, setPhase] = useState(0); // 0 enviado, 1 escribiendo, 2 pagado
  useEffect(() => {
    const typing = window.setTimeout(() => setPhase(1), 450);
    const paid = window.setTimeout(() => setPhase(2), 1350);
    return () => {
      window.clearTimeout(typing);
      window.clearTimeout(paid);
    };
  }, []);
  return <ChatShot shown={phase === 2 ? 5 : 4} typing={phase === 1} highlight={4} sizes={phoneSizes} />;
}

const labels = [
  `Paso 1. ${chatShot.transcript}`,
  'Paso 2. Ilustración de la app de un banco: Barbería El Faro te cobra $150.00 por corte de pelo, vence en 6 minutos, con los botones Rechazar y Aceptar.',
  'Paso 3. La app del banco muestra Pago enviado: $150.00 a Barbería El Faro.',
  'Paso 4. En el chat de WhatsApp llega: Pagado, $150.00 al 55 1234 5678 por corte de pelo, con la clave de rastreo.',
  'Paso 5. El inicio del panel de Cóbrale en el celular: Barbería El Faro, cobrado hoy $3,058.00 en 9 cobros, y lo cobrado por día.',
];

/** La pantalla del celular en cada paso. El banco es el mismo en los pasos 2 y 3. */
function Screen({ index }: { index: number }) {
  const kind = index === 0 ? 'chat' : index <= 2 ? 'bank' : index === 3 ? 'paid' : 'panel';
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <m.div
        key={kind}
        className="absolute inset-0"
        initial={{ opacity: 0, y: '6%' }}
        animate={{ opacity: 1, y: '0%' }}
        exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.3 } }}
        transition={{ duration: 0.55, ease: ease.out }}
      >
        {kind === 'chat' && <ChatShot shown={4} sizes={phoneSizes} />}
        {kind === 'bank' && <BankScreen accepted={index === 2} />}
        {kind === 'paid' && <PaidChat />}
        {kind === 'panel' && (
          <Image
            src="/landing/panel-inicio-celular.png"
            width={1170}
            height={2532}
            sizes={phoneSizes}
            alt=""
            className="absolute inset-0 h-full w-full"
          />
        )}
      </m.div>
    </AnimatePresence>
  );
}

/**
 * La vida de un cobro: el celular se queda fijo mientras bajas y cada paso de la derecha
 * cambia su pantalla (el chat real, el banco del cliente, "Pagado" y el panel real). En el
 * celular de verdad, el teléfono se queda arriba y los pasos pasan debajo.
 */
export function ChargeLifeStory() {
  const listRef = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);
  const steps = chargeLife.steps;
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 55%', 'end 55%'] });
  const rail = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    setIndex(Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length))));
  });

  return (
    <div className="grid gap-x-10 lg:grid-cols-12">
      <div className="sticky top-16 z-10 -mx-5 self-start bg-linear-to-b from-band from-85% to-transparent px-5 pb-8 pt-4 lg:top-[max(6rem,calc(50vh-20rem))] lg:col-span-5 lg:mx-0 lg:bg-none lg:p-0">
        <div className="mx-auto w-[min(46vw,12.5rem)] lg:w-[18.5rem]">
          <PhoneFrame label={labels[index]}>
            <Screen index={index} />
          </PhoneFrame>
        </div>
      </div>

      <div className="relative lg:col-span-6 lg:col-start-7">
        {/* el avance: una línea que se llena al bajar */}
        <span aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-px bg-line" />
        <m.span aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-px origin-top bg-pine" style={{ scaleY: rail }} />
        <ol ref={listRef} className="pl-8 md:pl-12">
          {steps.map((step, i) => (
            <li
              key={step.title}
              aria-current={i === index ? 'step' : undefined}
              className="flex min-h-[40vh] flex-col justify-center py-8 lg:min-h-[52vh]"
            >
              <div className={`transition-opacity duration-500 ${i === index ? 'opacity-100' : 'opacity-75'}`}>
                <span className={`${figures} text-[0.9375rem] text-pine`}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-3 font-brand text-[clamp(1.5rem,2.6vw,2.125rem)] font-semibold leading-tight tracking-[-0.03em] text-balance">{step.title}</h3>
                <p className="mt-4 max-w-[28rem] text-[1.0625rem] leading-relaxed text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
