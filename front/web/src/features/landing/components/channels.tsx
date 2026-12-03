import { channels } from '../content';
import { card, h3, iconBox, wrap } from '../styles';
import { ChannelGlyph, CheckIcon } from './icons';
import { SectionHead } from './section-head';

/**
 * App, web y WhatsApp. WhatsApp va al frente (es lo que nadie más tiene); la app y el
 * panel van al lado, como lista, para no repetir tres tarjetas iguales.
 */
export function Channels() {
  const [whatsapp, ...others] = channels.items;
  return (
    <section id="canales" className="py-14 md:py-24">
      <div className={wrap}>
        <SectionHead title={channels.title} lede={channels.lede} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14">
          <article className={`${card} grid content-start gap-4 self-start p-6 shadow-[0_24px_50px_-36px_rgb(15_36_29/0.35)] md:p-8`}>
            <div className="flex items-center gap-3">
              <span className={iconBox}>
                <ChannelGlyph icon={whatsapp.icon} />
              </span>
              <h3 className={h3}>{whatsapp.title}</h3>
            </div>
            <p className="max-w-[34rem] text-muted">{whatsapp.text}</p>
            {'commands' in whatsapp && whatsapp.commands ? (
              <ul className="mt-2 grid overflow-hidden rounded-xl border border-line text-[0.9375rem]">
                {whatsapp.commands.map((command) => (
                  <li
                    key={command.command}
                    className="grid gap-1 border-b border-line bg-paper px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:items-center sm:gap-4"
                  >
                    <code className="min-w-0 font-tech text-[0.875rem] font-semibold text-pine [overflow-wrap:anywhere]">
                      {command.command}
                    </code>
                    <span className="text-muted">{command.meaning}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </article>

          <div className="grid content-start gap-10">
            {others.map((item) => (
              <article key={item.title} className="grid min-w-0 content-start gap-3 border-t border-line pt-6">
                <div className="flex items-center gap-3">
                  <span className="text-pine">
                    <ChannelGlyph icon={item.icon} />
                  </span>
                  <h3 className={h3}>{item.title}</h3>
                </div>
                <p className="text-muted">{item.text}</p>
                {'points' in item && item.points ? (
                  <ul className="grid gap-1.5 text-[0.9375rem]">
                    {item.points.map((point) => (
                      <li key={point} className="grid grid-cols-[20px_minmax(0,1fr)] gap-2">
                        <span className="mt-0.5 text-pine">
                          <CheckIcon size={16} />
                        </span>
                        {point}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
