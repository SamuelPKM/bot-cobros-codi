import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { FakeOnlineStore } from './fakes/fake-online-store';
import {
  createTestApp,
  loginAs,
  resetDatabase,
  resetThrottling,
  seedBusiness,
  seedUser,
} from './utils/test-app';

describe('QR vigentes y tienda en línea (e2e)', () => {
  let app: INestApplication;
  let store: FakeOnlineStore;
  let http: ReturnType<typeof request>;
  let admin: string;
  let seller: string;

  beforeAll(async () => {
    ({ app, onlineStore: store } = await createTestApp());
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    resetThrottling(app);
    await resetDatabase(app);
    store.reset();
    const business = await seedBusiness(app);
    await seedUser(app, business.id, {
      username: 'leo',
      password: 'leo-12345',
    });
    admin = await loginAs(app, 'dueno', 'admin-12345');
    seller = await loginAs(app, 'leo', 'leo-12345');
  });

  const as = (token: string) => ({
    get: (path: string) =>
      http.get(path).set('Authorization', `Bearer ${token}`),
    put: (path: string, body: object) =>
      http.put(path).set('Authorization', `Bearer ${token}`).send(body),
    post: (path: string, body: object) =>
      http.post(path).set('Authorization', `Bearer ${token}`).send(body),
    delete: (path: string) =>
      http.delete(path).set('Authorization', `Bearer ${token}`),
  });

  describe('GET /charges/qr-vigentes', () => {
    it('lista los QR que se pueden pagar; el vendedor solo ve los suyos', async () => {
      await as(admin)
        .post('/charges', { method: 'qr', amount: 50, concept: 'Mesa 1' })
        .expect(201);
      await as(seller)
        .post('/charges', { method: 'qr', amount: 80 })
        .expect(201);
      await as(seller)
        .post('/charges', { method: 'push', amount: 20, phone: '5512345678' })
        .expect(201);

      const all = await as(admin).get('/charges/qr-vigentes').expect(200);
      const items = all.body.items as {
        charge: { amount: number };
        qr: { qrString: string; expiresAt: string };
      }[];
      expect(items.map((i) => i.charge.amount)).toEqual([80, 50]);
      expect(items[0].qr.qrString).toBeTruthy();

      const mine = await as(seller).get('/charges/qr-vigentes').expect(200);
      expect(mine.body.items).toHaveLength(1);
    });

    it('un QR vencido ya no aparece', async () => {
      await as(admin)
        .post('/charges', { method: 'qr', amount: 50 })
        .expect(201);
      await app
        .get(DataSource)
        .query(
          `UPDATE payment_attempts SET expires_at = now() - interval '1 minute'`,
        );
      const res = await as(admin).get('/charges/qr-vigentes').expect(200);
      expect(res.body.items).toEqual([]);
    });
  });

  describe('/online-store', () => {
    it('conecta la tienda con su código y muestra sus QR vigentes', async () => {
      const before = await as(admin).get('/online-store').expect(200);
      expect(before.body.onlineStore).toMatchObject({
        available: true,
        linked: false,
      });

      const linked = await as(admin)
        .put('/online-store', { code: store.validToken })
        .expect(200);
      expect(linked.body.onlineStore).toMatchObject({
        linked: true,
        storeName: 'Tienda Demo',
      });

      store.qrs = [
        {
          id: 'c1',
          orderId: '16',
          amount: '5.00',
          expiresAt: 1_900_000_000,
          qrString: '{"TYP":19}',
        },
      ];
      const qrs = await as(admin).get('/online-store/qr-vigentes').expect(200);
      expect(qrs.body).toEqual({
        storeName: 'Tienda Demo',
        reachable: true,
        qrs: [
          {
            id: 'c1',
            orderId: '16',
            amount: 5,
            expiresAt: new Date(1_900_000_000_000).toISOString(),
            qrString: '{"TYP":19}',
          },
        ],
      });
      expect(store.calls.at(-1)).toEqual({
        path: '/charges?status=pending&method=qr&limit=50',
        token: store.validToken,
      });

      // El código queda cifrado en la base, nunca en claro.
      const [row] = await app
        .get(DataSource)
        .query(`SELECT token_sealed FROM online_store_links`);
      expect(row.token_sealed).not.toContain('lk_');
    });

    it('rechaza códigos con otro formato o que la tienda no reconoce', async () => {
      await as(admin).put('/online-store', { code: 'st_abc.def' }).expect(400);
      await as(admin)
        .put('/online-store', { code: `lk_0123456789abcdef.${'b'.repeat(43)}` })
        .expect(400);
      store.down = true;
      await as(admin)
        .put('/online-store', { code: store.validToken })
        .expect(503);
      expect(
        (await as(admin).get('/online-store')).body.onlineStore.linked,
      ).toBe(false);
    });

    it('si la tienda revoca el código, lo dice en lugar de fallar', async () => {
      await as(admin)
        .put('/online-store', { code: store.validToken })
        .expect(200);
      store.validToken = `lk_0123456789abcdef.${'c'.repeat(43)}`;
      const res = await as(admin).get('/online-store/qr-vigentes').expect(200);
      expect(res.body).toMatchObject({ reachable: false, qrs: [] });
    });

    it('solo el admin: el vendedor no la ve ni la conecta; y se puede desconectar', async () => {
      await as(seller).get('/online-store').expect(403);
      await as(seller)
        .put('/online-store', { code: store.validToken })
        .expect(403);
      await as(admin)
        .put('/online-store', { code: store.validToken })
        .expect(200);
      await as(admin).delete('/online-store').expect(204);
      expect(
        (await as(admin).get('/online-store')).body.onlineStore.linked,
      ).toBe(false);
      await as(admin).get('/online-store/qr-vigentes').expect(404);
    });
  });
});
