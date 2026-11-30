import { MANIFESTO_EMBED_URL } from '../constants/invoicing.constants';
import type { BusinessInvoicing } from '../entities/business-invoicing.entity';
import type { FacturapiMode } from '../interfaces/facturapi-api.interface';
import type { PublicInvoicing } from '../interfaces/invoicing.interfaces';
import type { OrganizationStatus } from '../policies/organization-status.policy';

export function toPublicInvoicing(
  row: BusinessInvoicing,
  context: {
    available: boolean;
    mode: FacturapiMode;
    status: OrganizationStatus;
    /** Lo que dice Facturapi del CSD; si no hay, se usa lo guardado. */
    certificate?: { uploaded: boolean; expiresAt: string | null };
  },
): PublicInvoicing {
  const { legalName, taxId, taxSystem, zip } = row;
  return {
    available: context.available,
    mode: context.mode,
    legal:
      legalName && taxId && taxSystem && zip
        ? { legalName, taxId, taxSystem, zip }
        : null,
    certificate: context.certificate ?? {
      uploaded: row.certificateUploadedAt !== null,
      expiresAt: row.certificateExpiresAt?.toISOString() ?? null,
    },
    manifesto: {
      signed: context.status.manifestoSigned,
      url: MANIFESTO_EMBED_URL,
    },
    product: {
      productKey: row.productKey,
      productDescription: row.productDescription,
      taxRate: row.taxRate,
    },
    ready: context.available && context.status.ready,
    pendingSteps: context.status.pendingSteps,
  };
}
