import { FacturapiError } from '../../src/modules/invoicing/errors/facturapi.error';
import type {
  CertificateInput,
  FacturapiApi,
  FacturapiOrganization,
  OrganizationLegalInput,
} from '../../src/modules/invoicing/interfaces/facturapi-api.interface';

export type FakeMethod =
  | 'createOrganization'
  | 'getTestApiKey'
  | 'createLiveApiKey'
  | 'updateLegal'
  | 'uploadCertificate'
  | 'getOrganization';

export interface FakeOrganization {
  id: string;
  name: string;
  legal: OrganizationLegalInput | null;
  certificateUploaded: boolean;
  manifestoSigned: boolean;
  /** RFC que Facturapi "leyó" del CSD (null = aún no hay). */
  certificateTaxId: string | null;
}

export interface FakeCall {
  method: FakeMethod;
  /** User Key con la que se llamó (siempre la de la plataforma). */
  userKey: string;
  organizationId?: string;
}

export interface FakeCertificateUpload {
  userKey: string;
  organizationId: string;
  cer: Buffer;
  key: Buffer;
  password: string;
}

/**
 * Facturapi simulado para organizaciones: guarda las que se crean, sus datos
 * fiscales y si subieron CSD / firmaron la carta. `failNext` hace fallar la
 * siguiente llamada de un método; `hold` deja las creaciones de organización
 * esperando hasta que se libere (Facturapi lento).
 */
export class FakeFacturapiClientFactory {
  readonly organizations = new Map<string, FakeOrganization>();
  readonly calls: FakeCall[] = [];
  readonly certificateUploads: FakeCertificateUpload[] = [];
  private nextId = 1;
  private liveKeys = 0;
  private readonly failures = new Map<FakeMethod, FacturapiError>();
  private gate: Promise<void> | null = null;

  failNext(method: FakeMethod, error: FacturapiError): void {
    this.failures.set(method, error);
  }

  /** Las creaciones de organización esperan hasta llamar a la función devuelta. */
  hold(): () => void {
    let release!: () => void;
    this.gate = new Promise<void>((resolve) => (release = resolve));
    return () => {
      release();
      this.gate = null;
    };
  }

  /** El negocio firmó la carta manifiesto en el módulo embebido. */
  signManifesto(organizationId: string): void {
    this.organization(organizationId).manifestoSigned = true;
  }

  /** El RFC que Facturapi leerá del CSD que se suba. */
  setCertificateTaxId(organizationId: string, taxId: string): void {
    this.organization(organizationId).certificateTaxId = taxId;
  }

  callsTo(method: FakeMethod): FakeCall[] {
    return this.calls.filter((c) => c.method === method);
  }

  reset(): void {
    this.organizations.clear();
    this.calls.length = 0;
    this.certificateUploads.length = 0;
    this.failures.clear();
    this.nextId = 1;
    this.liveKeys = 0;
    this.gate = null;
  }

  create(userKey: string): FacturapiApi {
    const enter = (method: FakeMethod, organizationId?: string) => {
      this.calls.push({ method, userKey, organizationId });
      const error = this.failures.get(method);
      if (error) {
        this.failures.delete(method);
        throw error;
      }
    };
    return {
      createOrganization: async (name) => {
        this.calls.push({ method: 'createOrganization', userKey });
        if (this.gate) await this.gate;
        const error = this.failures.get('createOrganization');
        if (error) {
          this.failures.delete('createOrganization');
          throw error;
        }
        const id = `org_fake_${this.nextId++}`;
        this.organizations.set(id, {
          id,
          name,
          legal: null,
          certificateUploaded: false,
          manifestoSigned: false,
          certificateTaxId: null,
        });
        return { id };
      },
      getTestApiKey: (organizationId) => {
        enter('getTestApiKey', organizationId);
        this.organization(organizationId);
        return Promise.resolve(`sk_test_fake_${organizationId}`);
      },
      createLiveApiKey: (organizationId) => {
        enter('createLiveApiKey', organizationId);
        this.organization(organizationId);
        return Promise.resolve(
          `sk_live_fake_${organizationId}_${++this.liveKeys}`,
        );
      },
      updateLegal: (organizationId, input) => {
        enter('updateLegal', organizationId);
        this.organization(organizationId).legal = input;
        return Promise.resolve(this.view(organizationId));
      },
      uploadCertificate: (organizationId, input: CertificateInput) => {
        enter('uploadCertificate', organizationId);
        const org = this.organization(organizationId);
        this.certificateUploads.push({
          userKey,
          organizationId,
          cer: Buffer.from(input.cer),
          key: Buffer.from(input.key),
          password: input.password,
        });
        org.certificateUploaded = true;
        return Promise.resolve(this.view(organizationId));
      },
      getOrganization: (organizationId) => {
        enter('getOrganization', organizationId);
        return Promise.resolve(this.view(organizationId));
      },
    };
  }

  private organization(id: string): FakeOrganization {
    const org = this.organizations.get(id);
    if (!org)
      throw new FacturapiError('Organización no encontrada', {
        type: 'HTTP_ERROR',
        status: 404,
      });
    return org;
  }

  private view(id: string): FacturapiOrganization {
    const org = this.organization(id);
    const pendingSteps: { type: string }[] = [];
    if (!org.legal) pendingSteps.push({ type: 'legal' });
    if (!org.certificateUploaded) pendingSteps.push({ type: 'certificate' });
    if (org.certificateUploaded && !org.manifestoSigned)
      pendingSteps.push({ type: 'manifiesto' });
    return {
      id,
      legal: {
        legalName: org.legal?.legalName ?? null,
        taxId: org.certificateUploaded ? org.certificateTaxId : null,
        taxSystem: org.legal?.taxSystem ?? null,
        zip: org.legal?.zip ?? null,
      },
      certificate: {
        uploaded: org.certificateUploaded,
        expiresAt: org.certificateUploaded ? '2030-05-05T20:55:33.468Z' : null,
      },
      isProductionReady: pendingSteps.length === 0,
      pendingSteps,
    };
  }
}
