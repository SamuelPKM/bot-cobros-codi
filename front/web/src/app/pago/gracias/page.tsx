import type { Metadata } from 'next';
import { BrandPage } from '@/shared/ui/brand-page';

export const metadata: Metadata = { title: 'Pago recibido · Cóbrale', robots: { index: false } };

/** A donde regresa pey a quien pagó con la liga (LINK_SUCCESS_PATH de la API). */
export default function PagoGraciasPage() {
  return (
    <BrandPage>
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-[1.75rem] bg-card p-8 text-center shadow-[0_30px_60px_-34px_rgb(15_36_29/0.35)] ring-1 ring-line sm:p-10">
          <span className="grid size-16 place-items-center rounded-full bg-pine-soft text-pine">
            <svg viewBox="0 0 24 24" className="size-8" aria-hidden="true">
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">
            ¡Gracias por tu pago!
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted text-pretty">
            Tu banco o pey te enviarán el comprobante. El negocio recibe el aviso en cuanto se confirma el pago; ya
            puedes cerrar esta página.
          </p>
        </div>
      </main>
    </BrandPage>
  );
}
