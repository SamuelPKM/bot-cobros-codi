import Link from 'next/link';
import { primaryButton } from '@/shared/ui/styles';
import type { PublicBusiness } from '../interfaces/public-business.interface';

/**
 * Sin los avisos de pey los pagos se registran igual (se consultan cada tanto),
 * pero tarda más. Al admin se le invita a activarlos desde Ajustes.
 */
export function WebhookReminder({ business }: { business: PublicBusiness }) {
  if (business.webhookConfigured) return null;
  return (
    <aside className="flex flex-col items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="font-medium">Te falta un último paso: activa los avisos de pago</p>
      <p>Así tus cobros cambian a «Pagado» en segundos. Toma 2 minutos y se hace una sola vez.</p>
      <Link href="/panel/ajustes?seccion=avisos#avisos-de-pago" className={primaryButton}>
        Configurar ahora
      </Link>
      <p className="text-xs">
        Mientras tanto puedes cobrar: los pagos se confirman unos minutos después.
      </p>
    </aside>
  );
}
