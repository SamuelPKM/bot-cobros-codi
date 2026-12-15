import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/features/auth/components/login-form';
import { AuthShell } from '@/shared/ui/auth-shell';
import { textLink } from '@/shared/ui/styles';

export const metadata: Metadata = { title: 'Entrar · Cóbrale' };

export default function EntrarPage() {
  return (
    <AuthShell
      title="Qué gusto verte"
      subtitle="Entra con el usuario que te dio tu negocio."
      footer={
        <>
          ¿Aún no tienes cuenta?{' '}
          <Link href="/registro" className={textLink}>
            Registra tu negocio
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
