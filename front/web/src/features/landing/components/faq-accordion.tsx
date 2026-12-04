'use client';

import { AnimatePresence, m } from 'motion/react';
import { useId, useState, type ReactNode } from 'react';
import { duration, ease } from '../motion';
import { PlusIcon } from './icons';

interface Item {
  question: string;
  answer: ReactNode;
}

/**
 * Preguntas que abren y cierran con animación. La primera empieza abierta; se pueden tener
 * varias abiertas. Cada pregunta es un botón con aria-expanded y su respuesta es una región.
 */
export function FaqAccordion({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const baseId = useId();

  function toggle(i: number) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <ul className="border-t border-line">
      {items.map((item, i) => {
        const isOpen = open.has(i);
        const buttonId = `${baseId}-q-${i}`;
        const panelId = `${baseId}-a-${i}`;
        return (
          <li key={item.question} className="border-b border-line">
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(i)}
                className="group flex min-h-16 w-full items-center justify-between gap-6 py-6 text-left text-[1.125rem] font-semibold tracking-[-0.01em] transition-colors hover:text-pine md:text-[1.25rem]"
              >
                {item.question}
                <span
                  className={`grid size-10 flex-none place-items-center rounded-full border transition-[transform,background-color,border-color,color] duration-300 ease-out-soft motion-reduce:transition-none ${
                    isOpen ? 'rotate-45 border-pine bg-pine text-paper' : 'border-line text-ink group-hover:border-pine/50'
                  }`}
                >
                  <PlusIcon className="size-4" />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <m.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  key="answer"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ height: { duration: duration.base, ease: ease.inOut }, opacity: { duration: duration.fast } }}
                  className="overflow-hidden"
                >
                  <div className="max-w-[44rem] pb-7 pr-14 text-[1.0625rem] leading-relaxed text-muted">{item.answer}</div>
                </m.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
