import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { FacturapiError } from '../src/modules/invoicing/errors/facturapi.error';
import {
  mexicoDate,
  shiftDate,
} from '../src/modules/invoicing/policies/global-invoice.policy';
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
const CLOSING_MESSAGE =
  'Estamos cerrando la factura del día. Intenta de nuevo en unos minutos.';

const rejection = (message: string) =>
  new FacturapiError(message, { type: 'HTTP_ERROR', status: 400 });
const serverError = () =>
  new FacturapiError('Error interno', { type: 'HTTP_ERROR', status: 500 });

const today = mexicoDate(new Date());
const yesterday = shiftDate(today, -1);
/** Mediodía en la Ciudad de México (UTC-6, sin horario de verano). */
const noon = (day: string) => new Date(`${day}T18:00:00.000Z`);

interface GlobalRow {
  id: number;
  status: string;
  part: number;
  uuid: string | null;
  facturapi_id: string | null;
  attempts: number;
  error: string | null;
  retry_at: Date | null;
  period: string;
  sales: number;
  total_cents: number;
}

describe('Factura global diaria (e2e)', () => {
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
    // Activó la facturación hace tiempo: sus ventas recientes ya cuentan.
    await db.query(
      `UPDATE business_invoicing SET created_at = now() - interval '60 days' WHERE business_id = $1`,
      [businessId],
    );
  });

  async function seedSale(
    options: {
      paidAt?: Date;
      status?: 'paid' | 'pending';
      invoiceStatus?: string | null;
      amountCents?: number;
      tipCents?: number;
      concept?: string | null;
      code?: string | null;
      business?: number;
    } = {},
  ): Promise<number> {
    const {
      paidAt = noon(yesterday),
      status = 'paid',
      invoiceStatus = 'available',
      amountCents = 15000,
      tipCents = 0,
      concept = null,
      business = businessId,
    } = options;
    const code =
      options.code === undefined
        ? `COD${String(++codeSeq).padStart(5, '0')}`
        : options.code;
    const [row] = await db.query<{ id: number }[]>(
      `INSERT INTO charges (business_id, seller_id, payer_phone, amount_cents, tip_cents,
         concept, status, paid_via, paid_at, invoice_code, invoice_status)
       VALUES ($1, $2, '5512345678', $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [
        business,
        sellerId,
        amountCents,
        tipCents,
        concept,
        status,
        status === 'paid' ? 'push' : null,
        status === 'paid' ? paidAt : null,
        code,
        invoiceStatus,
      ],
    );
    return row.id;
  }

  const auth = () => ({ Authorization: `Bearer ${adminToken}` });

  async function globals(): Promise<GlobalRow[]> {
    return db.query<GlobalRow[]>(
      `SELECT i.id, i.status, i.part, i.uuid, i.facturapi_id, i.attempts, i.error, i.retry_at,
              to_char(i.period_date, 'YYYY-MM-DD') AS period, i.total_cents,
              (SELECT count(*)::int FROM invoice_charges ic WHERE ic.invoice_id = i.id) AS sales
         FROM invoices i WHERE i.kind = 'global' ORDER BY i.period_date, i.part, i.id`,
    );
  }

  async function statusOf(chargeId: number): Promise<string | null> {
    const [row] = await db.query<{ invoice_status: string | null }[]>(
      `SELECT invoice_status FROM charges WHERE id = $1`,
      [chargeId],
    );
    return row.invoice_status;
  }

  describe('selección de ventas', () => {
    it('emite la global de ayer con las ventas correctas: sin propina, sin facturadas, sin las de hoy', async () => {
      const a = await seedSale({
        amountCents: 11600,
        tipCents: 1600,
        concept: 'Tacos',
        code: 'ABCD2345',
      });
      const b = await seedSale({
        amountCents: 5000,
        invoiceStatus: null,
        code: null,
      });
      const invoiced = await seedSale({ invoiceStatus: 'invoiced' });
      const invoicing = await seedSale({ invoiceStatus: 'invoicing' });
      const todays = await seedSale({ paidAt: noon(today) });
      const unpaid = await seedSale({ status: 'pending' });
      const before = await seedSale({
        paidAt: new Date(Date.now() - 90 * 86_400_000),
      });
      await db.query(
        `UPDATE business_invoicing SET created_at = $2 WHERE business_id = $1`,
        [businessId, new Date(Date.now() - 5 * 86_400_000)],
      );
      await db.query(`UPDATE charges SET paid_at = $2 WHERE id = $1`, [
        before,
        new Date(Date.now() - 6 * 86_400_000),
      ]);

      await runner.runDaily(new Date());

      expect(facturapi.globalAttempts).toHaveLength(1);
      const { input } = facturapi.globalAttempts[0];
      expect(input.customer).toEqual({
        legalName: 'PUBLICO EN GENERAL',
        taxId: 'XAXX010101000',
        taxSystem: '616',
        zip: '44100',
      });
      expect(input.use).toBe('S01');
      expect(input.paymentForm).toBe('03');
      expect(input.paymentMethod).toBe('PUE');
      expect(input.global.periodicity).toBe('day');
      expect(input.global.months).toBe(yesterday.slice(5, 7));
      expect(input.global.year).toBe(Number(yesterday.slice(0, 4)));
      expect(input.idempotencyKey).toBe(
        `cobrale-global-${businessId}-${yesterday}-1`,
      );
      expect(input.externalId).toBe(input.idempotencyKey);
      expect(input.items).toEqual([
        {
          description: 'Tacos',
          productKey: '90101501',
          price: 100,
          taxRate: 0.16,
          sku: 'ABCD2345',
        },
        {
          description: 'Consumo',
          productKey: '90101501',
          price: 50,
          taxRate: 0.16,
          sku: `CB-${b}`,
        },
      ]);

      const [row] = await globals();
      expect(row).toMatchObject({
        status: 'valid',
        part: 1,
        period: yesterday,
        sales: 2,
        total_cents: 15000,
      });
      expect(row.uuid).toBeTruthy();
      expect(await statusOf(a)).toBe('in_global');
      expect(await statusOf(b)).toBe('in_global');
      expect(await statusOf(invoiced)).toBe('invoiced');
      expect(await statusOf(invoicing)).toBe('invoicing');
      expect(await statusOf(todays)).toBe('available');
      expect(await statusOf(unpaid)).toBe('available');
      // Pagada antes de activar la facturación (hace 6 días; activó hace 5): no entra.
      expect(await statusOf(before)).toBe('available');
    });

    it('respeta los bordes de medianoche en la Ciudad de México', async () => {
      const first = await seedSale({
        paidAt: new Date(`${yesterday}T06:00:00.000Z`),
      });
      const last = await seedSale({
        paidAt: new Date(`${today}T05:59:59.000Z`),
      });
      const dayBefore = await seedSale({
        paidAt: new Date(`${yesterday}T05:59:59.000Z`),
      });
      const next = await seedSale({
        paidAt: new Date(`${today}T06:00:00.000Z`),
      });

      await runner.runDaily(new Date());

      expect(await statusOf(first)).toBe('in_global');
      expect(await statusOf(last)).toBe('in_global');
      // La del día anterior va en otra global (recuperación), la de hoy no entra.
      expect(await statusOf(dayBefore)).toBe('in_global');
      expect(await statusOf(next)).toBe('available');
      const rows = await globals();
      expect(rows.map((r) => [r.period, r.sales])).toEqual([
        [shiftDate(yesterday, -1), 1],
        [yesterday, 2],
      ]);
    });

    it('sin ventas no emite nada', async () => {
      await seedSale({ paidAt: noon(today) });
      await runner.runDaily(new Date());
      expect(facturapi.globalAttempts).toHaveLength(0);
      expect(await globals()).toHaveLength(0);
    });

    it('un negocio sin organización lista se salta', async () => {
      const other = await seedBusiness(app, {
        name: 'Otro',
        adminUsername: 'otro',
        adminPassword: 'otro-12345',
      });
      await seedSale({ business: other.id });
      await runner.runDaily(new Date());
      expect(facturapi.globalAttempts).toHaveLength(0);
    });

    it('si hay más de 1000 ventas parte en globales de 1000', async () => {
      await db.query(
        `INSERT INTO charges (business_id, seller_id, payer_phone, amount_cents, tip_cents,
           status, paid_via, paid_at, invoice_status)
         SELECT $1, $2, '5512345678', 1000, 0, 'paid', 'push', $3, 'available'
           FROM generate_series(1, 1001)`,
        [businessId, sellerId, noon(yesterday)],
      );
      await runner.runDaily(new Date());
      const rows = await globals();
      expect(rows.map((r) => [r.part, r.sales, r.status])).toEqual([
        [1, 1000, 'valid'],
        [2, 1, 'valid'],
      ]);
      expect(facturapi.globalAttempts.map((a) => a.input.externalId)).toEqual([
        `cobrale-global-${businessId}-${yesterday}-1`,
        `cobrale-global-${businessId}-${yesterday}-2`,
      ]);
    });
  });

  describe('idempotencia y carreras', () => {
    it('correr dos veces deja una sola global', async () => {
      await seedSale();
      await runner.runDaily(new Date());
      await runner.runDaily(new Date());
      expect(facturapi.globalAttempts).toHaveLength(1);
      expect(await globals()).toHaveLength(1);
    });

    it('dos corridas a la vez no duplican la global', async () => {
      await seedSale();
      await Promise.all([
        runner.runDaily(new Date()),
        runner.runDaily(new Date()),
      ]);
      expect(await globals()).toHaveLength(1);
      expect(facturapi.globalInvoices.size).toBe(1);
    });

    it('una venta incluida en la global se ve available en el portal (se puede pedir su factura) y in_global en el panel', async () => {
      const id = await seedSale({ code: 'ABCD2345', paidAt: new Date() });
      await runner.runDaily(new Date(Date.now() + 86_400_000));
      expect(await statusOf(id)).toBe('in_global');

      const view = await http.get('/public/invoicing/ABCD2345').expect(200);
      expect(
        (view.body as { purchase: { status: string } }).purchase.status,
      ).toBe('available');
    });

    it('una venta reservada (in_global_pending): el portal la ve available pero pedir la factura responde 409 "estamos cerrando la factura del día"', async () => {
      await seedSale({
        code: 'ABCD2345',
        invoiceStatus: 'in_global_pending',
        paidAt: new Date(),
      });
      const view = await http.get('/public/invoicing/ABCD2345').expect(200);
      expect(
        (view.body as { purchase: { status: string } }).purchase.status,
      ).toBe('available');
      const res = await http
        .post('/public/invoicing/ABCD2345')
        .send(CUSTOMER)
        .expect(409);
      expect((res.body as { message: string }).message).toBe(CLOSING_MESSAGE);
      expect(facturapi.invoiceAttempts).toHaveLength(0);
      expect(facturapi.callsTo('createCustomer')).toHaveLength(0);
    });

    it('si la factura del cliente reserva una venta justo antes, la global no la toma', async () => {
      const id = await seedSale({ code: 'ABCD2345' });
      const release = facturapi.holdInvoices();
      const customer = http.post('/public/invoicing/ABCD2345').send(CUSTOMER);
      const started = customer.then((r) => r);
      // Espera a que el cliente ya esté "facturando".
      for (let i = 0; i < 50 && (await statusOf(id)) !== 'invoicing'; i++)
        await new Promise((r) => setTimeout(r, 20));
      await runner.runDaily(new Date());
      release();
      expect((await started).status).toBe(201);
      expect(facturapi.globalAttempts).toHaveLength(0);
      expect(await statusOf(id)).toBe('invoiced');
    });

    it('el panel muestra in_global para una venta en la global', async () => {
      await seedSale({ code: 'ABCD2345' });
      await runner.runDaily(new Date());
      const res = await http.get('/charges').set(auth()).expect(200);
      const charges = (
        res.body as { charges: { invoicing: { status: string } }[] }
      ).charges;
      expect(charges[0].invoicing.status).toBe('in_global');
    });
  });

  describe('errores de Facturapi', () => {
    it('un 4xx deja la global failed con el error y las ventas vuelven a available', async () => {
      const id = await seedSale();
      facturapi.failNext(
        'createGlobalInvoice',
        rejection('El código postal no es válido'),
      );
      await runner.runDaily(new Date());
      const [row] = await globals();
      expect(row).toMatchObject({
        status: 'failed',
        error: 'El código postal no es válido',
      });
      expect(await statusOf(id)).toBe('available');
      expect(facturapi.globalAttempts).toHaveLength(1);

      // La corrida automática no insiste con un día que Facturapi rechazó.
      await runner.runDaily(new Date());
      expect(facturapi.globalAttempts).toHaveLength(1);
    });

    it('un 5xx deja la global pending con retry_at y las ventas reservadas; el reintento usa el mismo contenido', async () => {
      const id = await seedSale({ code: 'ABCD2345' });
      facturapi.failNext('createGlobalInvoice', serverError());
      const start = new Date();
      await runner.runDaily(start);
      const [row] = await globals();
      expect(row.status).toBe('pending');
      expect(row.attempts).toBe(1);
      expect(row.retry_at!.getTime()).toBeGreaterThan(start.getTime() + 50_000);
      expect(row.retry_at!.getTime()).toBeLessThan(start.getTime() + 70_000);
      expect(await statusOf(id)).toBe('in_global_pending');
      // Una venta nueva del mismo día no cambia el contenido de la global reservada.
      await seedSale();

      await runner.retryDue(start);
      expect(facturapi.globalAttempts).toHaveLength(1);

      await runner.retryDue(new Date(start.getTime() + 2 * 60_000));
      expect(facturapi.globalAttempts).toHaveLength(2);
      expect(facturapi.globalAttempts[1].input).toEqual(
        facturapi.globalAttempts[0].input,
      );
      const rows = await globals();
      expect(rows[0]).toMatchObject({ status: 'valid', attempts: 2, sales: 1 });
      expect(await statusOf(id)).toBe('in_global');
    });

    it('los reintentos esperan 1, 5, 15 y 60 minutos', async () => {
      await seedSale();
      const start = new Date();
      let now = start;
      const waits: number[] = [];
      for (let i = 0; i < 5; i++) {
        facturapi.failNext('createGlobalInvoice', serverError());
        if (i === 0) await runner.runDaily(now);
        else await runner.retryDue(now);
        const [row] = await globals();
        const wait = Math.round(
          (row.retry_at!.getTime() - now.getTime()) / 60_000,
        );
        waits.push(wait);
        now = new Date(row.retry_at!.getTime() + 1000);
      }
      expect(waits).toEqual([1, 5, 15, 60, 60]);
    });

    it('si Facturapi timbró pero la respuesta se perdió, el reintento la concilia (sin duplicar)', async () => {
      await seedSale();
      facturapi.timeoutAfterStampingNext();
      const start = new Date();
      await runner.runDaily(start);
      expect((await globals())[0].status).toBe('pending');

      await runner.retryDue(new Date(start.getTime() + 2 * 60_000));
      const [row] = await globals();
      expect(row.status).toBe('valid');
      expect(facturapi.globalInvoices.size).toBe(1);
      const stamped = [...facturapi.globalInvoices.values()][0];
      expect(row.uuid).toBe(stamped.uuid);
      expect(row.facturapi_id).toBe(stamped.id);
    });
  });

  describe('recuperación', () => {
    it('emite los días de los últimos 7 que se quedaron sin global', async () => {
      const old = await seedSale({ paidAt: noon(shiftDate(today, -4)) });
      const tooOld = await seedSale({ paidAt: noon(shiftDate(today, -9)) });
      await runner.runDaily(new Date());
      expect(await statusOf(old)).toBe('in_global');
      expect(await statusOf(tooOld)).toBe('available');
      expect((await globals()).map((r) => r.period)).toEqual([
        shiftDate(today, -4),
      ]);
    });
  });

  describe('endpoints del admin', () => {
    it('vendedor recibe 403 en todos', async () => {
      const h = { Authorization: `Bearer ${sellerToken}` };
      await http.get('/businesses/me/invoicing/globals').set(h).expect(403);
      await http
        .post('/businesses/me/invoicing/globals')
        .set(h)
        .send({ date: yesterday })
        .expect(403);
      await http
        .get('/businesses/me/invoicing/globals/1/pdf')
        .set(h)
        .expect(403);
      await http
        .get('/businesses/me/invoicing/globals/1/xml')
        .set(h)
        .expect(403);
    });

    it('POST genera la global de un día pasado y GET la lista', async () => {
      await seedSale({ amountCents: 11600, tipCents: 1600 });
      await seedSale({ amountCents: 5000 });
      const res = await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: yesterday })
        .expect(201);
      const body = res.body as { globals: Record<string, unknown>[] };
      expect(body.globals).toHaveLength(1);
      expect(body.globals[0]).toMatchObject({
        date: yesterday,
        part: 1,
        status: 'valid',
        total: 150,
        salesCount: 2,
        error: null,
      });
      expect(typeof body.globals[0].uuid).toBe('string');
      expect(typeof body.globals[0].issuedAt).toBe('string');

      const list = await http
        .get(
          `/businesses/me/invoicing/globals?from=${yesterday}&to=${yesterday}`,
        )
        .set(auth())
        .expect(200);
      expect((list.body as { globals: unknown[] }).globals).toEqual(
        body.globals,
      );
    });

    it('POST de nuevo el mismo día no duplica', async () => {
      await seedSale();
      const post = () =>
        http
          .post('/businesses/me/invoicing/globals')
          .set(auth())
          .send({ date: yesterday });
      await post().expect(201);
      const again = await post().expect(201);
      expect((again.body as { globals: unknown[] }).globals).toHaveLength(1);
      expect(facturapi.globalAttempts).toHaveLength(1);
    });

    it('POST rechaza hoy y fechas futuras con 422', async () => {
      for (const date of [today, shiftDate(today, 1)]) {
        const res = await http
          .post('/businesses/me/invoicing/globals')
          .set(auth())
          .send({ date })
          .expect(422);
        expect((res.body as { message: string }).message).toBe(
          'Solo puedes generar la global de días que ya terminaron.',
        );
      }
    });

    it('POST con una fecha mal escrita responde 400', async () => {
      await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: '29/11/2026' })
        .expect(400);
      await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: '2026-02-30' })
        .expect(400);
    });

    it('POST sin ventas responde 200 con el mensaje y sin globales', async () => {
      const res = await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: yesterday })
        .expect(200);
      expect(res.body).toEqual({
        globals: [],
        message: 'No hubo ventas sin factura ese día.',
      });
    });

    it('POST reintenta un día que quedó failed', async () => {
      const id = await seedSale();
      facturapi.failNext('createGlobalInvoice', rejection('Dato inválido'));
      await runner.runDaily(new Date());
      expect((await globals())[0].status).toBe('failed');

      const res = await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: yesterday })
        .expect(201);
      const { globals: shown } = res.body as {
        globals: { status: string; error: string | null }[];
      };
      expect(shown.map((g) => g.status)).toEqual(['failed', 'valid']);
      expect(shown[0].error).toBe('Dato inválido');
      expect(await statusOf(id)).toBe('in_global');
    });

    it('POST reintenta ya una global pending sin esperar el retry_at', async () => {
      await seedSale();
      facturapi.failNext('createGlobalInvoice', serverError());
      await runner.runDaily(new Date());
      const res = await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: yesterday })
        .expect(201);
      expect(
        (res.body as { globals: { status: string }[] }).globals.map(
          (g) => g.status,
        ),
      ).toEqual(['valid']);
    });

    it('POST de un negocio que aún no puede facturar responde 422', async () => {
      const other = await seedBusiness(app, {
        name: 'Otro',
        adminUsername: 'otro',
        adminPassword: 'otro-12345',
      });
      const token = await loginAs(app, 'otro', 'otro-12345');
      await seedSale({ business: other.id });
      const res = await http
        .post('/businesses/me/invoicing/globals')
        .set({ Authorization: `Bearer ${token}` })
        .send({ date: yesterday })
        .expect(422);
      expect((res.body as { message: string }).message).toBe(
        'Primero termina de configurar tu facturación.',
      );
    });

    it('GET lista con rango por defecto de 30 días y rechaza rangos de más de 93', async () => {
      await seedSale({ paidAt: noon(shiftDate(today, -40)) });
      await seedSale();
      await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: yesterday })
        .expect(201);
      await http
        .post('/businesses/me/invoicing/globals')
        .set(auth())
        .send({ date: shiftDate(today, -40) })
        .expect(201);
      const list = await http
        .get('/businesses/me/invoicing/globals')
        .set(auth())
        .expect(200);
      expect(
        (list.body as { globals: { date: string }[] }).globals.map(
          (g) => g.date,
        ),
      ).toEqual([yesterday]);
      await http
        .get(
          `/businesses/me/invoicing/globals?from=${shiftDate(today, -93)}&to=${today}`,
        )
        .set(auth())
        .expect(400);
      await http
        .get(
          `/businesses/me/invoicing/globals?from=${shiftDate(today, -92)}&to=${today}`,
        )
        .set(auth())
        .expect(200);
    });

    it('GET solo lista las globales del propio negocio', async () => {
      await seedSale();
      await runner.runDaily(new Date());
      const other = await seedBusiness(app, {
        name: 'Otro',
        adminUsername: 'otro',
        adminPassword: 'otro-12345',
      });
      const token = await loginAs(app, 'otro', 'otro-12345');
      expect(other.id).not.toBe(businessId);
      const res = await http
        .get('/businesses/me/invoicing/globals')
        .set({ Authorization: `Bearer ${token}` })
        .expect(200);
      expect(res.body).toEqual({ globals: [] });
    });

    it('descarga el PDF y el XML con el nombre factura-global-<fecha>', async () => {
      await seedSale();
      await runner.runDaily(new Date());
      const [row] = await globals();
      const pdf = await http
        .get(`/businesses/me/invoicing/globals/${row.id}/pdf`)
        .set(auth())
        .buffer(true)
        .expect(200);
      expect(pdf.headers['content-type']).toMatch(/application\/pdf/);
      expect(pdf.headers['content-disposition']).toBe(
        `attachment; filename="factura-global-${yesterday}.pdf"`,
      );
      expect(Buffer.from(pdf.body as Buffer).toString()).toContain(row.uuid!);
      const xml = await http
        .get(`/businesses/me/invoicing/globals/${row.id}/xml`)
        .set(auth())
        .buffer(true)
        .expect(200);
      expect(xml.headers['content-disposition']).toBe(
        `attachment; filename="factura-global-${yesterday}.xml"`,
      );
    });

    it('el archivo de una global ajena, pendiente o inexistente es 404', async () => {
      await seedSale();
      facturapi.failNext('createGlobalInvoice', serverError());
      await runner.runDaily(new Date());
      const [pending] = await globals();
      await http
        .get(`/businesses/me/invoicing/globals/${pending.id}/pdf`)
        .set(auth())
        .expect(404);
      await http
        .get('/businesses/me/invoicing/globals/99999/pdf')
        .set(auth())
        .expect(404);
      await runner.retryDue(new Date(Date.now() + 2 * 60_000));
      await seedBusiness(app, {
        name: 'Otro',
        adminUsername: 'otro',
        adminPassword: 'otro-12345',
      });
      const token = await loginAs(app, 'otro', 'otro-12345');
      await http
        .get(`/businesses/me/invoicing/globals/${pending.id}/pdf`)
        .set({ Authorization: `Bearer ${token}` })
        .expect(404);
    });
  });

  describe('CSV', () => {
    it('agrega la columna factura: vacía, global <UUID> o global pendiente', async () => {
      const inGlobal = await seedSale({ code: 'AAAA2222' });
      await runner.runDaily(new Date());
      const [row] = await globals();
      const free = await seedSale({ paidAt: noon(today), code: 'BBBB3333' });
      await db.query(
        `INSERT INTO invoices (business_id, charge_id, kind, facturapi_id, uuid, total_cents, status)
         VALUES ($1, $2, 'customer', 'inv_x', 'uuid-cliente', 15000, 'valid')`,
        [businessId, free],
      );
      const waiting = await seedSale({
        code: 'CCCC4444',
        invoiceStatus: 'in_global_pending',
      });
      const pendingGlobal = await db.query<{ id: number }[]>(
        `INSERT INTO invoices (business_id, kind, status, total_cents, period_date, part)
         VALUES ($1, 'global', 'pending', 15000, $2, 5) RETURNING id`,
        [businessId, yesterday],
      );
      await db.query(`INSERT INTO invoice_charges VALUES ($1, $2)`, [
        pendingGlobal[0].id,
        waiting,
      ]);
      const res = await http
        .get(`/reports/charges.csv?from=${shiftDate(today, -3)}&to=${today}`)
        .set(auth())
        .buffer(true)
        .expect(200);
      const lines = res.text.replace('﻿', '').trim().split('\r\n');
      const header = lines[0].split(',');
      expect(header.at(-1)).toBe('factura');
      const byId = new Map(
        lines
          .slice(1)
          .map((l) => [Number(l.split(',')[0]), l.split(',').at(-1)]),
      );
      expect(byId.get(inGlobal)).toBe(`global ${row.uuid}`);
      expect(byId.get(free)).toBe('cliente uuid-cliente');
      expect(byId.get(waiting)).toBe('global pendiente');
    });
  });
});
