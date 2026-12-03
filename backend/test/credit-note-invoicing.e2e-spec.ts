import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { FacturapiError } from '../src/modules/invoicing/errors/facturapi.error';
import { mexicoDate } from '../src/modules/invoicing/policies/global-invoice.policy';
import { AttemptLimiter } from '../src/modules/invoicing/policies/attempt-limiter.policy';
import { GlobalInvoicingRunner } from '../src/modules/invoicing/services/global-invoicing.runner';
import { FakeFacturapiClientFactory } from './fakes/fake-facturapi-client';
import { FakePeyClient } from './fakes/fake-pey-client';
import {
  createTestApp,
  loginAs,
  resetDatabase,
  resetThrottling,
  seedBusiness,
  seedUser,
} from './utils/test-app';

const CODE = 'ABCD2345';
const LEGAL = {
  legalName: 'Tacos Ana SA',
  taxId: 'TAN101010AB1',
  taxSystem: '601',
  zip: '44100',
};
const CUSTOMER = {
  legalName: 'Ana Pérez López',
  taxId: 'PELA800101AB1',
  taxSystem: '612',
  zip: '44940',
  email: 'ana.cliente@example.com',
  use: 'G03',
};
const EXPIRED =
  'Ya pasó el plazo para facturar esta compra. Pide tu factura directamente al negocio.';
const CLOSING =
  'Estamos cerrando la factura del día. Intenta de nuevo en unos minutos.';
const IN_PROGRESS = 'Estamos generando tu factura, intenta en un momento.';
const DAY_MS = 86_400_000;

const rejection = (message: string) =>
  new FacturapiError(message, { type: 'HTTP_ERROR', status: 400 });
const serverError = () =>
  new FacturapiError('Error interno', { type: 'HTTP_ERROR', status: 500 });

const SEQUENCE = ['createCustomer', 'createCreditNote', 'createInvoice'];

