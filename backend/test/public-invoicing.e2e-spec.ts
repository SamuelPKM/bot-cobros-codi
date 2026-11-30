import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { FACTURAPI_SETTINGS } from '../src/modules/invoicing/constants/invoicing.constants';
import { FacturapiError } from '../src/modules/invoicing/errors/facturapi.error';
import type { FacturapiSettings } from '../src/modules/invoicing/interfaces/facturapi-api.interface';
import { AttemptLimiter } from '../src/modules/invoicing/policies/attempt-limiter.policy';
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
const NOT_FOUND = 'No encontramos una compra con ese código.';
const CUSTOMER = {
  legalName: 'Ana Pérez López',
  taxId: 'PELA800101AB1',
  taxSystem: '612',
  zip: '44940',
  email: 'ana.cliente@example.com',
  use: 'G03',
};
const LEGAL = {
  legalName: 'Tacos Ana SA',
  taxId: 'TAN101010AB1',
  taxSystem: '601',
  zip: '44100',
};
const PUBLIC_ORIGIN = 'https://facturas.test';

const rejection = (message: string, status = 400) =>
  new FacturapiError(message, { type: 'HTTP_ERROR', status });
const serverError = () =>
  new FacturapiError('Error interno', { type: 'HTTP_ERROR', status: 500 });

