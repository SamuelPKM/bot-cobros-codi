import { formatMoney } from '@/shared/format/format';
import type { PublicUser } from '@/shared/interfaces/public-user.interface';
import { Avatar } from '@/shared/ui/avatar';
import { ROLE_LABELS } from '@/shared/ui/role-options';
import { MemberEditForm } from './member-edit-form';

const chip = 'rounded-full px-2 py-0.5 text-xs font-medium';

/** El equipo; cada persona se edita abriendo su fila. */
export function TeamList({ members }: { members: PublicUser[] }) {
  return (
    <ul className="divide-y divide-line">
      {members.map((member) => (
        <li key={member.id}>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 transition hover:bg-band [&::-webkit-details-marker]:hidden">
              <Avatar name={member.name} size={40} className={member.active ? '' : 'opacity-50'} />
              <div className="min-w-0 flex-1">
                <p className={`truncate font-medium ${member.active ? 'text-ink' : 'text-muted'}`}>
                  {member.name}
                </p>
                <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
                  @{member.username}
                  <span className={`${chip} ${member.role === 'admin' ? 'bg-pine-soft text-pine' : 'bg-band text-ink'}`}>
                    {ROLE_LABELS[member.role]}
                  </span>
                  {member.maxAmount !== null && (
                    <span className={`${chip} bg-band text-ink`}>tope {formatMoney(member.maxAmount)}</span>
                  )}
                  {!member.active && <span className={`${chip} bg-line text-ink`}>Desactivada</span>}
                </p>
              </div>
              <span className="text-sm font-medium text-pine group-open:hidden">Editar</span>
              <span className="hidden text-sm font-medium text-muted group-open:inline">Cerrar</span>
            </summary>
            <div className="border-t border-line bg-band/60 px-5 py-5">
              <MemberEditForm member={member} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
