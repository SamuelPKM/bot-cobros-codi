import { FACTURAPI_TIMEOUT_MS } from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type {
  CertificateInput,
  CreateCreditNoteInput,
  CreateGlobalInvoiceInput,
  CreateInvoiceInput,
  CustomerInput,
  FacturapiApi,
  FacturapiClientOptions,
  FacturapiInvoice,
  FacturapiInvoicesApi,
  FacturapiOrganization,
  InvoiceFile,
  OrganizationLegalInput,
} from '../interfaces/facturapi-api.interface';

interface FacturapiErrorEnvelope {
  message?: string;
  code?: string;
}

interface RawInvoice {
  id?: string;
  uuid?: string | null;
  total?: number;
  date?: string | null;
  external_id?: string;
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
 * Facturas (con la llave secreta de LA ORGANIZACIÓN, no la User Key; mismo
 * cliente, otra llave). Confirmado en el mismo OpenAPI:
 *
 * - POST /invoices: customer {legal_name, tax_id, tax_system, email,
 *   address.zip}, use, payment_form, payment_method, items[{quantity, product
 *   {description, product_key, price, tax_included, taxes[{type, rate}]}}],
 *   idempotency_key (máx. 100; si ya se usó responde 409
 *   code=idempotency_key_in_use y NO reproduce la respuesta original) y
 *   external_id (máx. 100, sin validar unicidad). En Live timbra al momento.
 * - Factura global (mismo POST /invoices): customer {legal_name: 'PUBLICO EN
 *   GENERAL', tax_id: 'XAXX010101000', tax_system: '616', address.zip} y el
 *   objeto `global` {periodicity: day|week|fortnight|month|two_months,
 *   months: '01'-'12' (mes) o '13'-'18' (bimestre), year: entero}, obligatorio
 *   con ese receptor. Máximo 5000 items por factura (Cóbrale parte a 1000).
 *   NoIdentificacion: el item acepta `product.sku` ("identificador de uso
 *   interno"); el OpenAPI no dice que se imprima como NoIdentificacion en el
 *   XML (no confirmado).
 * - POST /customers {legal_name, tax_id, tax_system, email, address.zip}:
 *   valida contra el SAT (en Live) y responde el cliente con su `id`, que
 *   luego se manda como `customer` (string) al crear la factura. Los clientes
 *   de Test no se comparten con Live.
 * - Nota de crédito (mismo POST /invoices, schema InvoiceEgresoInput): requeridos
 *   type 'E', customer, payment_form e items; payment_method opcional y solo
 *   admite PUE; use por defecto G02 (Cóbrale manda S01); `related_documents` es
 *   un ARREGLO de {relationship: '01', documents: [uuid]} (no un string); el
 *   objeto `global` NO va en egresos (solo se exige en ingresos a público en
 *   general); el concepto acepta product_key (84111506 por defecto en egresos) y
 *   unit_key (ACT por defecto). No confirmado en el OpenAPI: si el SAT/PAC exige
 *   algo más a una nota a XAXX010101000 (hay que probarlo en Test).
 * - GET  /invoices: NO filtra por idempotency_key; sí por external_id, uuid,
 *   folio_number, etc. Por eso la factura se manda con external_id igual a la
 *   idempotency_key y la conciliación busca por external_id.
 * - GET  /invoices/{id}/{pdf|xml|zip}: archivo binario.
 * - POST /invoices/{id}/email {email}: envía XML y PDF por correo; sin email
 *   (cuerpo {}) lo manda al correo del cliente.
 *
 * Un POST **nunca** se reintenta solo: si falla la red o vence el tiempo, el
 * error lo dice (`isOutcomeUnknown`) y quien llama decide.
 */
export class FacturapiClient implements FacturapiApi, FacturapiInvoicesApi {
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

  async createCustomer(input: CustomerInput): Promise<{ id: string }> {
    const raw = await this.request<{ id?: string }>('POST', '/customers', {
      json: {
        legal_name: input.legalName,
        tax_id: input.taxId,
        tax_system: input.taxSystem,
        email: input.email,
        address: { zip: input.zip },
      },
    });
    if (!raw.id)
      throw new FacturapiError('Facturapi respondió sin el id del cliente', {
        type: 'INVALID_RESPONSE',
      });
    return { id: raw.id };
  }

  async createCreditNote(
    input: CreateCreditNoteInput,
  ): Promise<FacturapiInvoice> {
    const raw = await this.request<RawInvoice>('POST', '/invoices', {
      json: {
        type: 'E',
        customer: {
          legal_name: input.customer.legalName,
          tax_id: input.customer.taxId,
          tax_system: input.customer.taxSystem,
          address: { zip: input.customer.zip },
        },
        use: input.use,
        payment_form: input.paymentForm,
        payment_method: input.paymentMethod,
        related_documents: input.relatedDocuments,
        items: [
          {
            quantity: 1,
            product: {
              description: input.item.description,
              product_key: input.item.productKey,
              unit_key: input.item.unitKey,
              price: input.item.price,
              tax_included: true,
              taxes: [{ type: 'IVA', rate: input.item.taxRate }],
            },
          },
        ],
        idempotency_key: input.idempotencyKey,
        external_id: input.externalId,
      },
    });
    const invoice = toInvoice(raw);
    if (!invoice)
      throw new FacturapiError('Facturapi respondió sin el folio fiscal', {
        type: 'INVALID_RESPONSE',
      });
    return invoice;
  }

  async createInvoice(input: CreateInvoiceInput): Promise<FacturapiInvoice> {
    const { customer } = input;
    const raw = await this.request<RawInvoice>('POST', '/invoices', {
      json: {
        customer:
          'id' in customer
            ? customer.id
            : {
                legal_name: customer.legalName,
                tax_id: customer.taxId,
                tax_system: customer.taxSystem,
                email: customer.email,
                address: { zip: customer.zip },
              },
        use: input.use,
        payment_form: input.paymentForm,
        payment_method: input.paymentMethod,
        items: [
          {
            quantity: 1,
            product: {
              description: input.item.description,
              product_key: input.item.productKey,
              price: input.item.price,
              tax_included: true,
              taxes: [{ type: 'IVA', rate: input.item.taxRate }],
            },
          },
        ],
        idempotency_key: input.idempotencyKey,
        external_id: input.externalId,
      },
    });
    const invoice = toInvoice(raw);
    if (!invoice)
      // Sin uuid el CFDI no está timbrado (p. ej. intermitencia del SAT): el resultado no es definitivo.
      throw new FacturapiError('Facturapi respondió sin el folio fiscal', {
        type: 'INVALID_RESPONSE',
      });
    return invoice;
  }

  async createGlobalInvoice(
    input: CreateGlobalInvoiceInput,
  ): Promise<FacturapiInvoice> {
    const raw = await this.request<RawInvoice>('POST', '/invoices', {
      json: {
        customer: {
          legal_name: input.customer.legalName,
          tax_id: input.customer.taxId,
          tax_system: input.customer.taxSystem,
          address: { zip: input.customer.zip },
        },
        use: input.use,
        payment_form: input.paymentForm,
        payment_method: input.paymentMethod,
        global: input.global,
        items: input.items.map((item) => ({
          quantity: 1,
          product: {
            description: item.description,
            product_key: item.productKey,
            price: item.price,
            sku: item.sku,
            tax_included: true,
            taxes: [{ type: 'IVA', rate: item.taxRate }],
          },
        })),
        idempotency_key: input.idempotencyKey,
        external_id: input.externalId,
      },
    });
    const invoice = toInvoice(raw);
    if (!invoice)
      throw new FacturapiError('Facturapi respondió sin el folio fiscal', {
        type: 'INVALID_RESPONSE',
      });
    return invoice;
  }

  async findInvoiceByExternalId(
    externalId: string,
  ): Promise<FacturapiInvoice | null> {
    const result = await this.request<{ data?: RawInvoice[] }>(
      'GET',
      `/invoices?external_id=${encodeURIComponent(externalId)}&limit=5`,
    );
    for (const raw of result.data ?? []) {
      if (raw.external_id !== externalId) continue;
      const invoice = toInvoice(raw);
      if (invoice) return invoice;
    }
    return null;
  }

  async sendInvoiceEmail(invoiceId: string, email?: string): Promise<void> {
    await this.request<unknown>('POST', `/invoices/${invoiceId}/email`, {
      json: email ? { email } : {},
    });
  }

  async downloadInvoice(
    invoiceId: string,
    format: 'pdf' | 'xml',
  ): Promise<InvoiceFile> {
    const response = await this.fetchResponse(
      'GET',
      `/invoices/${invoiceId}/${format}`,
      {},
      '*/*',
    );
    if (!response.ok) throw await readHttpError(response);
    return {
      content: Buffer.from(await response.arrayBuffer()),
      contentType:
        response.headers.get('content-type') ??
        (format === 'pdf' ? 'application/pdf' : 'application/xml'),
    };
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
    const response = await this.fetchResponse(method, path, body);
    const text = await response.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = undefined;
    }

    if (!response.ok) throw httpError(response, json ?? {});
    if (json === undefined) {
      throw new FacturapiError('Facturapi respondió algo que no es JSON', {
        type: 'INVALID_RESPONSE',
        status: response.status,
      });
    }
    return json as T;
  }

  private async fetchResponse(
    method: 'GET' | 'POST' | 'PUT',
    path: string,
    body: { json?: object; form?: FormData },
    accept = 'application/json',
  ): Promise<Response> {
    try {
      return await this.options.fetch(`${this.options.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.options.userKey}`,
          Accept: accept,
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
  }
}

/** El error HTTP de Facturapi, con su mensaje y código si los mandó. */
function httpError(response: Response, parsed: unknown): FacturapiError {
  const error = (parsed as FacturapiErrorEnvelope | undefined) ?? {};
  return new FacturapiError(
    error.message ?? `Facturapi respondió HTTP ${response.status}`,
    { type: 'HTTP_ERROR', status: response.status, code: error.code },
  );
}

/** Lo mismo, leyendo el cuerpo (que puede no ser JSON) de la respuesta. */
async function readHttpError(response: Response): Promise<FacturapiError> {
  const text = await response.text();
  try {
    return httpError(response, text ? JSON.parse(text) : {});
  } catch {
    return httpError(response, {});
  }
}

/** Una factura timbrada; null si aún no tiene folio fiscal. */
function toInvoice(raw: RawInvoice): FacturapiInvoice | null {
  if (!raw.id || !raw.uuid) return null;
  return {
    id: raw.id,
    uuid: raw.uuid,
    total: raw.total ?? 0,
    ...(raw.date ? { date: raw.date } : {}),
  };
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
