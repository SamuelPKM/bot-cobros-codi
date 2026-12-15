import { statusLabel } from '../policies/charge-view.policy';
import type { ChargeStatus } from '../types/charge.types';

const COLORS: Record<ChargeStatus, string> = {
  pending: 'bg-pending/15 text-pending',
  paid: 'bg-pine-soft text-pine',
  expired: 'bg-line text-ink',
  cancelled: 'bg-line text-ink',
};

export function ChargeStatusBadge({ status }: { status: ChargeStatus }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${COLORS[status]}`}>
      {statusLabel(status)}
    </span>
  );
}
