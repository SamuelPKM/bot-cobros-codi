import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { InvitationsList } from '@/features/invitations/components/invitations-list';
import { InviteForm } from '@/features/invitations/components/invite-form';
import { listInvitations } from '@/features/invitations/services/invitations.service';
import { NewSellerForm } from '@/features/team/components/new-seller-form';
import { TeamList } from '@/features/team/components/team-list';
import { listTeam } from '@/features/team/services/team.service';
import { Card } from '@/shared/ui/card';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Equipo · Cóbrale' };

export default function EquipoPage() {
  return (
    <>
      <PageHeader
        title="Equipo"
        description="Quién cobra en tu negocio. Cada persona ve solo sus cobros y puede tener un tope por cobro."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const user = await getCurrentUser();
  // Solo el admin administra el equipo (la API también lo revisa).
  if (user.role !== 'admin') redirect('/panel');
  const [members, invitations] = await Promise.all([listTeam(), listInvitations()]);
  const active = members.filter((m) => m.active).length;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <Card
        title="Personas"
        titleId="members-title"
        subtitle={`${active} ${active === 1 ? 'persona activa' : 'personas activas'}`}
        flush
      >
        <TeamList members={members} />
      </Card>

      <div className="flex flex-col gap-6">
        <Card
          title="Invitar con una liga"
          titleId="invite-title"
          subtitle="La persona elige su usuario y contraseña. La liga dura 7 días y sirve una sola vez."
        >
          <InviteForm />
          <div className="mt-5 border-t border-zinc-100 pt-4">
            <h3 className="mb-2 text-sm font-medium text-zinc-900">Invitaciones vigentes</h3>
            <InvitationsList invitations={invitations} />
          </div>
        </Card>

        <Card title="Dar de alta a un vendedor" titleId="new-seller-title" subtitle="Tú eliges su usuario y contraseña.">
          <NewSellerForm />
        </Card>
      </div>
    </div>
  );
}
