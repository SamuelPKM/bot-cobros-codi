'use client';

import { m, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { BrowserFrame } from './browser-frame';
import { PhoneFrame } from './phone-frame';
import { siteDomain } from '../content';
import { AppScreen, Shot, shots } from './shot';

/**
 * Los tres canales a lo ancho, con capturas reales: WhatsApp a la izquierda, el panel web al
 * centro y la app a la derecha. Al bajar, los dos celulares se acercan al panel hasta
 * tocarlo: es la misma cuenta. Con movimiento reducido se quedan en su lugar final.
 */
export function ChannelsStage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center 60%'] });
  const leftX = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-28%', '0%']);
  const rightX = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['28%', '0%']);
  const rotateL = useTransform(scrollYProgress, [0, 1], reduce ? [-4, -4] : [-10, -4]);
  const rotateR = useTransform(scrollYProgress, [0, 1], reduce ? [4, 4] : [10, 4]);

  return (
    <div ref={ref} className="relative mx-auto max-w-[68rem] px-[13%] pb-10 pt-6 md:px-[15%]">
      <BrowserFrame
        url={siteDomain}
        label="El inicio del panel web de Cóbrale: cobrado hoy, últimos 7 días, ticket promedio, cobrado por día, cómo te pagan, últimos cobros y el equipo de hoy."
      >
        <Shot shot={shots.panelInicio} sizes="(min-width: 1280px) 760px, 74vw" />
      </BrowserFrame>

      <m.div style={{ x: leftX, rotate: rotateL }} className="absolute bottom-0 left-0 w-[27%] max-w-[15rem]">
        <PhoneFrame label="WhatsApp con Cóbrale: el comando resumen contesta lo cobrado hoy, lo pendiente, lo vencido y el desglose por persona.">
          <Shot shot={shots.whatsappResumen} sizes="(min-width: 1024px) 240px, 27vw" className="absolute inset-0" />
        </PhoneFrame>
      </m.div>

      <m.div style={{ x: rightX, rotate: rotateR }} className="absolute bottom-0 right-0 w-[27%] max-w-[15rem]">
        <PhoneFrame label="El inicio de la app de Cóbrale para quien cobra en el negocio.">
          <AppScreen shot={shots.appInicio} sizes="(min-width: 1024px) 240px, 27vw" />
        </PhoneFrame>
      </m.div>
    </div>
  );
}
