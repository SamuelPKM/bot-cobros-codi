import Link from 'next/link';
import { Suspense } from 'react';
import { logout } from '@/features/auth/actions/logout.action';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { BottomNav, SideNav } from '@/shared/ui/app-nav';
import { Avatar } from '@/shared/ui/avatar';
import { GlobeIcon, HelpIcon, LogoutIcon } from '@/shared/ui/icons';
import { Logo } from '@/shared/ui/logo';
import { ThemeScript } from '@/shared/ui/theme-script';
import { ThemeToggle } from '@/shared/ui/theme-toggle';

/**
 * Marco del panel: menú lateral en pantallas anchas; en celular, barra arriba
 * con el logo y barra de secciones abajo con el botón de cobrar. Usa el mismo tema claro
 * u oscuro que la landing (ThemeScript lo aplica antes de pintar).
 */
export default function PanelLayout({ children }: LayoutProps<'/panel'>) {
  return (
    <div suppressHydrationWarning className="landing flex min-h-dvh flex-1 bg-band font-brand text-ink">
      <ThemeScript />
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-paper px-4 py-5 lg:flex">
        <div className="mb-8 flex items-center justify-between gap-2 pl-2">
          <Link href="/panel" aria-label="Cóbrale, inicio del panel">
            <Logo size={32} />
          </Link>
          <ThemeToggle className={themeButton} />
        </div>
        {/* Leen la sesión: dentro de Suspense para no detener el resto. */}
        <Suspense fallback={<NavSkeleton />}>
          <Navigation variant="side" />
        </Suspense>
        <div className="mt-auto flex flex-col gap-2">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-muted transition hover:bg-band hover:text-ink"
          >
            <GlobeIcon className="h-5 w-5 text-muted/70" />
            Página de inicio
          </Link>
          <Suspense fallback={null}>
            <Account />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/panel" aria-label="Cóbrale, inicio del panel">
            <Logo size={28} />
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle className={themeButton} />
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
              <GlobeIcon className="h-5 w-5" />
              Sitio
            </Link>
            <form action={logout}>
              <button type="submit" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
                <LogoutIcon className="h-5 w-5" />
                Salir
              </button>
            </form>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
        {/* En el celular la barra de abajo no tiene lugar para Ayuda: va como botón flotante. */}
        <Link
          href="/panel/ayuda"
          aria-label="Ayuda"
          title="Ayuda"
          className="fixed right-4 bottom-24 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-card text-pine shadow-lg ring-1 ring-line lg:hidden"
        >
          <HelpIcon className="h-6 w-6" />
        </Link>
        <Suspense fallback={null}>
          <Navigation variant="bottom" />
        </Suspense>
      </div>
    </div>
  );
}

/** Botón de tema del panel: más discreto que el de la landing. */
const themeButton =
  'grid size-9 flex-none place-items-center rounded-full text-muted transition hover:bg-band hover:text-ink active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine';

/** Mientras se lee la sesión: la forma del menú, sin leer la URL (no puede, fuera de Suspense). */
function NavSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-2">
      <div className="mb-4 h-11 rounded-full bg-pine/80" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-10 rounded-full bg-band" />
      ))}
    </div>
  );
}

async function Navigation({ variant }: { variant: 'side' | 'bottom' }) {
  const user = await getCurrentUser();
  const isAdmin = user.role === 'admin';
  return variant === 'side' ? <SideNav isAdmin={isAdmin} /> : <BottomNav isAdmin={isAdmin} />;
}

async function Account() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
      <Avatar name={user.name} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
        <p className="text-xs text-muted">{user.role === 'admin' ? 'Administrador' : 'Vendedor'}</p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          aria-label="Salir"
          title="Salir"
          className="rounded-full p-2 text-muted transition hover:bg-band hover:text-ink"
        >
          <LogoutIcon className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
