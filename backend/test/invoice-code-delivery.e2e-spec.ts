import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { Webhook } from 'standardwebhooks';
import { DataSource } from 'typeorm';
import type { PublicCharge } from '../src/modules/charges/interfaces/public-charge.interface';
import { INVOICE_DELIVERY_SETTINGS } from '../src/modules/invoicing/constants/invoicing.constants';
import type { InvoiceDeliverySettings } from '../src/modules/invoicing/interfaces/invoice-delivery.interfaces';
import { InvoiceCodeDeliveryService } from '../src/modules/invoicing/services/invoice-code-delivery.service';
import { FakeInvoiceMailer } from './fakes/fake-invoice-mailer';
import { FakePeyClient } from './fakes/fake-pey-client';
import { FakeWhatsAppClient } from './fakes/fake-whatsapp-client';
import {
  createTestApp,
  loginAs,
  resetDatabase,
  resetThrottling,
  seedBusiness,
  seedUser,
  TEST_WEBHOOK_SECRET,
} from './utils/test-app';

const CODE = '7K3M9Q2X';
const PORTAL = 'https://facturas.ejemplo.mx/?codigo={code}';
const TEMPLATE = 'codigo_factura';
const FROM = 'Cóbrale <facturas@ejemplo.mx>';
const LEGAL = {
  legalName: 'Ana Pérez López',
  taxId: 'PELA800101AB1',
  taxSystem: '612',
  zip: '44940',
};
const MESSAGE =
  'Tacos Ana: recibimos tu pago de $150.00. ¿Necesitas factura? Entra a https://facturas.ejemplo.mx/?codigo=7K3M9Q2X con tu código 7K3M9Q2X.';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Delivery {
  channel: string;
  to: string;
  sent: boolean;
  fallbackUrl?: string;
}

