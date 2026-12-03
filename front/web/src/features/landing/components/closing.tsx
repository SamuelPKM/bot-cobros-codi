import Link from 'next/link';
import { LogoMark } from '@/shared/ui/logo';
import { closing, footer, routes } from '../content';
import { eyebrow, ghostButton, primaryButton, wrap } from '../styles';

/** Llamado final y pie de página. */
export function Closing() {
  return (
    <>
      <section className="border-y border-line bg-band">
        <div className={`${wrap} grid gap-6 py-14 md:py-20`}>
          <p className={eyebrow}>{closing.eyebrow}</p>
          <h2 className="max-w-[16ch] font-display text-[clamp(2.4rem,6vw,4.25rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-balance">
            {closing.title}
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link href={routes.register} className={primaryButton}>
              Registrar mi negocio
            </Link>
            <Link href={routes.demo} className={ghostButton}>
              Probar la demo
            </Link>
          </div>
        </div>
      </section>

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
    </>
  );
}
