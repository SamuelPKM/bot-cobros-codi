import Link from 'next/link';
import { primaryButton } from '@/shared/ui/styles';
import type { PublicBusiness } from '../interfaces/public-business.interface';
import { peyConnection, REJECTION_HELP } from '../policies/pey-connection.policy';

/**
 * Sin los avisos de pey los pagos se registran igual (se consultan cada tanto),
 * pero tarda más. Al admin se le invita al asistente si falta configurarlos o
 * si pey los manda pero no pasan (p. ej. la clave secreta no coincide).
 */
export function WebhookReminder({ business }: { business: PublicBusiness }) {
  const connection = peyConnection(business);
  if (connection.state === 'working' || connection.state === 'waiting') return null;

  const rejected = connection.state === 'rejected';
  return (
    <aside
      className={`flex flex-col items-start gap-2 rounded-2xl border p-5 text-sm ${
        rejected ? 'border-expired/30 bg-expired/10 text-expired' : 'border-pending/30 bg-pending/10 text-pending'
      }`}
    >
      <p className="font-medium">
        {rejected ? REJECTION_HELP[connection.reason].title : 'Te falta un último paso: activa los avisos de pago'}
      </p>
      <p>
        {rejected
          ? 'Tus cobros no se marcan como pagados al momento. El asistente te dice cómo arreglarlo.'
          : 'Así tus cobros cambian a «Pagado» en segundos. Toma 2 minutos y se hace una sola vez.'}
      </p>
      <Link href="/panel/conectar" className={primaryButton}>
        {rejected ? 'Revisar la conexión' : 'Configurar ahora'}
      </Link>
      <p className="text-xs">Mientras tanto puedes cobrar: los pagos se confirman unos minutos después.</p>
    </aside>
  );
}
