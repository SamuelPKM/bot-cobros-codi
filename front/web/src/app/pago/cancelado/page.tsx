import type { Metadata } from 'next';
import { BrandPage } from '@/shared/ui/brand-page';

export const metadata: Metadata = { title: 'Pago no realizado · Cóbrale', robots: { index: false } };

/** A donde regresa pey si quien iba a pagar se salió (LINK_BACK_PATH de la API). */
export default function PagoCanceladoPage() {
  return (
    <BrandPage>
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-[1.75rem] bg-card p-8 text-center shadow-[0_30px_60px_-34px_rgb(15_36_29/0.35)] ring-1 ring-line sm:p-10">
          <span className="grid size-16 place-items-center rounded-full bg-band text-muted ring-1 ring-line">
            <svg viewBox="0 0 24 24" className="size-8" aria-hidden="true">
              <path
                d="M9 7 4 12l5 5M4.5 12H15a5 5 0 0 1 0 10h-2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">
            No se hizo ningún cargo
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted text-pretty">
            Saliste antes de pagar. Si quieres intentarlo otra vez, vuelve a abrir la liga que te mandaron; sigue
            vigente hasta que vence.
          </p>
        </div>
      </main>
    </BrandPage>
  );
}
