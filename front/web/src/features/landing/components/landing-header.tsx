import Link from 'next/link';
import { LogoMark } from '@/shared/ui/logo';
import { routes } from '../content';
import { smallPrimaryButton, wrap } from '../styles';
import { MobileMenu } from './mobile-menu';
import { ThemeToggle } from './theme-toggle';

/**
 * Barra superior fija: logo, enlaces a las secciones, tema, Entrar y registro. Abajo de
 * 1120 px las secciones, Entrar y el tema pasan al menú.
 */
export function LandingHeader({ links }: { links: { href: string; label: string }[] }) {
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-20 border-b border-line bg-paper/90 backdrop-blur-md">
      <a
        href="#contenido"
        className="sr-only rounded-full bg-pine px-4 py-2.5 font-semibold text-paper focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-30"
      >
        Saltar al contenido
      </a>
      <div className={`${wrap} relative flex items-center gap-2 py-3 sm:gap-4 min-[1120px]:gap-5`}>
        <a
          href="#inicio"
          className="flex items-center gap-2 font-display text-[1.25rem] font-extrabold tracking-[-0.03em] sm:text-[1.375rem]"
        >
          <LogoMark size={30} />
          Cóbrale
        </a>
        <nav aria-label="Secciones" className="ml-auto hidden gap-4 text-[0.9375rem] whitespace-nowrap min-[1120px]:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="text-muted hover:text-ink">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3 min-[1120px]:ml-0">
          <span className="hidden min-[1120px]:contents">
            <ThemeToggle />
          </span>
          <Link
            href={routes.login}
            className="hidden min-h-11 items-center text-[0.9375rem] font-semibold hover:text-pine sm:flex"
          >
            Entrar
          </Link>
          <MobileMenu links={links} />
          <Link
            href={routes.register}
            aria-label="Registrar mi negocio"
            className={`${smallPrimaryButton} whitespace-nowrap`}
          >
            <span aria-hidden="true" className="sm:hidden">
              Registrarme
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              Registrar mi negocio
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
