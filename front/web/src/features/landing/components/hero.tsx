import type { CSSProperties } from 'react';
import Link from 'next/link';
import { LogoMark } from '@/shared/ui/logo';
import { chat, hero, routes, type ChatMessage } from '../content';
import { ghostButton, lede, primaryButton, wrap } from '../styles';
import { RichText } from './rich-text';

/** Cuánto tarda Cóbrale "escribiendo" antes de cada respuesta, en segundos. */
const TYPING = 0.8;

/**
 * Cuándo aparece cada mensaje del chat, en segundos. Se lee como una conversación: el
 * vendedor escribe, Cóbrale "escribe" y responde, y el aviso de pagado llega tras una pausa.
 */
function chatTimeline(messages: ChatMessage[]) {
  let t = 0.3;
  return messages.map((message, index) => {
    const typing = message.from === 'bot';
    const at = typing ? t + TYPING : t;
    const next = messages[index + 1];
    t = at + (message.from === 'seller' ? 0.5 : next?.paid ? 1.4 : 1.1);
    return { at, typingAt: typing ? at - TYPING : null };
  });
}

/** Los tres puntos de "escribiendo…": ocupan el lugar del mensaje que viene. */
function Typing({ at }: { at: number }) {
  return (
    <span
      aria-hidden="true"
      className="chat-typing absolute left-0 top-0 flex gap-1 rounded-[14px] rounded-bl-[4px] border border-line bg-paper px-3 py-3"
      style={{ animationDelay: `${at}s`, '--typing': `${TYPING}s` } as CSSProperties}
    >
      <i className="size-1.5 rounded-full bg-muted" />
      <i className="size-1.5 rounded-full bg-muted" />
      <i className="size-1.5 rounded-full bg-muted" />
    </span>
  );
}

function Message({ message, at, typingAt }: { message: ChatMessage; at: number; typingAt: number | null }) {
  const time = <span className="mt-1 block text-right font-tech text-[0.7rem] text-muted">{message.time}</span>;

  if (message.from === 'seller') {
    return (
      <div
        className="chat-msg chat-out max-w-[85%] justify-self-end rounded-[14px] rounded-br-[4px] bg-bubble px-3 py-2"
        style={{ animationDelay: `${at}s` }}
      >
        <RichText text={message.text} />
        {time}
      </div>
    );
  }

  return (
    <div className="relative max-w-[85%] justify-self-start">
      {typingAt === null ? null : <Typing at={typingAt} />}
      {message.paid ? (
        <div
          className="chat-msg chat-paid rounded-[14px] rounded-bl-[4px] border border-paid/40 bg-paper px-3 py-2"
          style={{ animationDelay: `${at}s, ${at + 0.3}s` }}
        >
          <strong className="text-paid">
            <span aria-hidden="true">✅ </span>Pagado
          </strong>{' '}
          · <span className="font-tech">{message.paid.amount}</span>
          <span className="mt-1 block break-all font-tech text-[0.78rem] text-muted">
            Clave de rastreo: {message.paid.trackingKey}
          </span>
          {time}
        </div>
      ) : (
        <div
          className="chat-msg rounded-[14px] rounded-bl-[4px] border border-line bg-paper px-3 py-2"
          style={{ animationDelay: `${at}s` }}
        >
          <RichText text={message.text} />
          {time}
        </div>
      )}
    </div>
  );
}

/**
 * Portada: el mensaje principal y un chat de ejemplo que se reproduce como conversación.
 * En celular el chat va justo después de los botones (es la mejor prueba del producto);
 * en escritorio, a la derecha.
 */
export function Hero() {
  const timeline = chatTimeline(chat);
  return (
    <section id="inicio">
      <div
        className={`${wrap} grid gap-y-6 pb-14 pt-10 md:pb-20 md:pt-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-12`}
      >
        <div className="grid min-w-0 gap-6 lg:col-start-1">
          <h1 className="font-display text-[clamp(2.75rem,7vw,5.25rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-balance">
            {hero.titleStart} <span className="marker">{hero.titleMark}</span> {hero.titleEnd}
          </h1>
          <p className={lede}>{hero.lede}</p>
        </div>

        <div className="grid min-w-0 gap-4 lg:col-start-1">
          <div className="flex flex-wrap gap-3">
            <Link href={routes.register} className={primaryButton}>
              Registrar mi negocio
            </Link>
            <Link href={routes.demo} className={ghostButton}>
              Probar la demo
            </Link>
          </div>
          <p className="text-sm text-muted">{hero.demoNote}</p>
        </div>

        <figure
          aria-label="Ejemplo de un cobro por WhatsApp"
          className="my-4 w-full min-w-0 max-w-[25rem] overflow-hidden rounded-[22px] border border-line bg-card shadow-[0_30px_60px_-30px_rgb(15_36_29/0.35)] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:my-0 lg:self-center lg:justify-self-end"
        >
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <LogoMark size={36} />
            <div>
              <b className="block text-[0.95rem]">Cóbrale</b>
              <small className="text-[0.8rem] text-muted">en línea</small>
            </div>
          </div>
          <div className="grid gap-2 p-4 text-[0.9375rem] leading-snug">
            {chat.map((message, index) => (
              <Message key={index} message={message} {...timeline[index]} />
            ))}
          </div>
          <figcaption className="px-4 pb-3 text-xs text-muted">Conversación de ejemplo.</figcaption>
        </figure>

        <ul className="flex flex-wrap content-start gap-x-6 gap-y-2 text-[0.9375rem] text-muted lg:col-start-1">
          {hero.facts.map((fact) => (
            <li key={fact} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2 rounded-full bg-lime-dot ring-2 ring-pine" />
              {fact}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
