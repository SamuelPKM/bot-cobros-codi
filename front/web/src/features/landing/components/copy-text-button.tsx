'use client';

import { useState } from 'react';

/** Copia un dato de contacto. Si el navegador no deja copiar, lo muestra para copiarlo a mano. */
export function CopyTextButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 2_000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="justify-self-start rounded-full border border-line px-3 py-2 text-[0.8125rem] font-semibold leading-none text-pine hover:border-pine"
    >
      {state === 'copied' ? 'Copiado' : state === 'failed' ? 'Selecciónalo y cópialo' : label}
    </button>
  );
}
