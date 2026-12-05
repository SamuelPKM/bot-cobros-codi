'use client';

import { m, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef } from 'react';

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  // 0.4 de opacidad mínima: el título grande sigue pasando 3:1 de contraste aunque esté apagado.
  const opacity = useTransform(progress, range, [0.4, 1]);
  return (
    <m.span style={{ opacity }} className="inline-block">
      {word}
    </m.span>
  );
}

/**
 * Un título que se enciende palabra por palabra al bajar. Las palabras siguen siendo texto
 * normal del h2 (con sus espacios); con movimiento reducido el navegador las ve igual, solo
 * cambia la opacidad.
 */
export function ScrollWords({ text, id, className }: { text: string; id: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 45%'] });
  const words = text.split(' ');
  return (
    <h2 ref={ref} id={id} className={className}>
      {words.map((word, i) => (
        <span key={i}>
          <Word word={word} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </h2>
  );
}
