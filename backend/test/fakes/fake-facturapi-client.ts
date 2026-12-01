import { FacturapiError } from '../../src/modules/invoicing/errors/facturapi.error';
import type {
  CertificateInput,
  CreateCreditNoteInput,
  CreateGlobalInvoiceInput,
  CreateInvoiceInput,
  CustomerInput,
  FacturapiInvoice,
  FacturapiInvoicesApi,
  InvoiceFile,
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
  | 'getOrganization'
  | 'createInvoice'
  | 'createCustomer'
  | 'createCreditNote'
  | 'createGlobalInvoice'
  | 'findInvoiceByExternalId'
  | 'sendInvoiceEmail'
  | 'downloadInvoice';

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

/** Una factura que el fake "timbró". */
export interface FakeInvoice extends FacturapiInvoice {
  /** Llave de la organización con la que se creó. */
  orgKey: string;
  input: CreateInvoiceInput;
}

/** Una factura global que el fake "timbró". */
export interface FakeGlobalInvoice extends FacturapiInvoice {
  orgKey: string;
  input: CreateGlobalInvoiceInput;
}

/** Una nota de crédito (egreso) que el fake "timbró". */
export interface FakeCreditNote extends FacturapiInvoice {
  orgKey: string;
  input: CreateCreditNoteInput;
}

/** Un cliente que el fake "creó" (con la llave de la organización). */
export interface FakeCustomer {
  id: string;
  orgKey: string;
  input: CustomerInput;
}

export interface FakeEmail {
  orgKey: string;
  invoiceId: string;
  /** undefined = al correo del cliente registrado en Facturapi. */
  email: string | undefined;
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
  /** Facturas timbradas, por id. */
  readonly invoices = new Map<string, FakeInvoice>();
  /** Cada intento de crear factura (aunque falle), con la llave usada. */
  readonly invoiceAttempts: { orgKey: string; input: CreateInvoiceInput }[] =
    [];
  /** Cada intento de crear una global (aunque falle). */
  readonly globalAttempts: {
    orgKey: string;
    input: CreateGlobalInvoiceInput;
  }[] = [];
  /** Globales timbradas, por id. */
  readonly globalInvoices = new Map<string, FakeGlobalInvoice>();
  /** Notas de crédito timbradas, por id. */
  readonly creditNotes = new Map<string, FakeCreditNote>();
  /** Cada intento de crear una nota (aunque falle). */
  readonly creditNoteAttempts: {
    orgKey: string;
    input: CreateCreditNoteInput;
  }[] = [];
  /** Clientes creados, por id. */
  readonly customers = new Map<string, FakeCustomer>();
  readonly emails: FakeEmail[] = [];
  private nextId = 1;
  private nextCustomer = 1;
  private loseNextCreditNoteResponse = false;
  private creditNoteGate: Promise<void> | null = null;
  private nextInvoice = 1;
  private liveKeys = 0;
  private loseNextInvoiceResponse = false;
  private invoiceGate: Promise<void> | null = null;
  private readonly failures = new Map<FakeMethod, FacturapiError>();
  private gate: Promise<void> | null = null;

  failNext(method: FakeMethod, error: FacturapiError): void {
    this.failures.set(method, error);
  }

  /** La siguiente factura se timbra pero la respuesta se pierde (timeout): el resultado queda desconocido. */
  timeoutAfterStampingNext(): void {
    this.loseNextInvoiceResponse = true;
  }

  /** La siguiente nota se timbra pero la respuesta se pierde (timeout). */
  timeoutAfterStampingNextCreditNote(): void {
    this.loseNextCreditNoteResponse = true;
  }

  /** Las creaciones de nota de crédito esperan hasta llamar a la función devuelta. */
  holdCreditNotes(): () => void {
    let release!: () => void;
    this.creditNoteGate = new Promise<void>((resolve) => (release = resolve));
    return () => {
      release();
      this.creditNoteGate = null;
    };
  }

  /** Las creaciones de factura esperan hasta llamar a la función devuelta. */
  holdInvoices(): () => void {
    let release!: () => void;
    this.invoiceGate = new Promise<void>((resolve) => (release = resolve));
    return () => {
      release();
      this.invoiceGate = null;
    };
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
    this.invoices.clear();
    this.invoiceAttempts.length = 0;
    this.globalAttempts.length = 0;
    this.globalInvoices.clear();
    this.creditNotes.clear();
    this.creditNoteAttempts.length = 0;
    this.customers.clear();
    this.nextCustomer = 1;
    this.loseNextCreditNoteResponse = false;
    this.creditNoteGate = null;
    this.emails.length = 0;
    this.nextInvoice = 1;
    this.loseNextInvoiceResponse = false;
    this.invoiceGate = null;
    this.failures.clear();
    this.nextId = 1;
    this.liveKeys = 0;
    this.gate = null;
  }

  /** Cliente de facturas con la llave de una organización. */
  createInvoices(orgKey: string): FacturapiInvoicesApi {
    const enter = (method: FakeMethod) => {
      this.calls.push({ method, userKey: orgKey });
      const error = this.failures.get(method);
      if (error) {
        this.failures.delete(method);
        throw error;
      }
    };
    const toInvoice = (i: FacturapiInvoice): FacturapiInvoice => ({
      id: i.id,
      uuid: i.uuid,
      total: i.total,
      date: i.date,
    });
    return {
      createInvoice: async (input) => {
        this.invoiceAttempts.push({ orgKey, input });
        if (this.invoiceGate) await this.invoiceGate;
        enter('createInvoice');
        const duplicate = this.keyInUse(input.idempotencyKey);
        if (duplicate)
          throw new FacturapiError(
            'La clave de idempotencia (idempotency_key) ya está siendo usada.',
            { type: 'HTTP_ERROR', status: 409, code: 'idempotency_key_in_use' },
          );
        const n = this.nextInvoice++;
        const invoice: FakeInvoice = {
          id: `inv_fake_${n}`,
          uuid: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
          total: input.item.price,
          date: new Date().toISOString(),
          orgKey,
          input,
        };
        this.invoices.set(invoice.id, invoice);
        if (this.loseNextInvoiceResponse) {
          this.loseNextInvoiceResponse = false;
          throw new FacturapiError('Facturapi tardó demasiado en responder', {
            type: 'TIMEOUT',
          });
        }
        return toInvoice(invoice);
      },
      createCustomer: (input) => {
        enter('createCustomer');
        const id = `cus_fake_${this.nextCustomer++}`;
        this.customers.set(id, { id, orgKey, input });
        return Promise.resolve({ id });
      },
      createCreditNote: async (input) => {
        this.creditNoteAttempts.push({ orgKey, input });
        if (this.creditNoteGate) await this.creditNoteGate;
        enter('createCreditNote');
        if (this.keyInUse(input.idempotencyKey))
          throw new FacturapiError(
            'La clave de idempotencia (idempotency_key) ya está siendo usada.',
            { type: 'HTTP_ERROR', status: 409, code: 'idempotency_key_in_use' },
          );
        const n = this.nextInvoice++;
        const note: FakeCreditNote = {
          id: `inv_fake_n_${n}`,
          uuid: `00000000-0000-4000-a000-${String(n).padStart(12, '0')}`,
          total: input.item.price,
          date: new Date().toISOString(),
          orgKey,
          input,
        };
        this.creditNotes.set(note.id, note);
        if (this.loseNextCreditNoteResponse) {
          this.loseNextCreditNoteResponse = false;
          throw new FacturapiError('Facturapi tardó demasiado en responder', {
            type: 'TIMEOUT',
          });
        }
        return toInvoice(note);
      },
      createGlobalInvoice: async (input) => {
        this.globalAttempts.push({ orgKey, input });
        if (this.invoiceGate) await this.invoiceGate;
        enter('createGlobalInvoice');
        if (this.keyInUse(input.idempotencyKey))
          throw new FacturapiError(
            'La clave de idempotencia (idempotency_key) ya está siendo usada.',
            { type: 'HTTP_ERROR', status: 409, code: 'idempotency_key_in_use' },
          );
        const n = this.nextInvoice++;
        const invoice: FakeGlobalInvoice = {
          id: `inv_fake_g_${n}`,
          uuid: `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`,
          total:
            Math.round(
              input.items.reduce((sum, item) => sum + item.price * 100, 0),
            ) / 100,
          date: new Date().toISOString(),
          orgKey,
          input,
        };
        this.globalInvoices.set(invoice.id, invoice);
        if (this.loseNextInvoiceResponse) {
          this.loseNextInvoiceResponse = false;
          throw new FacturapiError('Facturapi tardó demasiado en responder', {
            type: 'TIMEOUT',
          });
        }
        return toInvoice(invoice);
      },
      findInvoiceByExternalId: (externalId) => {
        enter('findInvoiceByExternalId');
        const found =
          [...this.invoices.values()].find(
            (i) => i.input.externalId === externalId,
          ) ??
          [...this.globalInvoices.values()].find(
            (i) => i.input.externalId === externalId,
          ) ??
          [...this.creditNotes.values()].find(
            (i) => i.input.externalId === externalId,
          );
        return Promise.resolve(found ? toInvoice(found) : null);
      },
      sendInvoiceEmail: (invoiceId, email) => {
        enter('sendInvoiceEmail');
        this.emails.push({ orgKey, invoiceId, email });
        return Promise.resolve();
      },
      downloadInvoice: (invoiceId, format): Promise<InvoiceFile> => {
        enter('downloadInvoice');
        const invoice =
          this.invoices.get(invoiceId) ??
          this.globalInvoices.get(invoiceId) ??
          this.creditNotes.get(invoiceId);
        if (!invoice)
          throw new FacturapiError('Factura no encontrada', {
            type: 'HTTP_ERROR',
            status: 404,
          });
        return Promise.resolve(
          format === 'pdf'
            ? {
                content: Buffer.from(`%PDF-1.4 ficticio ${invoice.uuid}`),
                contentType: 'application/pdf',
              }
            : {
                content: Buffer.from(
                  `<cfdi:Comprobante UUID="${invoice.uuid}"/>`,
                ),
                contentType: 'application/xml',
              },
        );
      },
    };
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

  private keyInUse(key: string): boolean {
    return (
      [...this.invoices.values()].some((i) => i.input.idempotencyKey === key) ||
      [...this.globalInvoices.values()].some(
        (i) => i.input.idempotencyKey === key,
      ) ||
      [...this.creditNotes.values()].some((i) => i.input.idempotencyKey === key)
    );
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
