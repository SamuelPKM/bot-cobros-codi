import type { ReactNode } from 'react';
import type { Role } from '@/shared/interfaces/public-user.interface';
import { Avatar } from '@/shared/ui/avatar';
import { logoUrl } from '../constants/logo.constants';

const TIME_ZONE = 'America/Mexico_City';

/** "Buenos días" / "Buenas tardes" / "Buenas noches", según la hora de la Ciudad de México. */
export function greeting(now: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', hourCycle: 'h23' }).format(now),
  );
  if (hour >= 5 && hour < 12) return 'Buenos días';
  if (hour >= 12 && hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

const longDate = new Intl.DateTimeFormat('es-MX', {
  timeZone: TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

interface BusinessHeaderProps {
  businessName: string;
  /** Versión del logo; null para mostrar las iniciales. */
  logoVersion: string | null;
  userName: string;
  role: Role;
  /** La hora de la visita (la calcula la página, en cada visita). */
  now: Date;
  /** A la derecha: el selector de periodo. */
  actions?: ReactNode;
}

/** Cabecera del inicio: el negocio con su logo, el saludo y la fecha. */
export function BusinessHeader({ businessName, logoVersion, userName, role, now, actions }: BusinessHeaderProps) {
  const firstName = userName.trim().split(/\s+/)[0];
  const date = longDate.format(now);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <Avatar
          name={businessName}
          src={logoVersion ? logoUrl(logoVersion) : null}
          size={52}
          tone="brand"
          className="ring-1 ring-zinc-200"
        />
        <div className="min-w-0">
          <p className="text-sm text-zinc-500">
            {greeting(now)}, {firstName} · <span className="inline-block first-letter:uppercase">{date}</span>
          </p>
          <h1 className="flex items-center gap-2 truncate text-2xl font-semibold tracking-tight text-zinc-900">
            {businessName}
            <span className="sr-only">,</span>
            <span className="hidden rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 sm:inline">
              {role === 'admin' ? 'Administrador' : 'Vendedor'}
            </span>
          </h1>
        </div>
      </div>
      {actions}
    </header>
  );
}
