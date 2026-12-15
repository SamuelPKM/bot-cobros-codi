import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AcceptInvitationForm } from '@/features/invitations/components/accept-invitation-form';
import { getInvitationPreview } from '@/features/invitations/services/invitations.service';
import { formatDateTime } from '@/shared/format/format';
import { AuthShell } from '@/shared/ui/auth-shell';
import { ROLE_LABELS } from '@/shared/ui/role-options';
import { textLink } from '@/shared/ui/styles';

export const metadata: Metadata = {
  title: 'Únete al equipo · Cóbrale',
  // La liga lleva un token: que no se indexe ni se mande como referer.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function InvitacionPage({ params }: PageProps<'/invitacion/[token]'>) {
  return (
    <AuthShell>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <Invitation params={params} />
      </Suspense>
    </AuthShell>
  );
}

async function Invitation({ params }: { params: PageProps<'/invitacion/[token]'>['params'] }) {
  const { token } = await params;
  const lookup = await getInvitationPreview(token);

  if (!lookup.ok)
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">Esta invitación ya no sirve</h1>
        {/* La API ya explica qué pasó y que se pida otra. */}
        <p className="text-muted">{lookup.message.replace(/\.?$/, '.')}</p>
        <Link href="/entrar" className={textLink}>
          Ya tengo cuenta: entrar
        </Link>
      </div>
    );

  const { invitation } = lookup;
  return (
    <>
      <div className="mb-7 flex flex-col gap-2">
        <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">Únete a {invitation.businessName}</h1>
        <p className="text-[0.9375rem] text-muted">
          Entrarás como {ROLE_LABELS[invitation.role].toLowerCase()}. La invitación vence el{' '}
          {formatDateTime(invitation.expiresAt)}.
        </p>
      </div>
      <AcceptInvitationForm token={token} />
    </>
  );
}
