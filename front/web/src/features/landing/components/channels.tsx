import { channels } from '../content';
import { card, h3, iconBox, section, wrap } from '../styles';
import { ChannelGlyph } from './icons';
import { SectionHead } from './section-head';

/** App, web y WhatsApp: qué hace cada uno. */
export function Channels() {
  return (
    <section id="canales">
      <div className={`${wrap} ${section}`}>
        <SectionHead label={channels.eyebrow} title={channels.title} lede={channels.lede} />
        <div className="grid gap-4 lg:grid-cols-3">
          {channels.items.map((item) => (
            <article key={item.title} className={`${card} grid content-start gap-3 p-6`}>
              <span className={iconBox}>
                <ChannelGlyph icon={item.icon} />
              </span>
              <h3 className={h3}>{item.title}</h3>
              <p className="text-muted">{item.text}</p>
              <ul className="grid gap-2 text-[0.9375rem]">
                {'commands' in item && item.commands
                  ? item.commands.map((command) => (
                      <li key={command.command} className="flex flex-wrap items-baseline gap-2">
                        <code className="whitespace-nowrap rounded-md bg-pine-soft px-1.5 py-0.5 font-tech text-[0.85em]">
                          {command.command}
                        </code>
                        <span className="text-muted">{command.meaning}</span>
                      </li>
                    ))
                  : null}
                {'points' in item && item.points
                  ? item.points.map((point) => (
                      <li key={point} className="text-muted">
                        {point}
                      </li>
                    ))
                  : null}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
