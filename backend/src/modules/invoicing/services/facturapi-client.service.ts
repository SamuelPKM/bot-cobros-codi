import { FACTURAPI_TIMEOUT_MS } from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type {
  CertificateInput,
  FacturapiApi,
  FacturapiClientOptions,
  FacturapiOrganization,
  OrganizationLegalInput,
} from '../interfaces/facturapi-api.interface';

interface FacturapiErrorEnvelope {
  message?: string;
  code?: string;
}

interface RawOrganization {
  id?: string;
  is_production_ready?: boolean;
  pending_steps?: { type?: string }[];
  legal?: {
    legal_name?: string;
    tax_id?: string;
    tax_system?: string;
    address?: { zip?: string };
  };
  certificate?: { has_certificate?: boolean; expires_at?: string };
}

/**
 * Cliente de la API de Facturapi (https://docs.facturapi.io) con la User
 * Secret Key de la plataforma (Cóbrale). Rutas confirmadas contra el OpenAPI
 * oficial (https://docs.facturapi.io/redocusaurus/api-es.yaml, nov 2026):
 *
 * - POST /organizations {name}: crea la organización (solo User Key).
 * - GET  /organizations/{id}: objeto Organization con `legal`, `certificate`
 *   {has_certificate, expires_at}, `is_production_ready` y `pending_steps`
 *   [{type: legal|logo|certificate|manifiesto}] (solo User Key).
 * - PUT  /organizations/{id}/legal {name, legal_name, tax_system,
 *   address.zip}: `tax_id` NO se edita aquí, lo toma Facturapi del CSD. Acepta
 *   User Key o Live Key (la Test Key no).
 * - PUT  /organizations/{id}/certificate multipart {cer, key, password}:
 *   mismas llaves que /legal. Fija `legal.tax_id` con el RFC del CSD.
 * - GET  /organizations/{id}/apikeys/test: texto con la llave sk_test_.
 * - PUT  /organizations/{id}/apikeys/live: crea y devuelve una llave sk_live_
 *   nueva (no invalida las anteriores).
 *
 * Un POST **nunca** se reintenta solo: si falla la red o vence el tiempo, el
 * error lo dice (`isOutcomeUnknown`) y quien llama decide.
 */
export class FacturapiClient implements FacturapiApi {
  private readonly timeoutMs: number;

  constructor(private readonly options: FacturapiClientOptions) {
    this.timeoutMs = options.timeoutMs ?? FACTURAPI_TIMEOUT_MS;
  }

  async createOrganization(name: string): Promise<{ id: string }> {
    const raw = await this.request<RawOrganization>('POST', '/organizations', {
      json: { name },
    });
    if (!raw.id) {
      throw new FacturapiError(
        'Facturapi respondió sin el id de la organización',
        {
          type: 'INVALID_RESPONSE',
        },
      );
    }
    return { id: raw.id };
  }

  getTestApiKey(organizationId: string): Promise<string> {
    return this.requestKey(
      'GET',
      `/organizations/${organizationId}/apikeys/test`,
    );
  }

  createLiveApiKey(organizationId: string): Promise<string> {
    return this.requestKey(
      'PUT',
      `/organizations/${organizationId}/apikeys/live`,
    );
  }

  async updateLegal(
    organizationId: string,
    input: OrganizationLegalInput,
  ): Promise<FacturapiOrganization> {
    const raw = await this.request<RawOrganization>(
      'PUT',
      `/organizations/${organizationId}/legal`,
      {
        json: {
          name: input.name,
          legal_name: input.legalName,
          tax_system: input.taxSystem,
          address: { zip: input.zip },
        },
      },
    );
    return toOrganization(raw, organizationId);
  }

  async uploadCertificate(
    organizationId: string,
    input: CertificateInput,
  ): Promise<FacturapiOrganization> {
    const form = new FormData();
    form.append('cer', new Blob([new Uint8Array(input.cer)]), 'csd.cer');
    form.append('key', new Blob([new Uint8Array(input.key)]), 'csd.key');
    form.append('password', input.password);
    const raw = await this.request<RawOrganization>(
      'PUT',
      `/organizations/${organizationId}/certificate`,
      { form },
    );
    return toOrganization(raw, organizationId);
  }

  async getOrganization(
    organizationId: string,
  ): Promise<FacturapiOrganization> {
    const raw = await this.request<RawOrganization>(
      'GET',
      `/organizations/${organizationId}`,
    );
    return toOrganization(raw, organizationId);
  }

  private async requestKey(
    method: 'GET' | 'PUT',
    path: string,
  ): Promise<string> {
    const key = await this.request<unknown>(method, path);
    if (typeof key !== 'string' || key.length === 0) {
      throw new FacturapiError('Facturapi respondió sin la llave', {
        type: 'INVALID_RESPONSE',
      });
    }
    return key;
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT',
    path: string,
    body: { json?: object; form?: FormData } = {},
  ): Promise<T> {
    let response: Response;
    try {
      response = await this.options.fetch(`${this.options.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.options.userKey}`,
          Accept: 'application/json',
          // Los mensajes de error de Facturapi llegan en español.
          'Accept-Language': 'es',
          ...(body.json ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body.form ?? (body.json ? JSON.stringify(body.json) : undefined),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (cause) {
      const timeout = (cause as Error).name === 'TimeoutError';
      throw new FacturapiError(
        timeout
          ? 'Facturapi tardó demasiado en responder'
          : 'No pudimos conectar con Facturapi',
        { type: timeout ? 'TIMEOUT' : 'NETWORK_ERROR', cause },
      );
    }

    const text = await response.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = undefined;
    }

    if (!response.ok) {
      const error = (json as FacturapiErrorEnvelope | undefined) ?? {};
      throw new FacturapiError(
        error.message ?? `Facturapi respondió HTTP ${response.status}`,
        { type: 'HTTP_ERROR', status: response.status, code: error.code },
      );
    }
    if (json === undefined) {
      throw new FacturapiError('Facturapi respondió algo que no es JSON', {
        type: 'INVALID_RESPONSE',
        status: response.status,
      });
    }
    return json as T;
  }
}

function toOrganization(
  raw: RawOrganization,
  fallbackId: string,
): FacturapiOrganization {
  return {
    id: raw.id ?? fallbackId,
    isProductionReady: raw.is_production_ready ?? false,
    pendingSteps: (raw.pending_steps ?? []).flatMap((step) =>
      step.type ? [{ type: step.type }] : [],
    ),
    legal: {
      legalName: raw.legal?.legal_name ?? null,
      taxId: raw.legal?.tax_id ?? null,
      taxSystem: raw.legal?.tax_system ?? null,
      zip: raw.legal?.address?.zip ?? null,
    },
    certificate: {
      uploaded: raw.certificate?.has_certificate ?? false,
      expiresAt: raw.certificate?.expires_at ?? null,
    },
  };
}
