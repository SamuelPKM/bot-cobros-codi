'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { SupportTopic } from '../interfaces/help.interface';
import type { AssistantOption, AssistantScript } from '../policies/assistant-script.policy';

const BACK: AssistantOption[] = [{ label: 'Volver al inicio', next: 'inicio' }];

type Turn = { from: 'bot'; node: string } | { from: 'you'; text: string };

/**
 * Asistente con botones (sin IA): muestra un paso del guion, la persona elige
 * una opción y el asistente contesta con el siguiente. Las opciones con enlace
 * llevan a la pantalla donde se hace el cambio.
 */
export function Assistant({
  script,
  onMailbox,
}: {
  script: AssistantScript;
  onMailbox: (topic: SupportTopic) => void;
}) {
  const [turns, setTurns] = useState<Turn[]>([{ from: 'bot', node: 'inicio' }]);
  const log = useRef<HTMLDivElement>(null);
  const current = turns.findLast((t) => t.from === 'bot') as { from: 'bot'; node: string };
  const options = script[current.node]?.options ?? script.inicio.options;

  useEffect(() => {
    // Que se vea la última respuesta (solo se mueve la conversación, no la página).
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns]);

  const choose = (option: AssistantOption) => {
    if ('next' in option) {
      setTurns((t) => [...t, { from: 'you', text: option.label }, { from: 'bot', node: option.next }]);
    } else if ('mailbox' in option) {
      setTurns((t) => [...t, { from: 'you', text: option.label }, { from: 'bot', node: 'buzon' }]);
      onMailbox(option.mailbox);
    }
  };

  return (
    <section
      id="asistente"
      aria-labelledby="assistant-title"
      className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200/80"
    >
      <header className="flex items-center gap-3 border-b border-zinc-100 px-5 py-4">
        <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-lg text-white">
          ?
        </span>
        <div>
          <h2 id="assistant-title" className="text-base font-semibold text-zinc-900">
            Asistente de Cóbrale
          </h2>
          <p className="text-xs text-zinc-500">Te guío paso a paso. Si no se resuelve, te paso con una persona.</p>
        </div>
      </header>
      <div ref={log} role="log" aria-live="polite" className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto px-5 py-4">
        {turns.map((turn, i) =>
          turn.from === 'you' ? (
            <p key={i} className="self-end rounded-2xl rounded-br-md bg-emerald-600 px-4 py-2 text-sm text-white">
              {turn.text}
            </p>
          ) : (
            <div key={i} className="flex max-w-[92%] flex-col gap-1.5 self-start">
              {(turn.node === 'buzon'
                ? ['Te abrí el buzón aquí al lado con el tema elegido. Cuéntanos qué pasó y te contesta una persona del equipo en «Tus mensajes».']
                : (script[turn.node]?.says ?? [])
              ).map((line, j) => (
                <p key={j} className="rounded-2xl rounded-bl-md bg-zinc-100 px-4 py-2 text-sm whitespace-pre-line text-zinc-800">
                  {line}
                </p>
              ))}
            </div>
          ),
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-zinc-100 px-5 py-4" role="group" aria-label="Opciones">
        {(current.node === 'buzon' ? BACK : options).map(
          (option) =>
            'href' in option ? (
              <Link
                key={option.label}
                href={option.href}
                className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
              >
                {option.label}
              </Link>
            ) : (
              <button
                key={option.label}
                type="button"
                onClick={() => choose(option)}
                className="rounded-full border border-emerald-600 px-4 py-2 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50"
              >
                {option.label}
              </button>
            ),
        )}
      </div>
    </section>
  );
}
