import Link from 'next/link';
import { Suspense } from 'react';
import { logout } from '@/features/auth/actions/logout.action';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { BottomNav, SideNav } from '@/shared/ui/app-nav';
import { Avatar } from '@/shared/ui/avatar';
import { HelpIcon, LogoutIcon } from '@/shared/ui/icons';
import { Logo } from '@/shared/ui/logo';

/**
 * Marco del panel: menú lateral en pantallas anchas; en celular, barra arriba
 * con el logo y barra de secciones abajo con el botón de cobrar.
 */
export default function PanelLayout({ children }: LayoutProps<'/panel'>) {
  return (
    <div className="flex min-h-dvh flex-1 bg-zinc-50">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-zinc-200 bg-white px-4 py-5 lg:flex">
        <Link href="/panel" aria-label="Cóbrale, inicio del panel" className="mb-8 px-2">
          <Logo size={32} />
        </Link>
        {/* Leen la sesión: dentro de Suspense para no detener el resto. */}
        <Suspense fallback={<NavSkeleton />}>
          <Navigation variant="side" />
        </Suspense>
        <div className="mt-auto">
          <Suspense fallback={null}>
            <Account />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/panel" aria-label="Cóbrale, inicio del panel">
            <Logo size={28} />
          </Link>
          <form action={logout}>
            <button type="submit" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600">
              <LogoutIcon className="h-5 w-5" />
              Salir
            </button>
          </form>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
        {/* En el celular la barra de abajo no tiene lugar para Ayuda: va como botón flotante. */}
        <Link
          href="/panel/ayuda"
          aria-label="Ayuda"
          title="Ayuda"
          className="fixed right-4 bottom-24 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white text-emerald-700 shadow-lg ring-1 ring-zinc-200 lg:hidden"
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

/** Mientras se lee la sesión: la forma del menú, sin leer la URL (no puede, fuera de Suspense). */
function NavSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-2">
      <div className="mb-4 h-12 rounded-xl bg-emerald-600/80" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-10 rounded-lg bg-zinc-100" />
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
    <div className="flex items-center gap-3 rounded-xl border border-zinc-200 p-3">
      <Avatar name={user.name} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900">{user.name}</p>
        <p className="text-xs text-zinc-500">{user.role === 'admin' ? 'Administrador' : 'Vendedor'}</p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          aria-label="Salir"
          title="Salir"
          className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
        >
          <LogoutIcon className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