describe('Factura del cliente de una venta que va en la global (e2e)', () => {
  let app: INestApplication;
  let pey: FakePeyClient;
  let facturapi: FakeFacturapiClientFactory;
  let http: ReturnType<typeof request>;
  let db: DataSource;
  let runner: GlobalInvoicingRunner;
  let businessId: number;
  let sellerId: number;
  let adminToken: string;
  let sellerToken: string;
  let codeSeq = 0;

  beforeAll(async () => {
    ({ app, pey, facturapi } = await createTestApp());
    http = request(app.getHttpServer());
    db = app.get(DataSource);
    runner = app.get(GlobalInvoicingRunner);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    resetThrottling(app);
    app.get(AttemptLimiter).reset();
    await resetDatabase(app);
    pey.reset();
    facturapi.reset();
    codeSeq = 0;
    const business = await seedBusiness(app, { name: 'Tacos Ana' });
    businessId = business.id;
    const ana = await seedUser(app, business.id, {
      username: 'ana',
      name: 'Ana Vendedora',
      password: 'ana-12345',
    });
    sellerId = ana.id;
    adminToken = await loginAs(app, 'dueno', 'admin-12345');
    sellerToken = await loginAs(app, 'ana', 'ana-12345');
    await http
      .put('/businesses/me/invoicing/legal')
      .set({ Authorization: `Bearer ${adminToken}` })
      .send(LEGAL)
      .expect(200);
    await db.query(
      `UPDATE business_invoicing SET created_at = now() - interval '60 days' WHERE business_id = $1`,
      [businessId],
    );
  });

  const auth = () => ({ Authorization: `Bearer ${adminToken}` });
  const post = (code: string = CODE, body: object = CUSTOMER) =>
    http.post(`/public/invoicing/${code}`).send(body);
  const get = (code: string = CODE) => http.get(`/public/invoicing/${code}`);
  /** Corre la tarea diaria como si fuera mañana: cierra la global de hoy. */
  const closeToday = () => runner.runDaily(new Date(Date.now() + DAY_MS));
  /** Una hora después: ya venció el reintento de 1 minuto. */
  const retryLater = () => runner.retryDue(new Date(Date.now() + 3_600_000));

  async function seedSale(
    options: {
      amountCents?: number;
      tipCents?: number;
      code?: string | null;
      invoiceStatus?: string | null;
      paidAt?: Date;
    } = {},
  ): Promise<number> {
    const {
      amountCents = 11600,
      tipCents = 0,
      invoiceStatus = 'available',
      paidAt = new Date(Date.now() - 60_000),
    } = options;
    const code =
      options.code === undefined
        ? `COD${String(++codeSeq).padStart(5, '0')}`
        : options.code;
    const [row] = await db.query<{ id: number }[]>(
      `INSERT INTO charges (business_id, seller_id, payer_phone, amount_cents, tip_cents,
         concept, status, paid_via, paid_at, invoice_code, invoice_status)
       VALUES ($1, $2, '5512345678', $3, $4, NULL, 'paid', 'push', $5, $6, $7) RETURNING id`,
      [
        businessId,
        sellerId,
        amountCents,
        tipCents,
        paidAt,
        code,
        invoiceStatus,
      ],
    );
    return row.id;
  }

  /** Una venta de hoy que ya quedó dentro de la global (la tarea diaria corrió). */
  async function saleInGlobal(
    options: { amountCents?: number; tipCents?: number; code?: string } = {},
  ): Promise<number> {
    const id = await seedSale({ code: CODE, ...options });
    await closeToday();
    expect((await chargeRow(id)).invoice_status).toBe('in_global');
    return id;
  }

  interface ChargeRow {
    invoice_status: string | null;
    invoice_claimed_at: Date | null;
    invoice_error: string | null;
    invoice_retry_at: Date | null;
    facturapi_customer_id: string | null;
    invoice_use: string | null;
  }
  async function chargeRow(id: number): Promise<ChargeRow> {
    const [row] = await db.query<ChargeRow[]>(
      `SELECT invoice_status, invoice_claimed_at, invoice_error, invoice_retry_at,
              facturapi_customer_id, invoice_use FROM charges WHERE id = $1`,
      [id],
    );
    return row;
  }

  interface InvoiceRow {
    id: number;
    kind: string;
    status: string;
    uuid: string | null;
    total_cents: number;
    charge_id: number | null;
    related_invoice_id: number | null;
    customer_tax_id: string | null;
    linked: number[];
  }
  const invoices = (kind: string) =>
    db.query<InvoiceRow[]>(
      `SELECT i.id, i.kind, i.status, i.uuid, i.total_cents, i.charge_id, i.related_invoice_id,
              i.customer_tax_id,
              coalesce((SELECT array_agg(ic.charge_id) FROM invoice_charges ic WHERE ic.invoice_id = i.id), '{}') AS linked
         FROM invoices i WHERE i.kind = $1 ORDER BY i.id`,
      [kind],
    );

  /** Los métodos de Facturapi del flujo, en el orden en que se llamaron. */
  const sequence = () =>
    facturapi.calls.map((c) => c.method).filter((m) => SEQUENCE.includes(m));

  describe('flujo completo', () => {
    it('nota de crédito a público en general y luego la factura del cliente, en ese orden', async () => {
      const id = await saleInGlobal({ amountCents: 12000, tipCents: 400 });
      const [globalInvoice] = [...facturapi.globalInvoices.values()];

      const res = await post().expect(201);

      expect(sequence()).toEqual(SEQUENCE);
      // 0. El cliente se crea con sus datos fiscales.
      expect(facturapi.customers.size).toBe(1);
      const [customer] = [...facturapi.customers.values()];
      expect(customer.input).toEqual({
        legalName: CUSTOMER.legalName,
        taxId: CUSTOMER.taxId,
        taxSystem: CUSTOMER.taxSystem,
        zip: CUSTOMER.zip,
        email: CUSTOMER.email,
      });
      // 1. La nota disminuye la global.
      expect(facturapi.creditNoteAttempts).toHaveLength(1);
      const note = facturapi.creditNoteAttempts[0].input;
      expect(note).toEqual({
        customer: {
          legalName: 'PUBLICO EN GENERAL',
          taxId: 'XAXX010101000',
          taxSystem: '616',
          zip: '44100',
        },
        use: 'S01',
        paymentForm: '03',
        paymentMethod: 'PUE',
        relatedDocuments: [
          { relationship: '01', documents: [globalInvoice.uuid] },
        ],
        item: {
          description: `Venta facturada al cliente (código ${CODE})`,
          productKey: '84111506',
          unitKey: 'ACT',
          price: 116,
          taxRate: 0.16,
        },
        idempotencyKey: `cobrale-credit-${id}`,
        externalId: `cobrale-credit-${id}`,
      });
      // 2. La factura del cliente usa el cliente creado.
      expect(facturapi.invoiceAttempts).toHaveLength(1);
      const { input } = facturapi.invoiceAttempts[0];
      expect(input.customer).toEqual({ id: customer.id });
      expect(input.use).toBe('G03');
      expect(input.paymentForm).toBe('03');
      expect(input.paymentMethod).toBe('PUE');
      expect(input.item.price).toBe(116);
      expect(input.idempotencyKey).toBe(`cobrale-invoice-${id}`);
      expect(input.externalId).toBe(`cobrale-invoice-${id}`);
      expect(facturapi.emails).toEqual([
        {
          orgKey: expect.any(String) as string,
          invoiceId: expect.any(String) as string,
          email: CUSTOMER.email,
        },
      ]);

      // Respuesta y base de datos.
      const [customerInvoice] = [...facturapi.invoices.values()];
      expect(res.body).toEqual({
        invoice: {
          uuid: customerInvoice.uuid,
          total: 116,
          issuedAt: expect.any(String) as string,
          pdfUrl: `/public/invoicing/${CODE}/pdf`,
          xmlUrl: `/public/invoicing/${CODE}/xml`,
        },
      });
      const [globalRow] = await invoices('global');
      const [noteRow] = await invoices('credit_note');
      expect(noteRow).toMatchObject({
        status: 'valid',
        charge_id: id,
        related_invoice_id: globalRow.id,
        total_cents: 11600,
        customer_tax_id: 'XAXX010101000',
        linked: [id],
      });
      expect(noteRow.uuid).toBe([...facturapi.creditNotes.values()][0].uuid);
      expect(await invoices('customer')).toHaveLength(1);
      const row = await chargeRow(id);
      expect(row).toMatchObject({
        invoice_status: 'invoiced',
        invoice_claimed_at: null,
        invoice_error: null,
        invoice_retry_at: null,
        facturapi_customer_id: customer.id,
        invoice_use: 'G03',
      });
    });

    it('la nota usa la tasa de IVA con la que se timbró la global, aunque el negocio la cambie después', async () => {
      await saleInGlobal();
      const [globalRow] = await db.query<{ tax_rate: string }[]>(
        `SELECT tax_rate FROM invoices WHERE kind = 'global'`,
      );
      expect(Number(globalRow.tax_rate)).toBe(0.16);
      await db.query(
        `UPDATE business_invoicing SET tax_rate = 0 WHERE business_id = $1`,
        [businessId],
      );
      await post().expect(201);
      expect(facturapi.creditNoteAttempts[0].input.item.taxRate).toBe(0.16);
    });

    it('la descarga del cliente trae su factura (no la nota ni la global)', async () => {
      await saleInGlobal();
      await post().expect(201);
      const pdf = await http.get(`/public/invoicing/${CODE}/pdf`).expect(200);
      const [customerInvoice] = [...facturapi.invoices.values()];
      expect((pdf.body as Buffer).toString()).toContain(customerInvoice.uuid);
    });

    it('pedirla otra vez: 409 "ya tiene factura" y no se emite otra nota', async () => {
      await saleInGlobal();
      await post().expect(201);
      const res = await post().expect(409);
      expect(res.body).toMatchObject({
        message: 'Esta compra ya tiene factura.',
      });
      expect(facturapi.creditNotes.size).toBe(1);
      expect(facturapi.invoices.size).toBe(1);
      expect(await invoices('credit_note')).toHaveLength(1);
    });

    it('dos peticiones a la vez: una sola nota y la otra recibe 409', async () => {
      await saleInGlobal();
      const release = facturapi.holdCreditNotes();
      const first = post().then((r) => r);
      for (let i = 0; i < 100 && facturapi.creditNoteAttempts.length === 0; i++)
        await new Promise((r) => setTimeout(r, 10));
      expect(facturapi.creditNoteAttempts).toHaveLength(1);

      const second = await post().expect(409);
      expect(second.body).toMatchObject({ message: IN_PROGRESS });
      release();
      expect((await first).status).toBe(201);
      expect(facturapi.creditNotes.size).toBe(1);
      expect(facturapi.creditNoteAttempts).toHaveLength(1);
      expect(facturapi.invoices.size).toBe(1);
      expect(await invoices('credit_note')).toHaveLength(1);
    });

    it('una reserva de nota vieja (más de 2 minutos) se puede retomar', async () => {
      const id = await saleInGlobal();
      await db.query(
        `UPDATE charges SET invoice_status = 'crediting', invoice_claimed_at = now() - interval '3 minutes' WHERE id = $1`,
        [id],
      );
      await post().expect(201);
      expect(facturapi.creditNotes.size).toBe(1);
    });

    it('una reserva de nota reciente no se retoma', async () => {
      const id = await saleInGlobal();
      await db.query(
        `UPDATE charges SET invoice_status = 'crediting', invoice_claimed_at = now() WHERE id = $1`,
        [id],
      );
      const res = await post().expect(409);
      expect(res.body).toMatchObject({ message: IN_PROGRESS });
      expect(facturapi.creditNoteAttempts).toHaveLength(0);
    });

    it('si la nota ya estaba guardada (se cayó antes de marcar), no emite otra y sigue con la factura', async () => {
      const id = await saleInGlobal();
      await post().expect(201);
      // Se simula que el proceso murió justo después de guardar la nota.
      await db.query(
        `UPDATE charges SET invoice_status = 'crediting', invoice_claimed_at = now() - interval '3 minutes' WHERE id = $1`,
        [id],
      );
      await db.query(`DELETE FROM invoices WHERE kind = 'customer'`);
      facturapi.invoices.clear();
      await post().expect(201);
      expect(facturapi.creditNoteAttempts).toHaveLength(1);
      expect(facturapi.invoices.size).toBe(1);
    });
  });

  describe('paso 0: el cliente', () => {
    it('Facturapi no acepta sus datos (no coinciden con el SAT): 422 con su mensaje, sin nota y la venta sigue en la global', async () => {
      const id = await saleInGlobal();
      facturapi.failNext(
        'createCustomer',
        rejection('El nombre no coincide con el registrado en el SAT'),
      );
      const res = await post().expect(422);
      expect(res.body).toMatchObject({
        statusCode: 422,
        message: 'El nombre no coincide con el registrado en el SAT',
      });
      expect(sequence()).toEqual(['createCustomer']);
      expect(facturapi.creditNoteAttempts).toHaveLength(0);
      expect(await invoices('credit_note')).toHaveLength(0);
      expect(await chargeRow(id)).toMatchObject({
        invoice_status: 'in_global',
        invoice_claimed_at: null,
        facturapi_customer_id: null,
      });
    });

    it('datos que no pasan nuestras reglas: 422 por campo y sin llamar a Facturapi', async () => {
      await saleInGlobal();
      const calls = facturapi.calls.length;
      const res = await post(CODE, { ...CUSTOMER, zip: '12' }).expect(422);
      expect(res.body).toMatchObject({ field: 'zip' });
      expect(facturapi.calls).toHaveLength(calls);
    });

    it('Facturapi falla (5xx): 503 y nada cambia', async () => {
      const id = await saleInGlobal();
      facturapi.failNext('createCustomer', serverError());
      await post().expect(503);
      expect(facturapi.creditNoteAttempts).toHaveLength(0);
      expect((await chargeRow(id)).invoice_status).toBe('in_global');
      await post().expect(201);
    });

    it('un negocio que ya no puede timbrar: 503 y la venta sigue en la global', async () => {
      const id = await saleInGlobal();
      await db.query(
        `UPDATE business_invoicing SET org_key_sealed = NULL WHERE business_id = $1`,
        [businessId],
      );
      await post().expect(503);
      expect(facturapi.creditNoteAttempts).toHaveLength(0);
      expect((await chargeRow(id)).invoice_status).toBe('in_global');
    });
  });

  describe('paso 1: la nota de crédito', () => {
    it('Facturapi la rechaza (4xx): 422 con su mensaje y la venta vuelve a in_global', async () => {
      const id = await saleInGlobal();
      facturapi.failNext(
        'createCreditNote',
        rejection('La factura relacionada no existe'),
      );
      const res = await post().expect(422);
      expect(res.body).toMatchObject({
        message: 'La factura relacionada no existe',
      });
      expect(facturapi.invoiceAttempts).toHaveLength(0);
      expect(await chargeRow(id)).toMatchObject({
        invoice_status: 'in_global',
        invoice_claimed_at: null,
      });
      expect(await invoices('credit_note')).toHaveLength(0);
    });

    it('falla temporal (5xx): 503, vuelve a in_global y el reintento sí emite una sola nota', async () => {
      const id = await saleInGlobal();
      facturapi.failNext('createCreditNote', serverError());
      await post().expect(503);
      expect((await chargeRow(id)).invoice_status).toBe('in_global');
      await post().expect(201);
      expect(facturapi.creditNotes.size).toBe(1);
    });

    it('timeout con la nota ya timbrada: 503, y al reintentar el 409 de idempotencia se concilia sin duplicar', async () => {
      await saleInGlobal();
      facturapi.timeoutAfterStampingNextCreditNote();
      await post().expect(503);
      expect(facturapi.creditNotes.size).toBe(1);
      expect(await invoices('credit_note')).toHaveLength(0);

      await post().expect(201);
      expect(facturapi.creditNoteAttempts).toHaveLength(2);
      expect(facturapi.creditNotes.size).toBe(1);
      expect(facturapi.callsTo('findInvoiceByExternalId')).toHaveLength(1);
      const [noteRow] = await invoices('credit_note');
      expect(noteRow.uuid).toBe([...facturapi.creditNotes.values()][0].uuid);
      expect(facturapi.invoices.size).toBe(1);
    });
  });

  describe('paso 2: la factura del cliente', () => {
    it('Facturapi la rechaza (4xx) tras la nota: 422, la venta queda credited y el reintento solo timbra la factura', async () => {
      const id = await saleInGlobal();
      facturapi.failNext(
        'createInvoice',
        rejection('El uso de CFDI no aplica'),
      );
      const res = await post().expect(422);
      expect(res.body).toMatchObject({ message: 'El uso de CFDI no aplica' });
      expect(await chargeRow(id)).toMatchObject({
        invoice_status: 'credited',
        invoice_claimed_at: null,
        invoice_retry_at: null,
        invoice_error: 'El uso de CFDI no aplica',
      });
      expect(facturapi.creditNotes.size).toBe(1);

      // El portal sigue mostrándola disponible; el panel, en proceso.
      expect(
        (await get().expect(200)).body as { purchase: { status: string } },
      ).toMatchObject({ purchase: { status: 'available' } });
      const panel = await http.get(`/charges/${id}`).set(auth()).expect(200);
      expect(
        (panel.body as { charge: { invoicing: { status: string } } }).charge
          .invoicing,
      ).toMatchObject({ status: 'invoicing' });

      // La cronológica no la toca: solo el cliente decide reintentar.
      await retryLater();
      expect(facturapi.invoiceAttempts).toHaveLength(1);

      await post().expect(201);
      expect(facturapi.creditNoteAttempts).toHaveLength(1);
      expect(facturapi.invoiceAttempts).toHaveLength(2);
      expect(facturapi.invoices.size).toBe(1);
      expect(await invoices('credit_note')).toHaveLength(1);
      expect((await chargeRow(id)).invoice_status).toBe('invoiced');
    });

    it('al reintentar con otros datos, se valida de nuevo el cliente y se usa el nuevo', async () => {
      await saleInGlobal();
      facturapi.failNext(
        'createInvoice',
        rejection('El uso de CFDI no aplica'),
      );
      await post().expect(422);
      await post(CODE, { ...CUSTOMER, use: 'S01' }).expect(201);
      expect(facturapi.customers.size).toBe(2);
      expect(facturapi.invoiceAttempts.at(-1)?.input.use).toBe('S01');
      expect(facturapi.invoiceAttempts.at(-1)?.input.customer).toEqual({
        id: 'cus_fake_2',
      });
    });

    it('falla temporal (5xx): 503 y la tarea programada la reintenta con el mismo cliente y la misma clave', async () => {
      const id = await saleInGlobal();
      facturapi.failNext('createInvoice', serverError());
      await post().expect(503);
      const waiting = await chargeRow(id);
      expect(waiting).toMatchObject({
        invoice_status: 'credited',
        invoice_claimed_at: null,
        facturapi_customer_id: 'cus_fake_1',
        invoice_use: 'G03',
      });
      expect(waiting.invoice_retry_at).not.toBeNull();

      // Todavía no toca: pasó menos de un minuto.
      await runner.retryDue(new Date());
      expect(facturapi.invoiceAttempts).toHaveLength(1);

      await retryLater();
      expect(facturapi.invoiceAttempts).toHaveLength(2);
      const [first, retry] = facturapi.invoiceAttempts;
      expect(retry.input.idempotencyKey).toBe(first.input.idempotencyKey);
      expect(retry.input.customer).toEqual({ id: 'cus_fake_1' });
      expect(retry.input.use).toBe('G03');
      expect(retry.input.item).toEqual(first.input.item);
      // No se emitió otra nota ni se creó otro cliente.
      expect(facturapi.creditNoteAttempts).toHaveLength(1);
      expect(facturapi.customers.size).toBe(1);
      // El correo va al que Facturapi tiene del cliente.
      expect(facturapi.emails.at(-1)?.email).toBeUndefined();
      expect(await chargeRow(id)).toMatchObject({
        invoice_status: 'invoiced',
        invoice_retry_at: null,
        invoice_error: null,
      });
      expect(await invoices('customer')).toHaveLength(1);
      // El cliente puede bajar su factura con el código.
      await http.get(`/public/invoicing/${CODE}/pdf`).expect(200);
    });

    it('timeout con la factura ya timbrada: 503 y la tarea concilia el 409 sin duplicar', async () => {
      const id = await saleInGlobal();
      facturapi.timeoutAfterStampingNext();
      await post().expect(503);
      expect(facturapi.invoices.size).toBe(1);
      expect((await chargeRow(id)).invoice_status).toBe('credited');

      await retryLater();
      expect(facturapi.invoiceAttempts).toHaveLength(2);
      expect(facturapi.invoices.size).toBe(1);
      expect(facturapi.callsTo('findInvoiceByExternalId')).toHaveLength(1);
      expect((await chargeRow(id)).invoice_status).toBe('invoiced');
      const [row] = await invoices('customer');
      expect(row.uuid).toBe([...facturapi.invoices.values()][0].uuid);
    });

    it('409 sin factura que conciliar: sigue credited, pendiente de conciliar', async () => {
      const id = await saleInGlobal();
      facturapi.timeoutAfterStampingNext();
      await post().expect(503);
      facturapi.failNext('findInvoiceByExternalId', serverError());
      await retryLater();
      expect(await chargeRow(id)).toMatchObject({
        invoice_status: 'credited',
        invoice_error: 'pendiente de conciliar',
      });
      expect(facturapi.invoices.size).toBe(1);
    });

    it('pendiente de conciliar: espera creciente (1, 5, 15 min…) y al lograrlo se reinicia', async () => {
      const id = await saleInGlobal();
      facturapi.timeoutAfterStampingNext();
      await post().expect(503);

      const minutesLeft = async () => {
        const [r] = await db.query<{ m: number; a: number }[]>(
          `SELECT extract(epoch FROM invoice_retry_at - now()) / 60 AS m,
                  invoice_retry_attempts AS a FROM charges WHERE id = $1`,
          [id],
        );
        return r;
      };
      // Intento 1: 1 minuto; intento 2: 5; intento 3: 15.
      const expected = [
        [0.5, 1.01, 1],
        [4, 5.01, 2],
        [14, 15.01, 3],
      ];
      for (const [min, max, attempts] of expected) {
        facturapi.failNext('findInvoiceByExternalId', serverError());
        await retryLater();
        const r = await minutesLeft();
        expect(r.a).toBe(attempts);
        expect(Number(r.m)).toBeGreaterThan(min);
        expect(Number(r.m)).toBeLessThan(max);
      }
      // Todavía no toca: no se reintenta antes de tiempo.
      const attempts = facturapi.invoiceAttempts.length;
      await runner.retryDue(new Date());
      expect(facturapi.invoiceAttempts).toHaveLength(attempts);

      // Al conciliar se guarda la factura y el contador se reinicia.
      await retryLater();
      expect(await chargeRow(id)).toMatchObject({
        invoice_status: 'invoiced',
        invoice_retry_at: null,
      });
      const [row] = await db.query<{ a: number }[]>(
        `SELECT invoice_retry_attempts AS a FROM charges WHERE id = $1`,
        [id],
      );
      expect(row.a).toBe(0);
    });

    it('con la nota emitida y sin reintento programado (se cayó el proceso), la tarea la retoma al vencer la reserva', async () => {
      const id = await saleInGlobal();
      facturapi.failNext('createInvoice', serverError());
      await post().expect(503);
      await db.query(
        `UPDATE charges SET invoice_claimed_at = now() - interval '3 minutes', invoice_retry_at = now() - interval '1 minute' WHERE id = $1`,
        [id],
      );
      await runner.retryDue(new Date());
      expect((await chargeRow(id)).invoice_status).toBe('invoiced');
    });
  });

  describe('plazo y estados', () => {
    it('fuera del plazo (más de 3 meses): 422 y no se toca nada', async () => {
      const id = await saleInGlobal();
      await db.query(
        `UPDATE charges SET paid_at = now() - interval '100 days' WHERE id = $1`,
        [id],
      );
      const res = await post().expect(422);
      expect(res.body).toMatchObject({ statusCode: 422, message: EXPIRED });
      expect(facturapi.callsTo('createCustomer')).toHaveLength(0);
      expect(facturapi.creditNoteAttempts).toHaveLength(0);
      expect((await chargeRow(id)).invoice_status).toBe('in_global');
    });

    it('una venta con la nota ya emitida se puede terminar aunque haya pasado el plazo', async () => {
      const id = await saleInGlobal();
      facturapi.failNext(
        'createInvoice',
        rejection('El uso de CFDI no aplica'),
      );
      await post().expect(422);
      await db.query(
        `UPDATE charges SET paid_at = now() - interval '100 days' WHERE id = $1`,
        [id],
      );
      await post().expect(201);
      expect(facturapi.creditNoteAttempts).toHaveLength(1);
    });

    it('una venta reservada para la global (en proceso): 409 y no se llama a Facturapi', async () => {
      await seedSale({ invoiceStatus: 'in_global_pending', code: CODE });
      const calls = facturapi.calls.length;
      const res = await post().expect(409);
      expect(res.body).toMatchObject({ statusCode: 409, message: CLOSING });
      expect(facturapi.calls).toHaveLength(calls);
    });

    it('GET: in_global dentro del plazo = available; fuera = expired; ya facturada = invoiced', async () => {
      const id = await saleInGlobal();
      expect((await get().expect(200)).body).toMatchObject({
        purchase: { status: 'available', invoice: null },
      });
      await db.query(
        `UPDATE charges SET paid_at = now() - interval '100 days' WHERE id = $1`,
        [id],
      );
      expect((await get().expect(200)).body).toMatchObject({
        purchase: { status: 'expired' },
      });
      await db.query(
        `UPDATE charges SET paid_at = now() - interval '1 minute' WHERE id = $1`,
        [id],
      );
      await post().expect(201);
      const done = await get().expect(200);
      expect(done.body).toMatchObject({
        purchase: { status: 'invoiced', invoice: { total: 116 } },
      });
    });

    it('GET: los estados internos crediting y credited no se exponen (se ven available)', async () => {
      const id = await saleInGlobal();
      for (const status of ['crediting', 'credited']) {
        await db.query(
          `UPDATE charges SET invoice_status = $2, invoice_claimed_at = now() WHERE id = $1`,
          [id, status],
        );
        const res = await get().expect(200);
        expect(JSON.stringify(res.body)).not.toContain(status);
        expect(res.body).toMatchObject({ purchase: { status: 'available' } });
      }
    });

    it('el panel ve in_global, luego invoiced con la nota de crédito', async () => {
      const id = await saleInGlobal();
      const before = await http.get(`/charges/${id}`).set(auth()).expect(200);
      expect(
        (before.body as { charge: { invoicing: unknown } }).charge.invoicing,
      ).toMatchObject({ status: 'in_global', creditNote: null });

      await post().expect(201);
      const after = await http.get(`/charges/${id}`).set(auth()).expect(200);
      const [note] = [...facturapi.creditNotes.values()];
      expect(
        (after.body as { charge: { invoicing: unknown } }).charge.invoicing,
      ).toMatchObject({
        status: 'invoiced',
        creditNote: { uuid: note.uuid },
      });
      const list = await http.get('/charges').set(auth()).expect(200);
      expect(
        (list.body as { charges: { invoicing: unknown }[] }).charges[0]
          .invoicing,
      ).toMatchObject({ creditNote: { uuid: note.uuid } });
    });
  });

  describe('ventas credited abandonadas', () => {
    it('una venta vieja (pagada hace 20 días) con la nota de más de 3 días sin factura vuelve y entra a la siguiente global; una nueva solicitud emite otra nota', async () => {
      const id = await saleInGlobal();
      facturapi.failNext(
        'createInvoice',
        rejection('El uso de CFDI no aplica'),
      );
      await post().expect(422);
      await db.query(
        `UPDATE invoices SET created_at = now() - interval '4 days' WHERE kind = 'credit_note'`,
      );
      await db.query(
        `UPDATE charges SET paid_at = now() - interval '20 days' WHERE id = $1`,
        [id],
      );

      // Se libera hoy con fecha de reingreso; la global de ese día sale al día siguiente.
      await closeToday();
      expect(await invoices('global')).toHaveLength(1);
      const released = await chargeRow(id);
      expect(released).toMatchObject({
        invoice_status: 'available',
        invoice_error: null,
        facturapi_customer_id: null,
        invoice_retry_at: null,
      });
      const [due] = await db.query<{ due: string }[]>(
        `SELECT to_char(global_due_date, 'YYYY-MM-DD') AS due FROM charges WHERE id = $1`,
        [id],
      );
      expect(due.due).toBe(mexicoDate(new Date(Date.now() + DAY_MS)));

      await runner.runDaily(new Date(Date.now() + 2 * DAY_MS));

      const globals = await invoices('global');
      expect(globals).toHaveLength(2);
      expect(globals[1].linked).toEqual([id]);
      expect((await chargeRow(id)).invoice_status).toBe('in_global');
      // La nota anterior sigue valiendo (disminuyó la primera global).
      expect(await invoices('credit_note')).toHaveLength(1);

      // Pagada hace 20 días puede caer en otro mes: se pone dentro del plazo para pedirla.
      await db.query(
        `UPDATE charges SET paid_at = now() - interval '1 minute' WHERE id = $1`,
        [id],
      );
      await post().expect(201);
      const notes = await invoices('credit_note');
      expect(notes).toHaveLength(2);
      expect(notes.map((n) => n.related_invoice_id)).toEqual(
        globals.map((g) => g.id),
      );
      expect(facturapi.creditNoteAttempts[1].input.idempotencyKey).toBe(
        `cobrale-credit-${id}-2`,
      );
      expect(
        facturapi.creditNoteAttempts[1].input.relatedDocuments[0].documents,
      ).toEqual([globals[1].uuid]);
    });

    it('con la nota de menos de 3 días sigue credited', async () => {
      const id = await saleInGlobal();
      facturapi.failNext(
        'createInvoice',
        rejection('El uso de CFDI no aplica'),
      );
      await post().expect(422);
      await db.query(
        `UPDATE invoices SET created_at = now() - interval '1 day' WHERE kind = 'credit_note'`,
      );
      await closeToday();
      expect((await chargeRow(id)).invoice_status).toBe('credited');
      expect(await invoices('global')).toHaveLength(1);
    });
  });

  describe('administración', () => {
    it('GET /businesses/me/invoicing/globals trae las notas de cada global y el total neto', async () => {
      await seedSale({ code: CODE, amountCents: 11600 });
      await seedSale({ code: 'WXYZ2345', amountCents: 5000 });
      await closeToday();
      await post().expect(201);

      const res = await http
        .get('/businesses/me/invoicing/globals')
        .set(auth())
        .expect(200);
      const { globals } = res.body as {
        globals: {
          id: number;
          total: number;
          netTotal: number;
          creditNotes: unknown[];
        }[];
      };
      expect(globals).toHaveLength(1);
      const [note] = [...facturapi.creditNotes.values()];
      const [noteRow] = await invoices('credit_note');
      expect(globals[0]).toMatchObject({ total: 166, netTotal: 50 });
      expect(globals[0].creditNotes).toEqual([
        {
          id: noteRow.id,
          uuid: note.uuid,
          total: 116,
          code: CODE,
          issuedAt: expect.any(String) as string,
        },
      ]);
    });

    it('una global sin notas: creditNotes vacío y netTotal igual al total', async () => {
      await seedSale();
      await closeToday();
      const res = await http
        .get('/businesses/me/invoicing/globals')
        .set(auth())
        .expect(200);
      expect((res.body as { globals: unknown[] }).globals[0]).toMatchObject({
        total: 116,
        netTotal: 116,
        creditNotes: [],
      });
    });

    it('las notas canceladas no restan', async () => {
      await saleInGlobal();
      await post().expect(201);
      await db.query(
        `UPDATE invoices SET status = 'cancelled' WHERE kind = 'credit_note'`,
      );
      const res = await http
        .get('/businesses/me/invoicing/globals')
        .set(auth())
        .expect(200);
      expect((res.body as { globals: unknown[] }).globals[0]).toMatchObject({
        total: 116,
        netTotal: 116,
        creditNotes: [],
      });
    });

    it('descarga genérica: la factura del cliente, la global y la nota, con su nombre', async () => {
      await saleInGlobal();
      await post().expect(201);
      const [globalRow] = await invoices('global');
      const [noteRow] = await invoices('credit_note');
      const [customerRow] = await invoices('customer');

      const pdf = await http
        .get(`/businesses/me/invoicing/invoices/${noteRow.id}/pdf`)
        .set(auth())
        .expect(200);
      expect(pdf.headers['content-type']).toContain('application/pdf');
      expect(pdf.headers['content-disposition']).toBe(
        `attachment; filename="nota-de-credito-${noteRow.uuid}.pdf"`,
      );
      expect((pdf.body as Buffer).toString()).toContain(noteRow.uuid);

      const xml = await http
        .get(`/businesses/me/invoicing/invoices/${customerRow.id}/xml`)
        .set(auth())
        .expect(200);
      expect(xml.headers['content-disposition']).toBe(
        `attachment; filename="factura-${customerRow.uuid}.xml"`,
      );
      expect(xml.headers['content-type']).toContain('application/xml');

      const global = await http
        .get(`/businesses/me/invoicing/invoices/${globalRow.id}/pdf`)
        .set(auth())
        .expect(200);
      expect(global.headers['content-disposition']).toMatch(
        /^attachment; filename="factura-global-\d{4}-\d{2}-\d{2}\.pdf"$/,
      );
      // Las rutas de globales de siempre siguen funcionando.
      await http
        .get(`/businesses/me/invoicing/globals/${globalRow.id}/pdf`)
        .set(auth())
        .expect(200);
    });

    it('descarga genérica: id inexistente, de otro negocio o sin timbrar = 404; no admin = 403; sin sesión = 401', async () => {
      await saleInGlobal();
      await post().expect(201);
      await http
        .get('/businesses/me/invoicing/invoices/99999/pdf')
        .set(auth())
        .expect(404);
      const other = await seedBusiness(app, {
        name: 'Otro',
        adminUsername: 'otro',
      });
      const [foreign] = await db.query<{ id: number }[]>(
        `INSERT INTO invoices (business_id, kind, facturapi_id, uuid, total_cents, status)
         VALUES ($1, 'customer', 'inv_fake_ajena', 'uuid-ajena', 100, 'valid') RETURNING id`,
        [other.id],
      );
      await http
        .get(`/businesses/me/invoicing/invoices/${foreign.id}/pdf`)
        .set(auth())
        .expect(404);
      const [noteRow] = await invoices('credit_note');
      await http
        .get(`/businesses/me/invoicing/invoices/${noteRow.id}/pdf`)
        .set({ Authorization: `Bearer ${sellerToken}` })
        .expect(403);
      await http
        .get(`/businesses/me/invoicing/invoices/${noteRow.id}/pdf`)
        .expect(401);
      await http
        .get('/businesses/me/invoicing/invoices/abc/pdf')
        .set(auth())
        .expect(400);
    });

    it('descarga genérica: si Facturapi no responde, 503', async () => {
      await saleInGlobal();
      await post().expect(201);
      const [noteRow] = await invoices('credit_note');
      facturapi.failNext('downloadInvoice', serverError());
      await http
        .get(`/businesses/me/invoicing/invoices/${noteRow.id}/pdf`)
        .set(auth())
        .expect(503);
    });
  });
});
