import Link from 'next/link';
import { LogoMark } from '@/shared/ui/logo';
import { chat, hero, routes, type ChatMessage } from '../content';
import { eyebrow, ghostButton, lede, primaryButton, wrap } from '../styles';
import { RichText } from './rich-text';

function Message({ message, index }: { message: ChatMessage; index: number }) {
  const fromSeller = message.from === 'seller';
  const style = { animationDelay: `${0.1 + index * 0.42}s` };
  const time = <span className="mt-1 block text-right font-tech text-[0.7rem] text-muted">{message.time}</span>;

  if (message.paid) {
    return (
      <div
        className="chat-msg max-w-[85%] justify-self-start rounded-[14px] rounded-bl-[4px] border border-paid/40 bg-paper px-3 py-2"
        style={style}
      >
        <strong className="text-paid">✅ Pagado</strong> · <span className="font-tech">{message.paid.amount}</span>
        <span className="mt-1 block break-all font-tech text-[0.78rem] text-muted">
          Clave de rastreo: {message.paid.trackingKey}
        </span>
        {time}
      </div>
    );
  }

  return (
    <div
      className={`chat-msg max-w-[85%] rounded-[14px] px-3 py-2 ${
        fromSeller
          ? 'justify-self-end rounded-br-[4px] bg-bubble'
          : 'justify-self-start rounded-bl-[4px] border border-line bg-paper'
      }`}
      style={style}
    >
      <RichText text={message.text} />
      {time}
    </div>
  );
}

/** Portada: el mensaje principal y un chat de ejemplo con un cobro de principio a fin. */
export function Hero() {
  return (
    <section id="inicio">
      <div
        className={`${wrap} grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]`}
      >
        <div className="grid min-w-0 gap-6">
          <p className={eyebrow}>{hero.eyebrow}</p>
          <h1 className="font-display text-[clamp(2.75rem,7vw,5.25rem)] font-extrabold leading-[0.95] tracking-[-0.045em] text-balance">
            {hero.titleStart} <span className="marker">{hero.titleMark}</span> {hero.titleEnd}
          </h1>
          <p className={lede}>{hero.lede}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={routes.register} className={primaryButton}>
              Registrar mi negocio
            </Link>
            <Link href={routes.demo} className={ghostButton}>
              Probar la demo
            </Link>
          </div>
          <p className="-mt-2 text-sm text-muted">{hero.demoNote}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem] text-muted">
            {hero.facts.map((fact) => (
              <li key={fact} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2 rounded-full bg-lime-dot ring-2 ring-pine" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <figure
          aria-label="Ejemplo de un cobro por WhatsApp"
          className="w-full min-w-0 max-w-[25rem] overflow-hidden rounded-[22px] border border-line bg-card shadow-[0_30px_60px_-30px_rgb(15_36_29/0.35)] lg:justify-self-end"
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
              <Message key={index} message={message} index={index} />
            ))}
          </div>
          <figcaption className="px-4 pb-3 text-xs text-muted">Conversación de ejemplo.</figcaption>
        </figure>
      </div>
    </section>
  );
}
