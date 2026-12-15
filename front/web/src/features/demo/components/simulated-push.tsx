'use client';

import { useState } from 'react';
import { formatMoney } from '@/shared/format/format';
import type { SimulatedPush as SimulatedPushData } from '../interfaces/demo.interface';

type Outcome = 'waiting' | 'accepted' | 'rejected';

/**
 * La solicitud de pago CoDi como la vería el cliente en la app de su banco.
 * Es solo una simulación de la demo: aceptar o rechazar no llama a nada y
 * no mueve dinero. La pantalla es clara en los dos temas, como en un celular de verdad
 * (los mismos colores fijos que el celular de la pantalla de entrada).
 */
export function SimulatedPush({ push }: { push: SimulatedPushData }) {
  const [outcome, setOutcome] = useState<Outcome>('waiting');

  return (
    <figure
      aria-label="Simulación de la solicitud de pago en el celular del cliente"
      className="mt-2 w-64 rounded-[1.9rem] bg-[#0c1411] p-2 shadow-xl shadow-black/30 ring-1 ring-white/10"
    >
      <div className="rounded-[1.5rem] bg-gradient-to-b from-[#f1f5f3] to-white p-4 text-[#0f241d]">
        <p className="flex items-center justify-between text-[10px] font-semibold text-[#55675f]">
          <span>Tu banco · {push.phoneMasked}</span>
          <span className="rounded-full bg-[#fdf3d7] px-1.5 py-0.5 text-[#a16207]">Simulación</span>
        </p>
        <p className="mt-2 text-sm font-semibold tracking-[-0.01em]">Solicitud de pago CoDi</p>
        <div className="mt-3 rounded-2xl bg-white p-3 shadow-md ring-1 ring-[#e2e9e5]">
          <p className="text-xs text-[#55675f]">{push.businessName} te cobra</p>
          <p className="font-figures text-2xl font-medium tracking-[-0.03em] tabular-nums">{formatMoney(push.amount)}</p>
          {push.concept && <p className="text-xs text-[#55675f]">{push.concept}</p>}

          {outcome === 'waiting' ? (
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setOutcome('rejected')}
                className="rounded-full bg-[#f1f5f3] py-2 text-[#55675f] transition hover:bg-[#e2e9e5]"
              >
                Rechazar
              </button>
              <button
                type="button"
                onClick={() => setOutcome('accepted')}
                className="rounded-full bg-[#047857] py-2 text-white transition hover:brightness-110"
              >
                Aceptar
              </button>
            </div>
          ) : (
            <p
              role="status"
              className={`mt-3 rounded-lg px-2 py-2 text-center text-xs font-semibold ${
                outcome === 'accepted' ? 'bg-[#e7f6ef] text-[#047857]' : 'bg-[#f1f5f3] text-[#55675f]'
              }`}
            >
              {outcome === 'accepted'
                ? `✅ Pagado (simulado): ${formatMoney(push.amount)}`
                : 'Rechazado (simulado)'}
            </p>
          )}
        </div>
        <figcaption className="mt-2 text-center text-[10px] text-[#8a9a93]">
          Demo: no se mandó nada a este celular ni se cobró.
        </figcaption>
      </div>
    </figure>
  );
}
