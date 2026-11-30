import type {
  FacturapiMode,
  FacturapiOrganization,
} from '../interfaces/facturapi-api.interface';

export interface OrganizationStatus {
  ready: boolean;
  /** En español simple, en orden: Datos fiscales, Certificado (CSD), Carta manifiesto. */
  pendingSteps: string[];
  /** null si no se puede saber (aún no hay CSD o no se pudo consultar). */
  manifestoSigned: boolean | null;
}

const LEGAL = 'Datos fiscales';
const CERTIFICATE = 'Certificado (CSD)';
const MANIFESTO = 'Carta manifiesto';

/**
 * Estado de una organización según Facturapi. En test basta con los datos
 * fiscales; en live Facturapi decide (`is_production_ready`) y los pasos
 * pendientes son datos fiscales, CSD y carta manifiesto (el logo no bloquea).
 */
export function organizationStatus(
  org: FacturapiOrganization,
  mode: FacturapiMode,
): OrganizationStatus {
  const pending = new Set(org.pendingSteps.map((step) => step.type));
  const manifestoSigned = org.certificate.uploaded
    ? !pending.has('manifiesto')
    : null;

  if (mode === 'test') {
    const legalMissing = pending.has('legal');
    return {
      ready: !legalMissing,
      pendingSteps: legalMissing ? [LEGAL] : [],
      manifestoSigned,
    };
  }

  const pendingSteps: string[] = [];
  if (pending.has('legal')) pendingSteps.push(LEGAL);
  if (pending.has('certificate')) pendingSteps.push(CERTIFICATE);
  if (pending.has('manifiesto')) pendingSteps.push(MANIFESTO);
  return {
    ready: org.isProductionReady,
    pendingSteps,
    manifestoSigned,
  };
}

/**
 * Lo mejor que se puede decir con los datos propios cuando Facturapi no
 * responde: nunca se afirma que está listo para live.
 */
export function localStatus(
  local: { hasLegal: boolean; certificateUploaded: boolean },
  mode: FacturapiMode,
): OrganizationStatus {
  const pendingSteps: string[] = [];
  if (!local.hasLegal) pendingSteps.push(LEGAL);
  if (mode === 'live') {
    if (!local.certificateUploaded) pendingSteps.push(CERTIFICATE);
    pendingSteps.push(MANIFESTO);
  }
  return {
    ready: mode === 'test' && local.hasLegal,
    pendingSteps,
    manifestoSigned: null,
  };
}