describe('API pública de facturación (e2e)', () => {
  let app: INestApplication;
  let pey: FakePeyClient;
  let facturapi: FakeFacturapiClientFactory;
  let http: ReturnType<typeof request>;
  let db: DataSource;
  let settings: FacturapiSettings;
  let originalSettings: FacturapiSettings;
  let sellerId: number;
  let businessId: number;
  let chargeId: number;

  beforeAll(async () => {
    ({ app, pey, facturapi } = await createTestApp());
    http = request(app.getHttpServer());
    db = app.get(DataSource);
    settings = app.get<FacturapiSettings>(FACTURAPI_SETTINGS);
    originalSettings = { ...settings };
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    Object.assign(settings, originalSettings);
    resetThrottling(app);
    app.get(AttemptLimiter).reset();
    await resetDatabase(app);
    pey.reset();
    facturapi.reset();
    const business = await seedBusiness(app, { name: 'Tacos Ana' });
    businessId = business.id;
    const ana = await seedUser(app, business.id, {
      username: 'ana',
      name: 'Ana Vendedora',
      password: 'ana-12345',
    });
    sellerId = ana.id;
    // Negocio listo para timbrar: datos fiscales -> organización y llave de prueba.
    const admin = await loginAs(app, 'dueno', 'admin-12345');
    await http
      .put('/businesses/me/invoicing/legal')
      .set({ Authorization: `Bearer ${admin}` })
      .send(LEGAL)
      .expect(200);
    chargeId = await seedCharge();
  });

  /** Inserta un cobro directo en la base. */
  async function seedCharge(
    options: {
      code?: string | null;
      status?: 'paid' | 'pending';
      invoiceStatus?: string | null;
      amountCents?: number;
      tipCents?: number;
      concept?: string | null;
    } = {},
  ): Promise<number> {
    const {
      code = CODE,
      status = 'paid',
      invoiceStatus = 'available',
      amountCents = 15000,
      tipCents = 0,
      concept = null,
    } = options;
    const [row] = await db.query<{ id: number }[]>(
      `INSERT INTO charges (business_id, seller_id, payer_phone, amount_cents, tip_cents,
         concept, status, paid_via, paid_at, invoice_code, invoice_status)
       VALUES ($1, $2, '5512345678', $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [
        businessId,
        sellerId,
        amountCents,
        tipCents,
        concept,
        status,
        status === 'paid' ? 'push' : null,
        status === 'paid' ? new Date('2026-11-28T20:30:00.000Z') : null,
        code,
        invoiceStatus,
      ],
    );
    return row.id;
  }

  const get = (path: string) => http.get(`/public/invoicing${path}`);
  const post = (code: string, body: object = CUSTOMER) =>
    http.post(`/public/invoicing/${code}`).send(body);

  async function chargeRow() {
    const [row] = await db.query<
      {
        invoice_status: string | null;
        invoice_claimed_at: Date | null;
        invoice_error: string | null;
      }[]
    >(
      'SELECT invoice_status, invoice_claimed_at, invoice_error FROM charges WHERE id = $1',
      [chargeId],
    );
    return row;
  }

  const invoiceRows = () =>
    db.query<Record<string, unknown>[]>('SELECT * FROM invoices ORDER BY id');

  describe('GET /public/invoicing/catalogs', () => {
    it('es público y devuelve regímenes y usos con su compatibilidad', async () => {
      const res = await get('/catalogs').expect(200);
      const body = res.body as {
        taxSystems: { code: string; name: string; persona: string }[];
        uses: { code: string; name: string; taxSystems: string[] }[];
      };
      expect(body.taxSystems).toContainEqual({
        code: '612',
        name: expect.any(String) as string,
        persona: 'fisica',
      });
      expect(body.taxSystems).toContainEqual({
        code: '601',
        name: expect.any(String) as string,
        persona: 'moral',
      });
      const g03 = body.uses.find((u) => u.code === 'G03');
      expect(g03?.taxSystems).toEqual(expect.arrayContaining(['601', '612']));
      expect(g03?.taxSystems).not.toContain('605');
    });
  });

  describe('GET /public/invoicing/:code', () => {
    it('una compra pagada y disponible: datos de la compra sin datos personales', async () => {
      const res = await get(`/${CODE}`).expect(200);
      expect(res.body).toEqual({
        purchase: {
          code: CODE,
          business: { name: 'Tacos Ana' },
          date: '2026-11-28T20:30:00.000Z',
          concept: 'Consumo',
          subtotal: 150,
          status: 'available',
          invoice: null,
        },
      });
      const text = JSON.stringify(res.body);
      expect(text).not.toContain('5512345678');
      expect(text).not.toContain('Ana Vendedora');
    });

    it('usa el concepto del cobro y el subtotal no incluye la propina', async () => {
      await db.query(
        `UPDATE charges SET concept = 'Tacos al pastor', amount_cents = 17500, tip_cents = 2500 WHERE id = $1`,
        [chargeId],
      );
      const res = await get(`/${CODE}`).expect(200);
      expect(res.body).toMatchObject({
        purchase: { concept: 'Tacos al pastor', subtotal: 150 },
      });
    });

    it('normaliza el código: minúsculas, espacios, guiones y O/I/L de Crockford', async () => {
      await seedCharge({ code: 'ABCD0111' });
      await get('/abcd-2345').expect(200);
      await get('/abcd%202345').expect(200);
      await get('/ABCDOIL1').expect(200);
    });

    it('código inexistente, mal formado o de un cobro no pagado: mismo 404 genérico', async () => {
      await seedCharge({ code: 'PEND2345', status: 'pending' });
      const responses = await Promise.all(
        ['ZZZZ9999', 'abc', 'PEND2345', 'ABCD234U', '..%2F..'].map((c) =>
          get(`/${c}`),
        ),
      );
      for (const res of responses) {
        expect(res.status).toBe(404);
        expect((res.body as { message: string }).message).toBe(NOT_FOUND);
      }
    });

    it('una compra ya facturada trae su factura', async () => {
      await post(CODE).expect(201);
      const res = await get(`/${CODE}`).expect(200);
      const purchase = (res.body as { purchase: Record<string, unknown> })
        .purchase;
      expect(purchase.status).toBe('invoiced');
      expect(purchase.invoice).toEqual({
        uuid: '00000000-0000-4000-8000-000000000001',
        total: 150,
        issuedAt: expect.any(String) as string,
        pdfUrl: `/public/invoicing/${CODE}/pdf`,
        xmlUrl: `/public/invoicing/${CODE}/xml`,
      });
    });

    it('mientras se genera la factura, el estado sigue siendo available', async () => {
      await db.query(
        `UPDATE charges SET invoice_status = 'invoicing', invoice_claimed_at = now() WHERE id = $1`,
        [chargeId],
      );
      const res = await get(`/${CODE}`).expect(200);
      expect(res.body).toMatchObject({ purchase: { status: 'available' } });
    });
  });

  describe('POST /public/invoicing/:code', () => {
    it('timbra con la llave de la organización: precio sin propina con IVA incluido, forma 03, PUE e idempotencia', async () => {
      await db.query(
        `UPDATE charges SET concept = 'Tacos al pastor', amount_cents = 17500, tip_cents = 2500 WHERE id = $1`,
        [chargeId],
      );
      const res = await post(CODE).expect(201);
      expect(res.body).toEqual({
        invoice: {
          uuid: '00000000-0000-4000-8000-000000000001',
          total: 150,
          issuedAt: expect.any(String) as string,
          pdfUrl: `/public/invoicing/${CODE}/pdf`,
          xmlUrl: `/public/invoicing/${CODE}/xml`,
        },
      });

      expect(facturapi.invoiceAttempts).toHaveLength(1);
      const { orgKey, input } = facturapi.invoiceAttempts[0];
      expect(orgKey).toBe('sk_test_fake_org_fake_1');
      expect(input).toEqual({
        customer: {
          legalName: CUSTOMER.legalName,
          taxId: CUSTOMER.taxId,
          taxSystem: '612',
          zip: '44940',
          email: CUSTOMER.email,
        },
        use: 'G03',
        paymentForm: '03',
        paymentMethod: 'PUE',
        item: {
          description: 'Tacos al pastor',
          productKey: '90101501',
          price: 150,
          taxRate: 0.16,
        },
        idempotencyKey: `cobrale-invoice-${chargeId}`,
        externalId: `cobrale-invoice-${chargeId}`,
      });
      expect(facturapi.emails).toEqual([
        { orgKey, invoiceId: 'inv_fake_1', email: CUSTOMER.email },
      ]);

      const [row] = await invoiceRows();
      expect(row).toMatchObject({
        business_id: businessId,
        charge_id: chargeId,
        kind: 'customer',
        facturapi_id: 'inv_fake_1',
        uuid: '00000000-0000-4000-8000-000000000001',
        total_cents: 15000,
        customer_tax_id: CUSTOMER.taxId,
        customer_legal_name: CUSTOMER.legalName,
        status: 'valid',
      });
      expect((await chargeRow()).invoice_status).toBe('invoiced');
    });

    it('usa el producto, la descripción y el IVA configurados por el negocio', async () => {
      await db.query(
        `UPDATE business_invoicing SET product_key = '50202306', product_description = 'Alimentos preparados', tax_rate = 0`,
      );
      await post(CODE).expect(201);
      expect(facturapi.invoiceAttempts[0].input.item).toEqual({
        description: 'Alimentos preparados',
        productKey: '50202306',
        price: 150,
        taxRate: 0,
      });
    });

    it('si falla el envío por correo, la factura se entrega igual', async () => {
      facturapi.failNext('sendInvoiceEmail', serverError());
      await post(CODE).expect(201);
      expect(await invoiceRows()).toHaveLength(1);
      expect((await chargeRow()).invoice_status).toBe('invoiced');
    });

    it('una compra ya facturada: 409 con la factura y sin timbrar otra', async () => {
      await post(CODE).expect(201);
      const res = await post(CODE).expect(409);
      expect(res.body).toEqual({
        statusCode: 409,
        message: 'Esta compra ya tiene factura.',
        invoice: expect.objectContaining({
          uuid: '00000000-0000-4000-8000-000000000001',
          total: 150,
        }) as unknown,
      });
      expect(facturapi.invoiceAttempts).toHaveLength(1);
    });

    it('dos peticiones a la vez: una sola factura y la otra recibe 409', async () => {
      const release = facturapi.holdInvoices();
      const first = post(CODE).then((r) => r);
      // Espera a que la primera ya haya reservado la compra y esté en Facturapi.
      for (let i = 0; i < 100 && facturapi.invoiceAttempts.length === 0; i++)
        await new Promise((r) => setTimeout(r, 10));
      expect(facturapi.invoiceAttempts).toHaveLength(1);

      const second = await post(CODE).expect(409);
      expect(second.body).toMatchObject({
        message: 'Estamos generando tu factura, intenta en un momento.',
      });
      release();
      expect((await first).status).toBe(201);
      expect(facturapi.invoices.size).toBe(1);
      expect(await invoiceRows()).toHaveLength(1);
    });

    it('una reserva vieja (más de 2 minutos) se puede retomar', async () => {
      await db.query(
        `UPDATE charges SET invoice_status = 'invoicing', invoice_claimed_at = now() - interval '3 minutes' WHERE id = $1`,
        [chargeId],
      );
      await post(CODE).expect(201);
    });

    it('una reserva reciente no se retoma', async () => {
      await db.query(
        `UPDATE charges SET invoice_status = 'invoicing', invoice_claimed_at = now() - interval '30 seconds' WHERE id = $1`,
        [chargeId],
      );
      await post(CODE).expect(409);
      expect(facturapi.invoiceAttempts).toHaveLength(0);
    });

    it('Facturapi rechaza los datos (4xx): 422 con su mensaje y la compra vuelve a estar disponible', async () => {
      facturapi.failNext(
        'createInvoice',
        rejection('El RFC no coincide con el nombre registrado en el SAT.'),
      );
      const res = await post(CODE).expect(422);
      expect(res.body).toMatchObject({
        message: 'El RFC no coincide con el nombre registrado en el SAT.',
      });
      expect(await chargeRowStatus()).toBe('available');
      // Corrige y vuelve a intentar.
      await post(CODE).expect(201);
    });

    it('Facturapi con error 5xx: 503 y se puede reintentar', async () => {
      facturapi.failNext('createInvoice', serverError());
      const res = await post(CODE).expect(503);
      expect((res.body as { message: string }).message).not.toMatch(
        /Facturapi|500/,
      );
      expect(await chargeRowStatus()).toBe('available');
      await post(CODE).expect(201);
      expect(await invoiceRows()).toHaveLength(1);
    });

    it('timeout con la factura ya timbrada: 503, y al reintentar el 409 de idempotencia se concilia sin duplicar', async () => {
      facturapi.timeoutAfterStampingNext();
      await post(CODE).expect(503);
      expect(await chargeRowStatus()).toBe('available');
      expect(await invoiceRows()).toHaveLength(0);

      const res = await post(CODE).expect(201);
      expect(res.body).toMatchObject({
        invoice: { uuid: '00000000-0000-4000-8000-000000000001', total: 150 },
      });
      expect(facturapi.invoices.size).toBe(1);
      expect(await invoiceRows()).toHaveLength(1);
      expect((await chargeRow()).invoice_status).toBe('invoiced');
    });

    it('409 de idempotencia sin factura que conciliar: 503 y queda pendiente de conciliar', async () => {
      facturapi.failNext(
        'createInvoice',
        new FacturapiError('La clave de idempotencia ya está siendo usada.', {
          type: 'HTTP_ERROR',
          status: 409,
          code: 'idempotency_key_in_use',
        }),
      );
      const res = await post(CODE).expect(503);
      expect((res.body as { message: string }).message).toMatch(
        /intenta más tarde/i,
      );
      const row = await chargeRow();
      expect(row.invoice_status).toBe('invoicing');
      expect(row.invoice_error).toBe('pendiente de conciliar');
      expect(await invoiceRows()).toHaveLength(0);
    });

    it('negocio sin llave de organización: 503 y la compra sigue disponible', async () => {
      await db.query(
        `UPDATE business_invoicing SET org_key_sealed = NULL, org_key_mode = NULL`,
      );
      const res = await post(CODE).expect(503);
      expect(res.body).toMatchObject({
        message:
          'Este negocio todavía no puede facturar. Pídele que active la facturación.',
      });
      expect(facturapi.invoiceAttempts).toHaveLength(0);
      expect(await chargeRowStatus()).toBe('available');
    });

    it('llave de otro modo (pruebas vs. real): 503', async () => {
      settings.mode = 'live';
      await post(CODE).expect(503);
      expect(facturapi.invoiceAttempts).toHaveLength(0);
    });

    it('sin FACTURAPI_USER_KEY (facturación apagada): 503', async () => {
      settings.userKey = undefined;
      await post(CODE).expect(503);
    });

    it('RFC genérico: 422 y no llama a Facturapi', async () => {
      for (const taxId of ['XAXX010101000', 'XEXX010101000']) {
        const res = await post(CODE, { ...CUSTOMER, taxId }).expect(422);
        expect(res.body).toMatchObject({
          message: 'Para factura a público en general no necesitas pedirla.',
        });
      }
      expect(facturapi.invoiceAttempts).toHaveLength(0);
    });

    it('valida régimen, uso, CP, correo y nombre con mensajes claros', async () => {
      const cases: [object, string][] = [
        [{ taxId: 'ABC' }, 'taxId'],
        [{ taxSystem: '999' }, 'taxSystem'],
        [{ taxSystem: '601' }, 'taxSystem'],
        [{ use: 'P01' }, 'use'],
        [{ taxSystem: '605', use: 'G03' }, 'use'],
        [{ zip: '1234' }, 'zip'],
        [{ email: 'no-es-correo' }, 'email'],
        [{ legalName: '   ' }, 'legalName'],
      ];
      for (const [changes, field] of cases) {
        // Cada caso es un intento fallido: se olvidan para no toparse con el límite por código.
        app.get(AttemptLimiter).reset();
        const res = await post(CODE, { ...CUSTOMER, ...changes }).expect(422);
        expect(res.body).toMatchObject({ field });
        expect((res.body as { message: string }).message).toMatch(/\.$/);
      }
      expect(facturapi.invoiceAttempts).toHaveLength(0);
    });

    it('campos que faltan: 422 por campo; campos de más: 400', async () => {
      const res = await post(CODE, { legalName: 'Ana' }).expect(422);
      expect(res.body).toMatchObject({ field: 'taxId' });
      await post(CODE, { ...CUSTOMER, extra: 1 }).expect(400);
    });

    it('código inexistente o de un cobro no pagado: 404 genérico', async () => {
      await seedCharge({ code: 'PEND2345', status: 'pending' });
      for (const code of ['ZZZZ9999', 'PEND2345', 'abc']) {
        const res = await post(code).expect(404);
        expect(res.body).toMatchObject({ message: NOT_FOUND });
      }
    });

    it('un cobro sin disponibilidad (invoice_status distinto de available) no se timbra', async () => {
      await db.query(`UPDATE charges SET invoice_status = NULL`);
      await post(CODE).expect(404);
    });
  });

  async function chargeRowStatus() {
    return (await chargeRow()).invoice_status;
  }

  describe('GET /public/invoicing/:code/pdf y /xml', () => {
    it('una compra facturada entrega los archivos con su nombre', async () => {
      await post(CODE).expect(201);
      const uuid = '00000000-0000-4000-8000-000000000001';
      const pdf = await get(`/${CODE}/pdf`).expect(200);
      expect(pdf.headers['content-type']).toMatch(/^application\/pdf/);
      expect(pdf.headers['content-disposition']).toBe(
        `attachment; filename="factura-${uuid}.pdf"`,
      );
      expect((pdf.body as Buffer).toString()).toContain('%PDF');
      const xml = await get(`/${CODE}/xml`).expect(200);
      expect(xml.headers['content-type']).toMatch(/^application\/xml/);
      expect(xml.headers['content-disposition']).toBe(
        `attachment; filename="factura-${uuid}.xml"`,
      );
      expect(xml.text).toContain(uuid);
    });

    it('sin factura o con código desconocido: 404 genérico', async () => {
      for (const path of [`/${CODE}/pdf`, `/${CODE}/xml`, '/ZZZZ9999/pdf']) {
        const res = await get(path).expect(404);
        expect(res.body).toMatchObject({ message: NOT_FOUND });
      }
    });

    it('si Facturapi no responde: 503', async () => {
      await post(CODE).expect(201);
      facturapi.failNext('downloadInvoice', serverError());
      await get(`/${CODE}/pdf`).expect(503);
    });
  });

  describe('límites', () => {
    it('GET: 30 por IP en 10 minutos y luego 429 en español', async () => {
      for (let i = 0; i < 30; i++) await get('/catalogs').expect(200);
      const res = await get('/catalogs').expect(429);
      expect((res.body as { message: string }).message).toBe(
        'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
      );
      // Otra IP no queda bloqueada.
      await get('/catalogs').set('X-Forwarded-For', '198.51.100.9').expect(200);
    });

    it('POST: 10 por IP en 10 minutos y luego 429', async () => {
      for (let i = 0; i < 10; i++) await post('ZZZZ9999').expect(404);
      const res = await post('ZZZZ9999').expect(429);
      expect((res.body as { message: string }).message).toMatch(/Demasiados/);
    });

    it('POST: 5 intentos fallidos sobre un mismo código bloquean ese código aunque cambie la IP', async () => {
      for (let i = 0; i < 5; i++)
        await post(CODE, { ...CUSTOMER, zip: '1' })
          .set('X-Forwarded-For', `198.51.100.${i + 1}`)
          .expect(422);
      const res = await post(CODE)
        .set('X-Forwarded-For', '198.51.100.50')
        .expect(429);
      expect((res.body as { message: string }).message).toMatch(/Demasiados/);
      expect(facturapi.invoiceAttempts).toHaveLength(0);
    });

    it('un timbrado exitoso no cuenta como fallo', async () => {
      await post(CODE).expect(201);
      for (let i = 0; i < 3; i++) await post(CODE).expect(409);
    });
  });

  describe('CORS', () => {
    it('un origen del portal puede llamar a /public/invoicing (GET y POST)', async () => {
      const res = await get('/catalogs')
        .set('Origin', PUBLIC_ORIGIN)
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBe(PUBLIC_ORIGIN);

      const preflight = await http
        .options(`/public/invoicing/${CODE}`)
        .set('Origin', PUBLIC_ORIGIN)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type')
        .expect(204);
      expect(preflight.headers['access-control-allow-origin']).toBe(
        PUBLIC_ORIGIN,
      );
      expect(preflight.headers['access-control-allow-methods']).toBe(
        'GET,POST',
      );
      expect(preflight.headers['access-control-allow-headers']).toMatch(
        /content-type/i,
      );
    });

    it('otro origen no recibe permiso', async () => {
      const res = await get('/catalogs')
        .set('Origin', 'https://evil.example')
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('el origen del portal no se abre para el resto de la API', async () => {
      const res = await http
        .get('/health')
        .set('Origin', PUBLIC_ORIGIN)
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      const preflight = await http
        .options('/charges')
        .set('Origin', PUBLIC_ORIGIN)
        .set('Access-Control-Request-Method', 'POST');
      expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('los orígenes de CORS_ORIGINS siguen funcionando para la API', async () => {
      const res = await http
        .get('/health')
        .set('Origin', 'http://localhost:8081')
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBe(
        'http://localhost:8081',
      );
    });
  });
});
