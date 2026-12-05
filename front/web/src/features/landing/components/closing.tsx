import Link from 'next/link';
import { LogoMark } from '@/shared/ui/logo';
import { closing, demoAction, footer, mainAction, routes } from '../content';
import { buttonArrow, buttonOnDeep, buttonOnDeepGhost, container } from '../ui';
import { ArrowRightIcon } from './icons';
import { MaskedLines, Reveal } from './reveal';

/**
 * El cierre, dentro de <main>: la banda oscura con la frase en grande y las dos acciones.
 * Su borde de arriba es dentado, como un recibo.
 */
export function Closing() {
  return (
    <section
      id="registro"
      aria-labelledby="registro-h"
      className="relative mt-10 bg-deep pb-24 pt-28 text-on-deep [mask:radial-gradient(circle_at_12px_0,transparent_9px,#000_9.5px)_0_0/24px_16px_repeat-x,linear-gradient(#000,#000)_0_15px/100%_calc(100%-15px)_no-repeat] md:pb-32 md:pt-36"
    >
      <div className={container}>
        <MaskedLines
          id="registro-h"
          className="max-w-[60rem] text-[clamp(2.75rem,7vw,6rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-balance"
          lines={['Registra tu negocio', <span key="b" className="text-lime-dot">en Cóbrale</span>]}
        />
        <Reveal className="mt-10 grid gap-10 md:grid-cols-12 md:items-end">
          <p className="max-w-[30rem] text-[1.125rem] leading-relaxed text-on-deep-muted md:col-span-6">{closing.lede}</p>
          <div className="flex flex-wrap gap-3 md:col-span-6 md:justify-end">
            <Link href={routes.register} className={buttonOnDeep}>
              {mainAction}
              <ArrowRightIcon className={buttonArrow} />
            </Link>
            <Link href={routes.demo} className={buttonOnDeepGhost}>
              {demoAction}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const columns = [
  {
    title: 'Producto',
    links: [
      { href: '#cobros', label: 'Formas de cobro' },
      { href: '#seguridad', label: 'Seguridad' },
      { href: '#equipo', label: 'Equipo' },
      { href: '#canales', label: 'Canales' },
      { href: '#empezar', label: 'Cómo empiezas' },
    ],
  },
  {
    title: 'Clientes',
    links: [
      { href: routes.invoicePortal, label: 'Facturar una compra' },
      { href: routes.demo, label: demoAction },
    ],
  },
  {
    title: 'Cuenta',
    links: [
      { href: routes.register, label: mainAction },
      { href: routes.login, label: 'Entrar' },
    ],
  },
  { title: 'Legal', links: [{ href: routes.privacy, label: 'Aviso de privacidad' }] },
];

/** El pie, fuera de <main>: la marca, cuatro columnas de enlaces y el aviso legal. */
export function SiteFooter() {
  return (
    <footer className="bg-deep text-on-deep">
      <div className={`${container} border-t border-on-deep/15 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-14`}>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <a href="#inicio" className="flex min-h-11 w-fit items-center gap-2.5 text-[1.25rem] font-semibold tracking-[-0.03em]">
              <LogoMark size={30} />
              Cóbrale
            </a>
            <p className="mt-3 max-w-[18rem] text-on-deep-muted">{footer.tagline}</p>
          </div>
          <nav aria-label="Pie de página" className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {columns.map((column) => (
              <div key={column.title}>
                <h2 className="text-[0.8125rem] font-semibold text-on-deep-muted">{column.title}</h2>
                <ul className="mt-3 grid">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} className="flex min-h-11 items-center text-[0.9375rem] transition-colors hover:text-lime-dot">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-12 border-t border-on-deep/15 pt-6 text-[0.8125rem] leading-relaxed text-on-deep-muted">© Cóbrale. {footer.disclaimer}</p>
      </div>
    </footer>
  );
}
