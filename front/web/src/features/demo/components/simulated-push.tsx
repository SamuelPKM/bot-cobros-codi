'use client';

import { useState } from 'react';
import { formatMoney } from '@/shared/format/format';
import type { SimulatedPush as SimulatedPushData } from '../interfaces/demo.interface';

type Outcome = 'waiting' | 'accepted' | 'rejected';

/**
 * La solicitud de pago CoDi como la vería el cliente en la app de su banco.
 * Es solo una simulación de la demo: aceptar o rechazar no llama a nada y
 * no mueve dinero.
 */
export function SimulatedPush({ push }: { push: SimulatedPushData }) {
  const [outcome, setOutcome] = useState<Outcome>('waiting');

  return (
    <figure
      aria-label="Simulación de la solicitud de pago en el celular del cliente"
      className="mt-2 w-64 rounded-[1.75rem] bg-zinc-900 p-2 shadow-lg"
    >
      <div className="rounded-[1.4rem] bg-gradient-to-b from-zinc-100 to-white p-4 text-zinc-900">
        <p className="flex items-center justify-between text-[10px] font-semibold text-zinc-500">
          <span>Tu banco · {push.phoneMasked}</span>
          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-amber-800">Simulación</span>
        </p>
        <p className="mt-2 text-sm font-semibold">Solicitud de pago CoDi</p>
        <div className="mt-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-zinc-200">
          <p className="text-xs text-zinc-500">{push.businessName} te cobra</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{formatMoney(push.amount)}</p>
          {push.concept && <p className="text-xs text-zinc-500">{push.concept}</p>}

          {outcome === 'waiting' ? (
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setOutcome('rejected')}
                className="rounded-lg bg-zinc-100 py-2 text-zinc-700 hover:bg-zinc-200"
              >
                Rechazar
              </button>
              <button
                type="button"
                onClick={() => setOutcome('accepted')}
                className="rounded-lg bg-emerald-600 py-2 text-white hover:bg-emerald-700"
              >
                Aceptar
              </button>
            </div>
          ) : (
            <p
              role="status"
              className={`mt-3 rounded-lg px-2 py-2 text-center text-xs font-semibold ${
                outcome === 'accepted' ? 'bg-emerald-50 text-emerald-800' : 'bg-zinc-100 text-zinc-600'
              }`}
            >
              {outcome === 'accepted'
                ? `✅ Pagado (simulado): ${formatMoney(push.amount)}`
                : 'Rechazado (simulado)'}
            </p>
          )}
        </div>
        <figcaption className="mt-2 text-center text-[10px] text-zinc-400">
          Demo: no se mandó nada a este celular ni se cobró.
        </figcaption>
      </div>
    </figure>
  );
}
