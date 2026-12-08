'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType, SVGProps } from 'react';
import { HelpIcon, HomeIcon, InvoiceIcon, PlusIcon, QrIcon, ReceiptIcon, SettingsIcon, TeamIcon } from './icons';

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  adminOnly?: boolean;
  /** Solo en el menú lateral: la barra del celular no tiene lugar (se llega desde Cobros). */
  sideOnly?: boolean;
}

const ITEMS: NavItem[] = [
  { href: '/panel', label: 'Inicio', icon: HomeIcon },
  { href: '/panel/cobros', label: 'Cobros', icon: ReceiptIcon },
  { href: '/panel/qr', label: 'QR vigentes', icon: QrIcon, sideOnly: true },
  { href: '/panel/facturas', label: 'Facturas', icon: InvoiceIcon, adminOnly: true },
  { href: '/panel/equipo', label: 'Equipo', icon: TeamIcon, adminOnly: true },
  { href: '/panel/ajustes', label: 'Ajustes', icon: SettingsIcon },
  { href: '/panel/ayuda', label: 'Ayuda', icon: HelpIcon, sideOnly: true },
];

/** Inicio solo cuando es exactamente /panel; las demás también en sus subpáginas (no "Nuevo cobro"). */
export function isActive(pathname: string, href: string): boolean {
  if (href === '/panel') return pathname === '/panel';
  if (href === '/panel/cobros') return pathname === href || /^\/panel\/cobros\/\d+$/.test(pathname);
  return pathname === href || pathname.startsWith(`${href}/`);
}

const visible = (isAdmin: boolean, bottom = false) =>
  ITEMS.filter((item) => (isAdmin || !item.adminOnly) && !(bottom && item.sideOnly));

/** Menú lateral (pantallas anchas). */
export function SideNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="flex flex-col gap-1">
      <Link
        href="/panel/cobros/nuevo"
        className="mb-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white shadow-sm shadow-emerald-900/20 transition hover:bg-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <PlusIcon className="h-5 w-5" />
        Cobrar
      </Link>
      {visible(isAdmin).map(({ href, label, icon: ItemIcon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active ? 'bg-emerald-50 text-emerald-800' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <ItemIcon className={`h-5 w-5 ${active ? 'text-emerald-700' : 'text-zinc-400'}`} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra inferior (celular): las mismas secciones con el botón de cobrar al centro. */
export function BottomNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = visible(isAdmin, true);
  const half = Math.ceil(items.length / 2);
  const link = ({ href, label, icon: ItemIcon }: NavItem) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
          active ? 'text-emerald-700' : 'text-zinc-500'
        }`}
      >
        <ItemIcon className="h-6 w-6" />
        {label}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 flex items-end border-t border-zinc-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {items.slice(0, half).map(link)}
      <Link
        href="/panel/cobros/nuevo"
        aria-label="Cobrar"
        className="mx-1 -mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/25 ring-4 ring-white"
      >
        <PlusIcon className="h-7 w-7" />
      </Link>
      {items.slice(half).map(link)}
    </nav>
  );
}
