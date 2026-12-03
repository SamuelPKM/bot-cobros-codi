import Link from 'next/link';
import { LogoMark } from '@/shared/ui/logo';
import { closing, footer, routes } from '../content';
import { deepGhostButton, deepPrimaryButton, wrap } from '../styles';

/** Llamado final, sobre la banda oscura (va dentro de <main>). */
export function Closing() {
  return (
    <section aria-labelledby="cierre" className="bg-deep text-on-deep">
      <div className={`${wrap} grid items-end gap-8 py-16 md:py-28 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16`}>
        <h2
          id="cierre"
          className="max-w-[16ch] font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold leading-[1.02] tracking-[-0.035em] text-balance"
        >
          {closing.title}
        </h2>
        <div className="flex flex-wrap gap-3 lg:pb-3">
          <Link href={routes.register} className={deepPrimaryButton}>
            Registrar mi negocio
          </Link>
          <Link href={routes.demo} className={deepGhostButton}>
            Probar la demo
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Pie de página. */
export function Footer() {
  return (
    <footer className="text-sm text-muted">
      <div className={`${wrap} flex flex-wrap items-start justify-between gap-4 py-8`}>
        <span className="flex items-center gap-2">
          <LogoMark size={22} />
          <span>
            <b className="text-ink">Cóbrale</b> · {footer.tagline}
          </span>
        </span>
        <p className="max-w-[40rem]">
          {footer.disclaimer} ·{' '}
          <Link href={routes.invoicePortal} className="text-ink underline underline-offset-2">
            Facturar una compra
          </Link>{' '}
          ·{' '}
          <Link href={routes.privacy} className="text-ink underline underline-offset-2">
            Aviso de privacidad
          </Link>
        </p>
      </div>
    </footer>
  );
}
