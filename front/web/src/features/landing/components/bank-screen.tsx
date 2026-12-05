'use client';

import { AnimatePresence, m } from 'motion/react';
import { ease } from '../motion';
import { CheckIcon } from './icons';

/**
 * Lo que ve tu cliente en la app de su banco. No es una captura (cada banco tiene la suya):
 * es una ilustración neutra, sin marca, con los datos del cobro de ejemplo. Al aceptar, el
 * botón se hunde y la solicitud cambia por "Pago enviado".
 *
 * Medidas en `cqw` del celular (phone-frame.tsx), para que escale con la pantalla.
 */
export function BankScreen({ accepted }: { accepted: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col bg-[#f2f4f7] text-[#16181a]">
      <div className="flex items-center justify-between px-[7cqw] pt-[4.5cqw] text-[3.6cqw] font-semibold">
        <span>7:11</span>
        <span className="flex gap-[1.4cqw]" aria-hidden="true">
          <span className="h-[2.6cqw] w-[4.5cqw] rounded-[0.8cqw] bg-[#16181a]" />
          <span className="h-[2.6cqw] w-[6cqw] rounded-[0.8cqw] bg-[#16181a]" />
        </span>
      </div>
      <div className="flex items-center gap-[3cqw] px-[6cqw] pb-[4cqw] pt-[6cqw]">
        <span className="grid size-[9cqw] place-items-center rounded-[2.6cqw] bg-[#1f3a5f] text-[3.6cqw] font-bold text-white">B</span>
        <span>
          <span className="block text-[4.4cqw] font-semibold leading-tight">Tu banco</span>
          <span className="block text-[3.2cqw] text-[#5d6268]">Cobros CoDi</span>
        </span>
      </div>

      <div className="relative mx-[5cqw] mt-[2cqw] flex-1">
        <AnimatePresence mode="wait" initial={false}>
          {accepted ? (
            <m.div
              key="sent"
              className="flex flex-col items-center rounded-[5cqw] bg-white px-[6cqw] py-[12cqw] text-center shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: ease.out }}
            >
              <m.span
                className="grid size-[17cqw] place-items-center rounded-full bg-[#1f7a4d] text-white"
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 18, delay: 0.1 }}
              >
                <CheckIcon className="size-[8cqw]" />
              </m.span>
              <span className="mt-[5cqw] text-[4.8cqw] font-semibold">Pago enviado</span>
              <span className="mt-[1.5cqw] font-figures text-[9cqw] font-medium tracking-[-0.03em]">$150.00</span>
              <span className="mt-[1.5cqw] text-[3.4cqw] text-[#5d6268]">a Barbería El Faro · corte de pelo</span>
            </m.div>
          ) : (
            <m.div
              key="request"
              className="rounded-[5cqw] bg-white p-[6cqw] shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.45, ease: ease.out }}
            >
              <span className="block text-[3.2cqw] font-semibold uppercase tracking-[0.08em] text-[#5d6268]">Solicitud de cobro</span>
              <span className="mt-[4cqw] block text-[4.2cqw]">Barbería El Faro te cobra</span>
              <span className="mt-[1cqw] block font-figures text-[11cqw] font-medium leading-none tracking-[-0.03em]">$150.00</span>
              <dl className="mt-[6cqw] grid gap-[2.4cqw] border-t border-[#e6e8eb] pt-[4cqw] text-[3.5cqw]">
                <div className="flex justify-between">
                  <dt className="text-[#5d6268]">Concepto</dt>
                  <dd>Corte de pelo</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5d6268]">Vence en</dt>
                  <dd className="font-figures">6 min</dd>
                </div>
              </dl>
              <div className="mt-[8cqw] grid grid-cols-2 gap-[3cqw] text-[3.8cqw] font-semibold">
                <span className="grid h-[11cqw] place-items-center rounded-full bg-[#eceef1]">Rechazar</span>
                <span className="relative grid h-[11cqw] place-items-center overflow-hidden rounded-full bg-[#1f3a5f] text-white">
                  Aceptar
                  {/* el toque del cliente */}
                  <m.span
                    className="absolute size-[11cqw] rounded-full bg-white/40"
                    animate={{ scale: [0, 0, 3.2], opacity: [0, 0.7, 0] }}
                    transition={{ duration: 1.1, times: [0, 0.55, 1], repeat: Infinity, repeatDelay: 1.4 }}
                  />
                </span>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mx-auto mb-[2.6cqw] mt-[4cqw] h-[1.3cqw] w-[34cqw] rounded-full bg-[#16181a]" aria-hidden="true" />
    </div>
  );
}
