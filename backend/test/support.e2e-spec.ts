import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  createTestApp,
  loginAs,
  resetDatabase,
  resetThrottling,
  seedBusiness,
  seedUser,
} from './utils/test-app';

describe('Buzón de ayuda (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let admin: string;
  let seller: string;
  let staff: string;

  beforeAll(async () => {
    ({ app } = await createTestApp());
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    resetThrottling(app);
    await resetDatabase(app);
    const business = await seedBusiness(app);
    await seedUser(app, business.id, {
      username: 'leo',
      password: 'leo-12345',
    });
    const other = await seedBusiness(app, {
      name: 'Cóbrale soporte',
      adminUsername: 'soporte',
      apiKey: 'pey_key_sop',
    });
    void other;
    admin = await loginAs(app, 'dueno', 'admin-12345');
    seller = await loginAs(app, 'leo', 'leo-12345');
    staff = await loginAs(app, 'soporte', 'admin-12345');
  });

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('desde el panel: se guarda con quién escribió y le llega la respuesta', async () => {
    await http
      .post('/support')
      .set(auth(seller))
      .send({
        topic: 'avisos-de-pago',
        message: 'Pagaron y el cobro sigue pendiente',
        page: '/panel/cobros/3',
      })
      .expect(201);

    const before = await http
      .get('/support/mine')
      .set(auth(seller))
      .expect(200);
    expect(before.body.staff).toBe(false);
    expect(before.body.messages[0]).toMatchObject({
      topic: 'avisos-de-pago',
      status: 'nuevo',
      reply: null,
    });

    const inbox = await http.get('/support/inbox').set(auth(staff)).expect(200);
    expect(inbox.body.messages[0]).toMatchObject({
      name: 'leo',
      source: 'panel',
      page: '/panel/cobros/3',
    });
    const id = inbox.body.messages[0].id as number;

    await http
      .post(`/support/${id}/reply`)
      .set(auth(staff))
      .send({ reply: 'Revisa el webhook en Ajustes.' })
      .expect(204);
    const after = await http.get('/support/mine').set(auth(seller)).expect(200);
    expect(after.body.messages[0]).toMatchObject({
      status: 'respondido',
      reply: 'Revisa el webhook en Ajustes.',
    });
    // Otro del mismo negocio no ve mensajes ajenos.
    expect(
      (await http.get('/support/mine').set(auth(admin))).body.messages,
    ).toEqual([]);
  });

  it('solo el equipo de soporte ve y contesta el buzón', async () => {
    expect((await http.get('/support/mine').set(auth(staff))).body.staff).toBe(
      true,
    );
    await http.get('/support/inbox').set(auth(admin)).expect(403);
    await http
      .post('/support/1/reply')
      .set(auth(admin))
      .send({ reply: 'hola' })
      .expect(403);
  });

  it('valida el tema y el largo del mensaje', async () => {
    await http
      .post('/support')
      .set(auth(admin))
      .send({ topic: 'otro', message: 'ayuda' })
      .expect(400);
    await http
      .post('/support')
      .set(auth(admin))
      .send({ topic: 'inventado', message: 'Necesito ayuda con algo' })
      .expect(400);
  });

  it('sin sesión (plugin): pide nombre y correo, y la trampa para bots no guarda nada', async () => {
    const msg = {
      topic: 'plugin-woocommerce',
      message: 'No me aparece CoDi en el checkout',
      name: 'Rosa',
      email: 'rosa@example.com',
      source: 'plugin',
    };
    await http
      .post('/public/support')
      .send({ ...msg, email: 'no-es-correo' })
      .expect(400);
    await http.post('/public/support').send(msg).expect(201);
    await http
      .post('/public/support')
      .send({ ...msg, website: 'http://spam.test' })
      .expect(201);
    const inbox = await http.get('/support/inbox').set(auth(staff)).expect(200);
    expect(inbox.body.messages).toHaveLength(1);
    expect(inbox.body.messages[0]).toMatchObject({
      source: 'plugin',
      contactEmail: 'rosa@example.com',
      businessId: null,
    });
  });

  it('sin sesión tiene límite por IP', async () => {
    const msg = {
      topic: 'otro',
      message: 'Hola, tengo una duda',
      name: 'Ana',
      email: 'ana@example.com',
      source: 'web',
    };
    for (let i = 0; i < 5; i++)
      await http
        .post('/public/support')
        .set('X-Forwarded-For', '203.0.113.9')
        .send(msg)
        .expect(201);
    await http
      .post('/public/support')
      .set('X-Forwarded-For', '203.0.113.9')
      .send(msg)
      .expect(429);
  });
});
