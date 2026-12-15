'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType, SVGProps } from 'react';
import { HelpIcon, HomeIcon, InvoiceIcon, PlusIcon, QrIcon, ReceiptIcon, SettingsIcon, TeamIcon } from './icons';
import { primaryButton } from './styles';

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
        className={`mb-4 w-full ${primaryButton}`}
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
            className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${
              active ? 'bg-pine-soft font-semibold text-pine' : 'text-muted hover:bg-band hover:text-ink'
            }`}
          >
            <ItemIcon className={`h-5 w-5 ${active ? 'text-pine' : 'text-muted/70'}`} />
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
          active ? 'text-pine' : 'text-muted'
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
      className="fixed inset-x-0 bottom-0 z-20 flex items-end border-t border-line bg-paper/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {items.slice(0, half).map(link)}
      <Link
        href="/panel/cobros/nuevo"
        aria-label="Cobrar"
        className="mx-1 -mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-pine text-paper shadow-lg shadow-pine/30 ring-4 ring-paper"
      >
        <PlusIcon className="h-7 w-7" />
      </Link>
      {items.slice(half).map(link)}
    </nav>
  );
}
