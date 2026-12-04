import { audience } from '../content';
import { container, figures, h2, lede, sectionY } from '../ui';
import { MaskedLines, Reveal, RevealGroup, RevealItem } from './reveal';

/**
 * Control de transferencias: por qué dejar de revisar el banco a mano, con tres oficios
 * como renglones de un libro de caja, con su monto y su momento de cobro. (El camino de un
 * cobro ya lo cuenta "La vida de un cobro", justo arriba.)
 */
export function Audience() {
  return (
    <section id="para-quien" aria-labelledby="para-quien-h" className={`${sectionY} border-t border-line`}>
      <div className={container}>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <MaskedLines id="para-quien-h" className={`${h2} lg:col-span-7`} lines={['Deja de revisar', 'transferencias a mano']} />
          <Reveal className="lg:col-span-5">
            <p className={lede}>{audience.lede}</p>
          </Reveal>
        </div>

        <RevealGroup as="ul" className="mt-14 border-t border-line md:mt-20" gap={0.1}>
          {audience.trades.map((item) => (
            <RevealItem
              as="li"
              key={item.trade}
              className="group grid gap-x-8 gap-y-2 border-b border-line py-7 transition-colors duration-300 md:grid-cols-12 md:items-baseline md:py-9"
            >
              <span className="text-[0.9375rem] font-semibold md:col-span-3">{item.trade}</span>
              <span
                className={`${figures} text-[2.5rem] leading-none text-ink transition-colors duration-300 group-hover:text-pine md:col-span-4 md:text-[3.25rem]`}
              >
                {item.amount}
              </span>
              <p className="max-w-[30rem] text-muted md:col-span-5">{item.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
