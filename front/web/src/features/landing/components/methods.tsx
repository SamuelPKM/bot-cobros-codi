import { methods } from '../content';
import { container, lede } from '../ui';
import { MethodsSwitcher } from './methods-switcher';
import { MaskedLines, Reveal } from './reveal';

/**
 * Formas de cobro: el mismo cobro como push, QR o liga (plan A, B y C), sobre la pantalla
 * real de "Nuevo cobro" de la app. Dos columnas desiguales: los planes a la izquierda y el
 * celular a la derecha.
 */
export function Methods() {
  return (
    <section id="cobros" aria-labelledby="cobros-h" className="bg-band py-20 md:py-24 lg:py-28">
      <div className={container}>
        <div className="max-w-[44rem]">
          <MaskedLines
            id="cobros-h"
            className="font-brand text-[clamp(2.25rem,4.6vw,3.875rem)] font-semibold leading-[1.02] tracking-[-0.04em]"
            lines={['Un cobro,', 'tres formas de pagarlo']}
          />
          <Reveal className="mt-5">
            <p className={lede}>{methods.titleMuted}</p>
          </Reveal>
        </div>
        <div className="mt-12 lg:mt-14">
          <MethodsSwitcher />
        </div>
      </div>
    </section>
  );
}
