import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { Webhook } from 'standardwebhooks';
import { DataSource } from 'typeorm';
import { SecretBox } from '../src/shared/security/secret-box';
import type { PublicCharge } from '../src/modules/charges/interfaces/public-charge.interface';
import {
  FACTURAPI_SETTINGS,
  INVOICING_SECRET_BOX,
} from '../src/modules/invoicing/constants/invoicing.constants';
import { FacturapiError } from '../src/modules/invoicing/errors/facturapi.error';
import type { FacturapiSettings } from '../src/modules/invoicing/interfaces/facturapi-api.interface';
import { InvoiceCodeService } from '../src/modules/invoicing/services/invoice-code.service';
import { FakeFacturapiClientFactory } from './fakes/fake-facturapi-client';
import { FakePeyClient } from './fakes/fake-pey-client';
import {
  createTestApp,
  loginAs,
  resetDatabase,
  resetThrottling,
  seedBusiness,
  seedUser,
  TEST_WEBHOOK_SECRET,
} from './utils/test-app';

const LEGAL = {
  legalName: 'Ana Pérez López',
  taxId: 'PELA800101AB1',
  taxSystem: '612',
  zip: '44940',
};
const MANIFESTO_URL = 'https://www.facturapi.io/embedded/manifiesto';
/** DER mínimo: un SEQUENCE (0x30) con relleno. */
const CER = Buffer.concat([Buffer.from([0x30, 0x82]), Buffer.alloc(40, 7)]);
const KEY = Buffer.concat([Buffer.from([0x30, 0x82]), Buffer.alloc(40, 8)]);
const PASSWORD = 'contrasena-ficticia-12345678';

const rejection = (message: string, status = 400) =>
  new FacturapiError(message, { type: 'HTTP_ERROR', status });

