import type { ReactNode } from 'react';
import { qrDataUrl } from '@/features/charges/services/qr-image.service';
import { formatMoney } from '@/shared/format/format';
import { ExpiresCountdown } from './expires-countdown';

interface QrCardProps {
  qrString: string;
  amount: number;
  expiresAt: string;
  /** Qué es: el concepto del cobro o "Pedido #16". */
  title: string;
  /** Debajo: quién cobró, enlace al detalle, etc. */
  footer?: ReactNode;
}

/** Un QR listo para que el cliente lo escanee, con el monto y cuánto le queda. */
export async function QrCard({ qrString, amount, expiresAt, title, footer }: QrCardProps) {
  const image = await qrDataUrl(qrString);
  return (
    <li className="flex flex-col items-center gap-3 rounded-2xl bg-white p-5 text-center ring-1 ring-zinc-200/80">
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el servidor */}
      <img
        src={image}
        alt={`Código QR CoDi de ${formatMoney(amount)}: ${title}`}
        width={208}
        height={208}
        className="h-52 w-52 rounded-lg"
      />
      <div className="flex flex-col gap-0.5">
        <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">{formatMoney(amount)}</span>
        <span className="truncate text-sm text-zinc-700">{title}</span>
        <span className="text-xs text-zinc-500">
          <ExpiresCountdown expiresAt={expiresAt} />
        </span>
      </div>
      {footer}
    </li>
  );
}