describe('Envío del código de facturación (e2e)', () => {
  let app: INestApplication;
  let pey: FakePeyClient;
  let whatsapp: FakeWhatsAppClient;
  let mailer: FakeInvoiceMailer;
  let http: ReturnType<typeof request>;
  let db: DataSource;
  let settings: InvoiceDeliverySettings;
  let businessId: number;
  let anaId: number;
  let ana: string;
  let bea: string;
  let admin: string;
  let webhookPath: string;
  let messageCounter = 0;

  beforeAll(async () => {
    ({ app, pey, whatsapp, mailer } = await createTestApp());
    http = request(app.getHttpServer());
    db = app.get(DataSource);
    settings = app.get<InvoiceDeliverySettings>(INVOICE_DELIVERY_SETTINGS);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    Object.assign(settings, {
      portalUrl: PORTAL,
      whatsappTemplate: TEMPLATE,
      sesFrom: FROM,
    });
    resetThrottling(app);
    await resetDatabase(app);
    pey.reset();
    whatsapp.reset();
    mailer.reset();
    const business = await seedBusiness(app, { name: 'Tacos Ana' });
    businessId = business.id;
    webhookPath = `/webhooks/pey/${business.webhookSlug}`;
    const anaUser = await seedUser(app, business.id, {
      username: 'ana',
      name: 'Ana',
      password: 'ana-12345',
    });
    anaId = anaUser.id;
    await seedUser(app, business.id, {
      username: 'bea',
      name: 'Bea',
      password: 'bea-12345',
    });
    admin = await loginAs(app, 'dueno', 'admin-12345');
    ana = await loginAs(app, 'ana', 'ana-12345');
    bea = await loginAs(app, 'bea', 'bea-12345');
  });

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function seedCharge(
    options: {
      code?: string | null;
      status?: 'paid' | 'pending';
      tipCents?: number;
    } = {},
  ): Promise<number> {
    const { code = CODE, status = 'paid', tipCents = 0 } = options;
    const [row] = await db.query<{ id: number }[]>(
      `INSERT INTO charges (business_id, seller_id, payer_phone, amount_cents, tip_cents,
         status, paid_via, paid_at, invoice_code, invoice_status)
       VALUES ($1, $2, '5512345678', $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [
        businessId,
        anaId,
        15000 + tipCents,
        tipCents,
        status,
        status === 'paid' ? 'push' : null,
        status === 'paid' ? new Date('2026-11-28T20:30:00.000Z') : null,
        code,
        code ? 'available' : null,
      ],
    );
    return row.id;
  }

  const send = (chargeId: number, body: object, token = ana) =>
    http
      .post(`/charges/${chargeId}/invoice-code/send`)
      .set(auth(token))
      .send(body);

  const deliveryRows = () =>
    db.query<Record<string, unknown>[]>(
      'SELECT * FROM invoice_code_deliveries ORDER BY id',
    );

  describe('validación y permisos', () => {
    it('sin sesión: 401', async () => {
      const id = await seedCharge();
      await http
        .post(`/charges/${id}/invoice-code/send`)
        .send({ channel: 'email', to: 'a@b.com' })
        .expect(401);
    });

    it('sin INVOICE_PORTAL_URL: 503', async () => {
      settings.portalUrl = undefined;
      const id = await seedCharge();
      const res = await send(id, {
        channel: 'whatsapp',
        to: '5512345678',
      }).expect(503);
      expect((res.body as { message: string }).message).toBe(
        'Falta configurar la página donde tus clientes piden su factura.',
      );
    });

    it('cobro sin código: 409', async () => {
      const id = await seedCharge({ code: null });
      const res = await send(id, {
        channel: 'whatsapp',
        to: '5512345678',
      }).expect(409);
      expect((res.body as { message: string }).message).toBe(
        'Este cobro todavía no tiene código de factura.',
      );
    });

    it('cobro pendiente: 409', async () => {
      const id = await seedCharge({ status: 'pending' });
      await send(id, { channel: 'whatsapp', to: '5512345678' }).expect(409);
    });

    it('vendedor ajeno: 404; admin sí puede; cobro inexistente: 404', async () => {
      const id = await seedCharge();
      await send(id, { channel: 'whatsapp', to: '5512345678' }, bea).expect(
        404,
      );
      await send(id, { channel: 'whatsapp', to: '5512345678' }, admin).expect(
        200,
      );
      await send(9999, { channel: 'whatsapp', to: '5512345678' }).expect(404);
    });

    it('canal o destino inválidos: 400/422 con mensaje en español', async () => {
      const id = await seedCharge();
      await send(id, { channel: 'sms', to: '5512345678' }).expect(400);
      await send(id, { channel: 'whatsapp' }).expect(400);
      const phone = await send(id, { channel: 'whatsapp', to: '123' }).expect(
        422,
      );
      expect((phone.body as { message: string }).message).toBe(
        'Escribe un celular de 10 dígitos.',
      );
      const email = await send(id, {
        channel: 'email',
        to: 'no-es-correo',
      }).expect(422);
      expect((email.body as { message: string }).message).toBe(
        'Escribe un correo válido.',
      );
      expect(whatsapp.templates).toHaveLength(0);
      expect(await deliveryRows()).toHaveLength(0);
    });
  });

  describe('WhatsApp', () => {
    it('con plantilla: la manda por Meta con 4 parámetros a 52 + 10 dígitos', async () => {
      const id = await seedCharge({ tipCents: 2000 });
      const res = await send(id, {
        channel: 'whatsapp',
        to: '+52 55-1234-5678',
      }).expect(200);
      expect(res.body).toEqual({
        delivery: { channel: 'whatsapp', to: '55 •••• 5678', sent: true },
      });
      expect(whatsapp.templates).toEqual([
        {
          to: '525512345678',
          name: TEMPLATE,
          language: 'es_MX',
          bodyParams: [
            'Tacos Ana',
            '$150.00',
            'https://facturas.ejemplo.mx/?codigo=7K3M9Q2X',
            CODE,
          ],
        },
      ]);
    });

    it('sin plantilla: respaldo wa.me con el mensaje codificado y sin llamar a Meta', async () => {
      settings.whatsappTemplate = undefined;
      const id = await seedCharge();
      const res = await send(id, {
        channel: 'whatsapp',
        to: '5512345678',
      }).expect(200);
      expect(res.body).toEqual({
        delivery: {
          channel: 'whatsapp',
          to: '55 •••• 5678',
          sent: false,
          fallbackUrl: `https://wa.me/525512345678?text=${encodeURIComponent(MESSAGE)}`,
        },
      });
      expect(whatsapp.templates).toHaveLength(0);
    });

    it('Meta rechaza la plantilla: respaldo wa.me y se registra el error sin el número', async () => {
      whatsapp.rejectNextTemplate();
      const id = await seedCharge();
      const res = await send(id, {
        channel: 'whatsapp',
        to: '5512345678',
      }).expect(200);
      const delivery = (res.body as { delivery: Delivery }).delivery;
      expect(delivery.sent).toBe(false);
      expect(delivery.fallbackUrl).toBe(
        `https://wa.me/525512345678?text=${encodeURIComponent(MESSAGE)}`,
      );
      const [row] = await deliveryRows();
      expect(row.sent).toBe(false);
      expect(row.error).toEqual(expect.any(String));
      expect(JSON.stringify(row)).not.toContain('5512345678');
    });
  });

  describe('correo', () => {
    it('sin SES_FROM: 503', async () => {
      settings.sesFrom = undefined;
      const id = await seedCharge();
      const res = await send(id, {
        channel: 'email',
        to: 'claudia@gmail.com',
      }).expect(503);
      expect((res.body as { message: string }).message).toBe(
        'El envío por correo no está disponible por ahora.',
      );
    });

    it('lo manda por SES con asunto y cuerpo, escapando los valores', async () => {
      await db.query(`UPDATE businesses SET name = $1 WHERE id = $2`, [
        'Tacos <Ana> & Hijos',
        businessId,
      ]);
      const id = await seedCharge();
      const res = await send(id, {
        channel: 'email',
        to: ' Claudia@Gmail.com ',
      }).expect(200);
      expect(res.body).toEqual({
        delivery: { channel: 'email', to: 'cl•••@gmail.com', sent: true },
      });
      expect(mailer.sent).toHaveLength(1);
      const mail = mailer.sent[0];
      expect(mail.from).toBe(FROM);
      expect(mail.to).toBe('claudia@gmail.com');
      expect(mail.subject).toBe(
        'Tu código para facturar tu compra en Tacos <Ana> & Hijos',
      );
      expect(mail.text).toContain('Tacos <Ana> & Hijos');
      expect(mail.text).toContain('$150.00');
      expect(mail.text).toContain(
        'https://facturas.ejemplo.mx/?codigo=7K3M9Q2X',
      );
      expect(mail.html).toContain('Tacos &lt;Ana&gt; &amp; Hijos');
      expect(mail.html).not.toContain('<Ana>');
      expect(mail.html).toContain(CODE);
    });

    it('si SES falla: 503 y queda registrado como no enviado', async () => {
      mailer.failNext();
      const id = await seedCharge();
      const res = await send(id, {
        channel: 'email',
        to: 'claudia@gmail.com',
      }).expect(503);
      expect((res.body as { message: string }).message).toBe(
        'No pudimos mandar el correo. Intenta de nuevo en un momento.',
      );
      const [row] = await deliveryRows();
      expect(row.sent).toBe(false);
      expect(row.error).toEqual(expect.any(String));
    });
  });

  describe('registro y límites', () => {
    it('guarda enmascarado y con hash, nunca el destino completo', async () => {
      const id = await seedCharge();
      await send(id, { channel: 'whatsapp', to: '5512345678' }).expect(200);
      await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(200);
      const rows = await deliveryRows();
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({
        charge_id: id,
        business_id: businessId,
        channel: 'whatsapp',
        to_masked: '55 •••• 5678',
        sent: true,
        automatic: false,
        sent_by_user_id: anaId,
        error: null,
      });
      expect(rows[0].to_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(rows[1]).toMatchObject({
        channel: 'email',
        to_masked: 'cl•••@gmail.com',
      });
      const text = JSON.stringify(rows);
      expect(text).not.toContain('5512345678');
      expect(text).not.toContain('claudia@gmail.com');
    });

    it('máximo 5 envíos por cobro por hora: el sexto es 429 y no sale nada', async () => {
      const id = await seedCharge();
      for (let i = 0; i < 5; i++)
        await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(
          200,
        );
      const res = await send(id, {
        channel: 'email',
        to: 'claudia@gmail.com',
      }).expect(429);
      expect((res.body as { message: string }).message).toBe(
        'Ya mandaste este código varias veces. Espera un poco.',
      );
      expect(mailer.sent).toHaveLength(5);
      // Otro cobro no se ve afectado.
      const other = await seedCharge({ code: 'ABCDEFGH' });
      await send(other, { channel: 'email', to: 'claudia@gmail.com' }).expect(
        200,
      );
    });

    it('los envíos de hace más de una hora ya no cuentan', async () => {
      const id = await seedCharge();
      for (let i = 0; i < 5; i++)
        await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(
          200,
        );
      await db.query(
        `UPDATE invoice_code_deliveries SET created_at = now() - interval '2 hours'`,
      );
      await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(200);
    });

    it('límite por usuario: demasiados envíos en una hora -> 429', async () => {
      for (let i = 0; i < 30; i++) {
        const id = await seedCharge({
          code: `CODE${String(i).padStart(4, '0')}`,
        });
        await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(
          200,
        );
      }
      const id = await seedCharge({ code: 'ZZZZZZZZ' });
      await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(429);
      // Otra persona del equipo no se afecta.
      await send(
        id,
        { channel: 'email', to: 'claudia@gmail.com' },
        admin,
      ).expect(200);
    });
  });

  describe('detalle del cobro', () => {
    it('PublicCharge.invoicing.deliveries trae los últimos 5 con el destino enmascarado', async () => {
      const id = await seedCharge();
      await send(id, { channel: 'whatsapp', to: '5512345678' }).expect(200);
      await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(200);
      const res = await http.get(`/charges/${id}`).set(auth(ana)).expect(200);
      const { invoicing } = (res.body as { charge: PublicCharge }).charge;
      expect(invoicing).toEqual({
        code: CODE,
        status: 'available',
        deliveries: [
          {
            channel: 'email',
            to: 'cl•••@gmail.com',
            sent: true,
            automatic: false,
            at: expect.any(String) as string,
          },
          {
            channel: 'whatsapp',
            to: '55 •••• 5678',
            sent: true,
            automatic: false,
            at: expect.any(String) as string,
          },
        ],
        creditNote: null,
      });
    });

    it('sin envíos: lista vacía; la lista de cobros también la trae', async () => {
      const id = await seedCharge();
      await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(200);
      const list = await http.get('/charges').set(auth(ana)).expect(200);
      const [charge] = (list.body as { charges: PublicCharge[] }).charges;
      expect(charge.invoicing?.deliveries).toHaveLength(1);

      const second = await seedCharge({ code: 'ABCDEFGH' });
      const res = await http
        .get(`/charges/${second}`)
        .set(auth(ana))
        .expect(200);
      expect((res.body as { charge: PublicCharge }).charge.invoicing).toEqual({
        code: 'ABCDEFGH',
        status: 'available',
        deliveries: [],
        creditNote: null,
      });
    });

    it('solo los últimos 5', async () => {
      const id = await seedCharge();
      for (let i = 0; i < 5; i++)
        await send(id, { channel: 'email', to: 'claudia@gmail.com' }).expect(
          200,
        );
      await db.query(
        `UPDATE invoice_code_deliveries SET created_at = now() - interval '2 hours'`,
      );
      await send(id, { channel: 'whatsapp', to: '5512345678' }).expect(200);
      const res = await http.get(`/charges/${id}`).set(auth(ana)).expect(200);
      const { invoicing } = (res.body as { charge: PublicCharge }).charge;
      expect(invoicing?.deliveries).toHaveLength(5);
      expect(invoicing?.deliveries[0].channel).toBe('whatsapp');
    });
  });

  describe('envío automático en cobros por push', () => {
    /** Crea un cobro de Ana por push (o QR) y lo paga por webhook. */
    async function payCharge(method: 'push' | 'qr' = 'push') {
      const created = await http
        .post('/charges')
        .set(auth(ana))
        .send(
          method === 'push'
            ? { phone: '5512345678', amount: 150 }
            : { method: 'qr', amount: 150 },
        )
        .expect(201);
      const chargeId = (created.body as { charge: PublicCharge }).charge.id;
      const datePaid = Math.floor(Date.now() / 1000);
      let payload: object;
      if (method === 'qr') {
        const txId = pey.payQr('IDC1');
        payload = {
          type: 'codi.qr.payment_received',
          codiQrId: 'IDC1',
          transactionId: txId,
          amount: 150,
          datePaid,
          metadata: {},
          numRef: '1',
        };
      } else {
        const txId = `TX${chargeId}`;
        pey.pay(txId, { datePaid });
        payload = {
          type: 'codi.pn.payment_received',
          transactionId: txId,
          amount: 150,
          datePaid,
          metadata: { trackingKey: 'RASTREO1' },
          numRef: '1',
        };
      }
      const id = `msg_${++messageCounter}`;
      const body = JSON.stringify(payload);
      const at = new Date();
      await http
        .post(webhookPath)
        .set('content-type', 'application/json')
        .set('webhook-id', id)
        .set('webhook-timestamp', String(Math.floor(at.getTime() / 1000)))
        .set(
          'webhook-signature',
          new Webhook(TEST_WEBHOOK_SECRET).sign(id, at, body),
        )
        .send(body)
        .expect(200);
      return chargeId;
    }

    async function enableInvoicing() {
      await http
        .put('/businesses/me/invoicing/legal')
        .set(auth(admin))
        .send(LEGAL)
        .expect(200);
    }

    async function waitForRows(count: number) {
      for (let i = 0; i < 40; i++) {
        const rows = await deliveryRows();
        if (rows.length >= count) return rows;
        await sleep(50);
      }
      return deliveryRows();
    }

    it('manda la plantilla al celular del pagador y lo registra como automático', async () => {
      await enableInvoicing();
      const chargeId = await payCharge();
      const [row] = await waitForRows(1);
      expect(row).toMatchObject({
        charge_id: chargeId,
        channel: 'whatsapp',
        to_masked: '55 •••• 5678',
        sent: true,
        automatic: true,
        sent_by_user_id: null,
      });
      expect(whatsapp.templates).toHaveLength(1);
      const [template] = whatsapp.templates;
      expect(template.to).toBe('525512345678');
      expect(template.name).toBe(TEMPLATE);
      expect(template.bodyParams[0]).toBe('Tacos Ana');
      expect(template.bodyParams[1]).toBe('$150.00');
      const [{ invoice_code: code }] = await db.query<
        { invoice_code: string }[]
      >('SELECT invoice_code FROM charges WHERE id = $1', [chargeId]);
      expect(template.bodyParams[3]).toBe(code);
      expect(template.bodyParams[2]).toBe(
        `https://facturas.ejemplo.mx/?codigo=${code}`,
      );
    });

    it('una sola vez por cobro', async () => {
      await enableInvoicing();
      const chargeId = await payCharge();
      await waitForRows(1);
      const service = app.get(InvoiceCodeDeliveryService);
      await service.sendAutomatic(chargeId);
      await service.sendAutomatic(chargeId);
      expect(whatsapp.templates).toHaveLength(1);
      expect(await deliveryRows()).toHaveLength(1);
    });

    it('no bloquea el pago aunque Meta rechace la plantilla', async () => {
      await enableInvoicing();
      whatsapp.rejectNextTemplate();
      const chargeId = await payCharge();
      const [row] = await waitForRows(1);
      expect(row).toMatchObject({ sent: false, automatic: true });
      const res = await http
        .get(`/charges/${chargeId}`)
        .set(auth(ana))
        .expect(200);
      expect((res.body as { charge: PublicCharge }).charge.status).toBe('paid');
    });

    it('sin plantilla no manda nada', async () => {
      await enableInvoicing();
      settings.whatsappTemplate = undefined;
      await payCharge();
      await sleep(300);
      expect(whatsapp.templates).toHaveLength(0);
      expect(await deliveryRows()).toHaveLength(0);
    });

    it('sin INVOICE_PORTAL_URL no manda nada', async () => {
      await enableInvoicing();
      settings.portalUrl = undefined;
      await payCharge();
      await sleep(300);
      expect(whatsapp.templates).toHaveLength(0);
    });

    it('cobro por QR (sin celular) no manda nada', async () => {
      await enableInvoicing();
      await payCharge('qr');
      await sleep(300);
      expect(whatsapp.templates).toHaveLength(0);
      expect(await deliveryRows()).toHaveLength(0);
    });

    it('negocio sin facturación (sin código) no manda nada', async () => {
      await payCharge();
      await sleep(300);
      expect(whatsapp.templates).toHaveLength(0);
    });
  });
});
