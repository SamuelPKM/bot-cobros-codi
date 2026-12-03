import Link from 'next/link';
import { LogoMark } from '@/shared/ui/logo';
import { routes } from '../content';
import { smallPrimaryButton, wrap } from '../styles';
import { ThemeToggle } from './theme-toggle';

/** Barra superior fija: logo, enlaces a las secciones, tema, Entrar y registro. */
export function LandingHeader({ links }: { links: { href: string; label: string }[] }) {
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-20 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className={`${wrap} flex items-center gap-5 py-3`}>
        <a href="#inicio" className="flex items-center gap-2 font-display text-[1.375rem] font-extrabold tracking-[-0.03em]">
          <LogoMark size={32} />
          Cóbrale
        </a>
        <nav aria-label="Secciones" className="ml-auto hidden gap-4 text-[0.9375rem] whitespace-nowrap min-[1120px]:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="text-muted hover:text-ink">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 min-[1120px]:ml-0">
          <ThemeToggle />
          <Link href={routes.login} className="hidden text-[0.9375rem] font-semibold hover:text-pine min-[400px]:inline">
            Entrar
          </Link>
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