describe('Facturación con cuenta de plataforma (e2e)', () => {
  let app: INestApplication;
  let pey: FakePeyClient;
  let facturapi: FakeFacturapiClientFactory;
  let http: ReturnType<typeof request>;
  let db: DataSource;
  let settings: FacturapiSettings;
  let box: SecretBox;
  let codes: InvoiceCodeService;
  let originalSettings: FacturapiSettings;
  let originalGenerate: () => string;
  let admin: string;
  let ana: string;
  let webhookPath: string;
  let messageCounter = 0;

  beforeAll(async () => {
    ({ app, pey, facturapi } = await createTestApp());
    http = request(app.getHttpServer());
    db = app.get(DataSource);
    settings = app.get<FacturapiSettings>(FACTURAPI_SETTINGS);
    originalSettings = { ...settings };
    box = app.get<SecretBox>(INVOICING_SECRET_BOX);
    codes = app.get(InvoiceCodeService);
    originalGenerate = codes.generate;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    Object.assign(settings, originalSettings);
    codes.generate = originalGenerate;
    resetThrottling(app);
    await resetDatabase(app);
    pey.reset();
    facturapi.reset();
    const business = await seedBusiness(app);
    webhookPath = `/webhooks/pey/${business.webhookSlug}`;
    await seedUser(app, business.id, {
      username: 'ana',
      name: 'Ana',
      password: 'ana-12345',
    });
    admin = await loginAs(app, 'dueno', 'admin-12345');
    ana = await loginAs(app, 'ana', 'ana-12345');
  });

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const getInvoicing = (token = admin) =>
    http.get('/businesses/me/invoicing').set(auth(token));
  const putLegal = (body: object = LEGAL, token = admin) =>
    http.put('/businesses/me/invoicing/legal').set(auth(token)).send(body);
  const patchProduct = (body: object, token = admin) =>
    http.patch('/businesses/me/invoicing/product').set(auth(token)).send(body);
  const putCertificate = (
    {
      cer = CER,
      key = KEY,
      password = PASSWORD,
      cerName = 'csd.cer',
      keyName = 'csd.key',
    }: {
      cer?: Buffer;
      key?: Buffer;
      /** null = sin el campo. */
      password?: string | null;
      cerName?: string;
      keyName?: string;
    } = {},
    token = admin,
  ) => {
    const req = http
      .put('/businesses/me/invoicing/certificate')
      .set(auth(token))
      .attach('cer', cer, cerName)
      .attach('key', key, keyName);
    return password === null ? req : req.field('password', password);
  };

  async function sealedRow() {
    const [row] = await db.query<
      {
        organization_id: string | null;
        org_key_sealed: string | null;
        org_key_mode: string | null;
        certificate_uploaded_at: Date | null;
        certificate_expires_at: Date | null;
      }[]
    >('SELECT * FROM business_invoicing');
    return row;
  }

  function deliver(payload: object) {
    const id = `msg_${++messageCounter}`;
    const body = JSON.stringify(payload);
    const at = new Date();
    return http
      .post(webhookPath)
      .set('content-type', 'application/json')
      .set('webhook-id', id)
      .set('webhook-timestamp', String(Math.floor(at.getTime() / 1000)))
      .set(
        'webhook-signature',
        new Webhook(TEST_WEBHOOK_SECRET).sign(id, at, body),
      )
      .send(body);
  }

  /** Crea un cobro de Ana y lo paga por push. Devuelve su id. */
  async function payCharge(amount = 150) {
    const created = await http
      .post('/charges')
      .set(auth(ana))
      .send({ phone: '5512345678', amount })
      .expect(201);
    const chargeId = (created.body as { charge: PublicCharge }).charge.id;
    const txId = `TX${chargeId}`;
    const datePaid = Math.floor(Date.now() / 1000);
    pey.pay(txId, { datePaid });
    await deliver({
      type: 'codi.pn.payment_received',
      transactionId: txId,
      amount,
      datePaid,
      metadata: { trackingKey: 'RASTREO1' },
      numRef: '1',
    }).expect(200);
    return chargeId;
  }

  async function getCharge(id: number): Promise<PublicCharge> {
    const res = await http.get(`/charges/${id}`).set(auth(ana)).expect(200);
    return (res.body as { charge: PublicCharge }).charge;
  }

  describe('GET /businesses/me/invoicing', () => {
    it('sin organización: valores por defecto y falta capturar datos fiscales', async () => {
      const res = await getInvoicing().expect(200);
      expect(res.body).toEqual({
        invoicing: {
          available: true,
          mode: 'test',
          legal: null,
          certificate: { uploaded: false, expiresAt: null },
          manifesto: { signed: null, url: MANIFESTO_URL },
          product: {
            productKey: '90101501',
            productDescription: 'Consumo',
            taxRate: 0.16,
          },
          ready: false,
          pendingSteps: ['Datos fiscales'],
        },
      });
      expect(facturapi.calls).toEqual([]);
    });

    it('en live sin organización faltan datos, CSD y carta', async () => {
      settings.mode = 'live';
      const res = await getInvoicing().expect(200);
      expect(res.body.invoicing).toMatchObject({
        mode: 'live',
        ready: false,
        pendingSteps: [
          'Datos fiscales',
          'Certificado (CSD)',
          'Carta manifiesto',
        ],
      });
    });

    it('solo el admin: un vendedor recibe 403 y sin sesión 401', async () => {
      await getInvoicing(ana).expect(403);
      await putLegal(LEGAL, ana).expect(403);
      await putCertificate({}, ana).expect(403);
      await patchProduct({ taxRate: 0 }, ana).expect(403);
      await http.get('/businesses/me/invoicing').expect(401);
      await http.put('/businesses/me/invoicing/legal').send(LEGAL).expect(401);
    });

    it('sin FACTURAPI_USER_KEY: available false y los cambios responden 503', async () => {
      settings.userKey = undefined;
      const res = await getInvoicing().expect(200);
      expect(res.body.invoicing).toMatchObject({
        available: false,
        ready: false,
      });
      const unavailable = {
        message: 'La facturación no está disponible por ahora.',
      };
      expect((await putLegal().expect(503)).body).toMatchObject(unavailable);
      expect((await putCertificate().expect(503)).body).toMatchObject(
        unavailable,
      );
      expect(
        (await patchProduct({ taxRate: 0 }).expect(503)).body,
      ).toMatchObject(unavailable);
      expect(facturapi.calls).toEqual([]);
    });

    it('con organización, refleja lo que dice Facturapi paso a paso (live)', async () => {
      settings.mode = 'live';
      await putLegal().expect(200);

      let res = await getInvoicing().expect(200);
      expect(res.body.invoicing).toMatchObject({
        ready: false,
        pendingSteps: ['Certificado (CSD)'],
        certificate: { uploaded: false, expiresAt: null },
        manifesto: { signed: null, url: MANIFESTO_URL },
      });

      await putCertificate().expect(200);
      res = await getInvoicing().expect(200);
      expect(res.body.invoicing).toMatchObject({
        ready: false,
        pendingSteps: ['Carta manifiesto'],
        certificate: { uploaded: true, expiresAt: '2030-05-05T20:55:33.468Z' },
        manifesto: { signed: false },
      });

      facturapi.signManifesto('org_fake_1');
      res = await getInvoicing().expect(200);
      expect(res.body.invoicing).toMatchObject({
        ready: true,
        pendingSteps: [],
        manifesto: { signed: true },
      });
    });

    it('si Facturapi no responde, devuelve lo propio y nunca dice que está listo en live', async () => {
      settings.mode = 'live';
      await putLegal().expect(200);
      facturapi.failNext(
        'getOrganization',
        new FacturapiError('caído', { type: 'NETWORK_ERROR' }),
      );
      const res = await getInvoicing().expect(200);
      expect(res.body.invoicing).toMatchObject({
        legal: LEGAL,
        ready: false,
        pendingSteps: ['Certificado (CSD)', 'Carta manifiesto'],
        manifesto: { signed: null },
      });
    });
  });

  describe('PUT /businesses/me/invoicing/legal', () => {
    it('crea la organización con el nombre del negocio, guarda su llave cifrada y los datos fiscales', async () => {
      const res = await putLegal().expect(200);
      expect(res.body.invoicing).toMatchObject({
        legal: LEGAL,
        ready: true,
        pendingSteps: [],
      });

      expect(facturapi.callsTo('createOrganization')).toHaveLength(1);
      expect([...facturapi.organizations.values()]).toEqual([
        expect.objectContaining({
          id: 'org_fake_1',
          name: 'Tacos Ana',
          legal: {
            name: 'Tacos Ana',
            legalName: LEGAL.legalName,
            taxSystem: LEGAL.taxSystem,
            zip: LEGAL.zip,
          },
        }),
      ]);
      // Todo se hace con la User Key de la plataforma.
      expect(new Set(facturapi.calls.map((c) => c.userKey))).toEqual(
        new Set(['sk_user_ficticia_de_pruebas']),
      );
      expect(facturapi.callsTo('getTestApiKey')).toHaveLength(1);
      expect(facturapi.callsTo('createLiveApiKey')).toHaveLength(0);

      const row = await sealedRow();
      expect(row).toMatchObject({
        organization_id: 'org_fake_1',
        org_key_mode: 'test',
      });
      expect(row.org_key_sealed).not.toContain('sk_test_fake');
      expect(box.open(row.org_key_sealed!)).toBe('sk_test_fake_org_fake_1');
    });

    it('en live crea una Live API Key', async () => {
      settings.mode = 'live';
      await putLegal().expect(200);
      expect(facturapi.callsTo('createLiveApiKey')).toHaveLength(1);
      expect(facturapi.callsTo('getTestApiKey')).toHaveLength(0);
      const row = await sealedRow();
      expect(row.org_key_mode).toBe('live');
      expect(box.open(row.org_key_sealed!)).toBe('sk_live_fake_org_fake_1_1');
    });

    it('es idempotente: dos llamadas seguidas dejan una sola organización', async () => {
      await putLegal().expect(200);
      await putLegal({ ...LEGAL, zip: '01000' }).expect(200);
      expect(facturapi.callsTo('createOrganization')).toHaveLength(1);
      expect(facturapi.organizations.size).toBe(1);
      expect(facturapi.callsTo('updateLegal')).toHaveLength(2);
      expect(facturapi.organizations.get('org_fake_1')?.legal?.zip).toBe(
        '01000',
      );
      const res = await getInvoicing().expect(200);
      expect(res.body.invoicing.legal).toMatchObject({ zip: '01000' });
    });

    it('es idempotente también con llamadas simultáneas', async () => {
      const release = facturapi.hold();
      const first = putLegal();
      const second = putLegal();
      const pending = Promise.all([
        first.then((r) => r),
        second.then((r) => r),
      ]);
      // Deja que ambas lleguen al lock antes de liberar a Facturapi.
      await new Promise((resolve) => setTimeout(resolve, 300));
      release();
      const [a, b] = await pending;
      expect([a.status, b.status]).toEqual([200, 200]);
      expect(facturapi.callsTo('createOrganization')).toHaveLength(1);
      expect(facturapi.organizations.size).toBe(1);
    });

    it('si cambió el modo de Facturapi, obtiene la llave del modo nuevo sin crear otra organización', async () => {
      await putLegal().expect(200);
      settings.mode = 'live';
      await putLegal().expect(200);
      expect(facturapi.callsTo('createOrganization')).toHaveLength(1);
      const row = await sealedRow();
      expect(row.org_key_mode).toBe('live');
      expect(box.open(row.org_key_sealed!)).toBe('sk_live_fake_org_fake_1_1');
    });

    it('un rechazo de Facturapi al crear la organización es 422 con su mensaje y no guarda nada', async () => {
      facturapi.failNext(
        'createOrganization',
        rejection('El nombre no es válido'),
      );
      const res = await putLegal().expect(422);
      expect(res.body.message).toBe('El nombre no es válido');
      expect((await sealedRow())?.organization_id ?? null).toBeNull();
      // El POST no se reintentó solo.
      expect(facturapi.callsTo('createOrganization')).toHaveLength(1);
    });

    it('un rechazo al actualizar los datos fiscales es 422 con su mensaje', async () => {
      facturapi.failNext('updateLegal', rejection('Régimen fiscal inválido'));
      const res = await putLegal().expect(422);
      expect(res.body.message).toBe('Régimen fiscal inválido');
    });

    it('si falla la llave después de crear la organización, un reintento no crea otra', async () => {
      facturapi.failNext(
        'getTestApiKey',
        new FacturapiError('caído', { type: 'NETWORK_ERROR' }),
      );
      const failed = await putLegal().expect(503);
      expect(failed.body.message).toBe(
        'No pudimos comunicarnos con el servicio de facturación. Intenta de nuevo en un momento.',
      );
      expect((await sealedRow()).organization_id).toBe('org_fake_1');

      await putLegal().expect(200);
      expect(facturapi.callsTo('createOrganization')).toHaveLength(1);
      expect(box.open((await sealedRow()).org_key_sealed!)).toBe(
        'sk_test_fake_org_fake_1',
      );
    });

    it('un fallo de red o una llave de plataforma rechazada es 503 sin detalles técnicos', async () => {
      facturapi.failNext(
        'createOrganization',
        new FacturapiError('Invalid API key', {
          type: 'HTTP_ERROR',
          status: 401,
        }),
      );
      const res = await putLegal().expect(503);
      expect(res.body.message).not.toContain('Invalid');
    });

    it('valida RFC, régimen, código postal y nombre', async () => {
      const cases: [object, string][] = [
        [
          { ...LEGAL, taxId: 'ABC' },
          'Escribe un RFC válido (12 o 13 caracteres)',
        ],
        [{ ...LEGAL, taxSystem: '999' }, 'Elige un régimen fiscal de la lista'],
        [{ ...LEGAL, zip: '4494' }, 'El código postal debe tener 5 dígitos'],
        [
          { ...LEGAL, legalName: '' },
          'El nombre fiscal debe tener de 1 a 100 caracteres',
        ],
      ];
      for (const [body, message] of cases) {
        const res = await putLegal(body).expect(400);
        expect(res.body.message).toContain(message);
      }
      await putLegal({ ...LEGAL, extra: 1 }).expect(400);
      expect(facturapi.calls).toEqual([]);
    });

    it('acepta el RFC en minúsculas y lo guarda en mayúsculas', async () => {
      await putLegal({ ...LEGAL, taxId: 'pela800101ab1' }).expect(200);
      const res = await getInvoicing().expect(200);
      expect(res.body.invoicing.legal.taxId).toBe('PELA800101AB1');
    });
  });

  describe('PUT /businesses/me/invoicing/certificate', () => {
    it('sin organización: 409', async () => {
      const res = await putCertificate().expect(409);
      expect(res.body.message).toBe('Primero guarda tus datos fiscales.');
      expect(facturapi.certificateUploads).toEqual([]);
    });

    it('reenvía el multipart a Facturapi y guarda solo la fecha y la vigencia', async () => {
      await putLegal().expect(200);
      const res = await putCertificate().expect(200);
      expect(res.body.invoicing.certificate).toEqual({
        uploaded: true,
        expiresAt: '2030-05-05T20:55:33.468Z',
      });

      expect(facturapi.certificateUploads).toHaveLength(1);
      const upload = facturapi.certificateUploads[0];
      expect(upload.organizationId).toBe('org_fake_1');
      expect(upload.userKey).toBe('sk_user_ficticia_de_pruebas');
      expect(Buffer.compare(upload.cer, CER)).toBe(0);
      expect(Buffer.compare(upload.key, KEY)).toBe(0);
      expect(upload.password).toBe(PASSWORD);

      // En la base solo quedan la fecha y la vigencia: nada de archivos ni contraseña.
      const row = await sealedRow();
      expect(row.certificate_uploaded_at).toBeInstanceOf(Date);
      expect(row.certificate_expires_at?.toISOString()).toBe(
        '2030-05-05T20:55:33.468Z',
      );
      const everything = JSON.stringify(
        await db.query('SELECT * FROM business_invoicing'),
      );
      expect(everything).not.toContain(PASSWORD);
      expect(everything).not.toContain(CER.toString('base64'));
      expect(everything).not.toContain(KEY.toString('base64'));
      const charges = JSON.stringify(await db.query('SELECT * FROM charges'));
      expect(charges).not.toContain(PASSWORD);
    });

    it('si el RFC del certificado coincide con el capturado, no hay aviso', async () => {
      await putLegal().expect(200);
      facturapi.setCertificateTaxId('org_fake_1', LEGAL.taxId);
      const res = await putCertificate().expect(200);
      expect(res.body.notice).toBeUndefined();
      expect(res.body.invoicing.legal.taxId).toBe(LEGAL.taxId);
    });

    it('si difiere, guarda el RFC del certificado y avisa con el RFC real', async () => {
      await putLegal().expect(200);
      facturapi.setCertificateTaxId('org_fake_1', 'XAXX010101000');
      const res = await putCertificate().expect(200);
      expect(res.body.notice).toBe(
        'Tomamos el RFC de tu certificado: XAXX010101000.',
      );
      expect(res.body.invoicing.legal.taxId).toBe('XAXX010101000');
      const [row] = await db.query<{ tax_id: string }[]>(
        'SELECT tax_id FROM business_invoicing',
      );
      expect(row.tax_id).toBe('XAXX010101000');
    });

    it('si falla la consulta del RFC, conserva el capturado y la subida no falla', async () => {
      await putLegal().expect(200);
      facturapi.setCertificateTaxId('org_fake_1', 'XAXX010101000');
      facturapi.failNext(
        'getOrganization',
        new FacturapiError('caído', { type: 'NETWORK_ERROR' }),
      );
      const res = await putCertificate().expect(200);
      expect(res.body.notice).toBeUndefined();
      expect(res.body.invoicing.certificate.uploaded).toBe(true);
      expect(res.body.invoicing.legal.taxId).toBe(LEGAL.taxId);
    });

    it('un rechazo de Facturapi (contraseña, RFC distinto, FIEL) es 422 con su mensaje', async () => {
      await putLegal().expect(200);
      facturapi.failNext(
        'uploadCertificate',
        rejection('La contraseña del certificado es incorrecta'),
      );
      const res = await putCertificate().expect(422);
      expect(res.body.message).toBe(
        'La contraseña del certificado es incorrecta',
      );
      expect((await sealedRow()).certificate_uploaded_at).toBeNull();
    });

    it('archivos de más de 50 KB: rechazado sin llamar a Facturapi', async () => {
      await putLegal().expect(200);
      const big = Buffer.concat([
        Buffer.from([0x30]),
        Buffer.alloc(60 * 1024, 1),
      ]);
      const res = await putCertificate({ cer: big });
      expect([400, 413]).toContain(res.status);
      expect(facturapi.certificateUploads).toEqual([]);
    });

    it('valida extensiones, contenido mínimo y contraseña', async () => {
      await putLegal().expect(200);
      await putCertificate({ cerName: 'csd.pem' }).expect(400);
      await putCertificate({ keyName: 'csd.txt' }).expect(400);
      await putCertificate({
        cer: Buffer.from('texto plano, no un DER'),
      }).expect(400);
      await putCertificate({ key: Buffer.alloc(0) }).expect(400);
      await putCertificate({ password: null }).expect(400);
      await putCertificate({ password: '' }).expect(400);
      await http
        .put('/businesses/me/invoicing/certificate')
        .set(auth(admin))
        .field('password', PASSWORD)
        .expect(400);
      expect(facturapi.certificateUploads).toEqual([]);
    });
  });

  describe('PATCH /businesses/me/invoicing/product', () => {
    it('cambia solo lo que viene', async () => {
      const res = await patchProduct({
        productKey: '50181900',
        productDescription: '  Pan dulce ',
        taxRate: 0,
      }).expect(200);
      expect(res.body.invoicing.product).toEqual({
        productKey: '50181900',
        productDescription: 'Pan dulce',
        taxRate: 0,
      });
      const again = await patchProduct({ taxRate: 0.16 }).expect(200);
      expect(again.body.invoicing.product).toEqual({
        productKey: '50181900',
        productDescription: 'Pan dulce',
        taxRate: 0.16,
      });
    });

    it('conserva el producto al guardar datos fiscales después', async () => {
      await patchProduct({ productKey: '50181900' }).expect(200);
      await putLegal().expect(200);
      const res = await getInvoicing().expect(200);
      expect(res.body.invoicing.product.productKey).toBe('50181900');
      expect(res.body.invoicing.legal).toMatchObject(LEGAL);
    });

    it('valida clave, descripción e IVA', async () => {
      for (const body of [
        { productKey: '123' },
        { productDescription: '' },
        { taxRate: 0.08 },
        { facturapiKey: 'sk_test_x' },
      ])
        await patchProduct(body).expect(400);
    });
  });

  describe('código de facturación propio', () => {
    it('un cobro pagado de un negocio con organización recibe un código único', async () => {
      await putLegal().expect(200);
      const callsBefore = facturapi.calls.length;
      const first = await payCharge(100);
      const second = await payCharge(200);
      // Facturapi no se llama al pagar: el timbrado es de una fase posterior.
      expect(facturapi.calls).toHaveLength(callsBefore);

      const a = (await getCharge(first)).invoicing;
      const b = (await getCharge(second)).invoicing;
      expect(a).toEqual({
        code: expect.stringMatching(/^[0-9A-HJKMNP-TV-Z]{8}$/),
        status: 'available',
        deliveries: [],
        creditNote: null,
      });
      expect(b?.code).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
      expect(b?.code).not.toBe(a?.code);
    });

    it('también si la organización aún no está lista (solo tiene organización)', async () => {
      settings.mode = 'live';
      await putLegal().expect(200); // falta CSD y carta
      const id = await payCharge();
      expect((await getCharge(id)).invoicing).toMatchObject({
        status: 'available',
      });
    });

    it('sin organización no genera código', async () => {
      const id = await payCharge();
      expect((await getCharge(id)).invoicing).toBeNull();
      const [row] = await db.query<{ invoice_code: string | null }[]>(
        'SELECT invoice_code FROM charges WHERE id = $1',
        [id],
      );
      expect(row.invoice_code).toBeNull();
    });

    it('un cobro sin pagar no tiene código', async () => {
      await putLegal().expect(200);
      const created = await http
        .post('/charges')
        .set(auth(ana))
        .send({ phone: '5512345678', amount: 90 })
        .expect(201);
      const charge = (created.body as { charge: PublicCharge }).charge;
      expect(charge.invoicing).toBeNull();
    });

    it('reintenta ante una colisión del índice único sin romper el pago', async () => {
      await putLegal().expect(200);
      const first = await payCharge(100);
      const taken = (await getCharge(first)).invoicing!.code;

      const sequence = [taken, taken, 'ZZZZZZZZ'];
      codes.generate = () => sequence.shift() ?? 'YYYYYYYY';
      const second = await payCharge(120);

      const charge = await getCharge(second);
      expect(charge.status).toBe('paid');
      expect(charge.invoicing).toEqual({
        code: 'ZZZZZZZZ',
        status: 'available',
        deliveries: [],
        creditNote: null,
      });
    });

    it('el índice único no deja dos cobros con el mismo código', async () => {
      await putLegal().expect(200);
      const first = await payCharge(100);
      const second = await payCharge(110);
      await expect(
        db.query(
          'UPDATE charges SET invoice_code = (SELECT invoice_code FROM charges WHERE id = $1) WHERE id = $2',
          [first, second],
        ),
      ).rejects.toThrow();
    });
  });
});
