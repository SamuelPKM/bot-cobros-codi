import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/features/businesses/components/register-form';
import { AuthShell } from '@/shared/ui/auth-shell';
import { textLink } from '@/shared/ui/styles';

export const metadata: Metadata = { title: 'Registra tu negocio · Cóbrale' };

export default function RegistroPage() {
  return (
    <AuthShell
      title="Registra tu negocio"
      subtitle="Cobras con tu propia cuenta de pey: los pagos llegan directo a ella. Después invitas a tu equipo."
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link href="/entrar" className={textLink}>
            Entrar
          </Link>
        </>
      }
    >
      <RegisterForm />
      <p className="mt-4 text-sm text-muted">
        Al crear tu cuenta aceptas el{' '}
        <Link href="/privacidad" className="underline underline-offset-4 hover:text-ink">
          aviso de privacidad
        </Link>
        .
      </p>
    </AuthShell>
  );
}
