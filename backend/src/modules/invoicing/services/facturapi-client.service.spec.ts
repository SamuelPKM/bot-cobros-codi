import { FacturapiClient } from './facturapi-client.service';

const BASE = 'https://facturapi.test/v2';
const USER_KEY = 'sk_user_ficticia123';

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

type Call = [string, RequestInit];

describe('FacturapiClient', () => {
  let fetch: jest.Mock;
  const client = () =>
    new FacturapiClient({
      userKey: USER_KEY,
      baseUrl: BASE,
      fetch: fetch,
      timeoutMs: 50,
    });
  const lastCall = (): Call => fetch.mock.calls.at(-1) as Call;
  const headersOf = (init: RequestInit) =>
    init.headers as Record<string, string>;

  beforeEach(() => {
    fetch = jest.fn();
  });

  it('createOrganization: POST /organizations con el nombre y la User Key', async () => {
    fetch.mockResolvedValue(reply(200, { id: 'org_1' }));
    await expect(client().createOrganization('Tacos Ana')).resolves.toEqual({
      id: 'org_1',
    });
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/organizations`);
    expect(init.method).toBe('POST');
    expect(headersOf(init).Authorization).toBe(`Bearer ${USER_KEY}`);
    expect(JSON.parse(init.body as string)).toEqual({ name: 'Tacos Ana' });
  });

  it('todas las llamadas piden los mensajes en español (Accept-Language: es)', async () => {
    fetch.mockImplementation(() =>
      Promise.resolve(reply(200, { id: 'org_1' })),
    );
    const api = client();
    await api.createOrganization('X');
    await api.getOrganization('org_1');
    await api.updateLegal('org_1', {
      name: 'X',
      legalName: 'X',
      taxSystem: '601',
      zip: '44940',
    });
    await api.uploadCertificate('org_1', {
      cer: Buffer.from('a'),
      key: Buffer.from('b'),
      password: 'x',
    });
    fetch.mockImplementation(() => Promise.resolve(reply(200, 'sk_test_x')));
    await api.getTestApiKey('org_1');
    await api.createLiveApiKey('org_1');
    expect(fetch).toHaveBeenCalledTimes(6);
    for (const [, init] of fetch.mock.calls as Call[])
      expect(headersOf(init)['Accept-Language']).toBe('es');
  });

  it('createOrganization: sin id en la respuesta es INVALID_RESPONSE y no reintenta', async () => {
    fetch.mockResolvedValue(reply(200, {}));
    await expect(client().createOrganization('X')).rejects.toMatchObject({
      type: 'INVALID_RESPONSE',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('un POST nunca se reintenta si la red falla', async () => {
    fetch.mockRejectedValue(new TypeError('fetch failed'));
    await expect(client().createOrganization('X')).rejects.toMatchObject({
      type: 'NETWORK_ERROR',
      isOutcomeUnknown: true,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('un timeout es TIMEOUT', async () => {
    fetch.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener('abort', () => {
            const e = new Error('timeout');
            e.name = 'TimeoutError';
            reject(e);
          });
        }),
    );
    await expect(client().getTestApiKey('org_1')).rejects.toMatchObject({
      type: 'TIMEOUT',
    });
  });

  it('getTestApiKey: GET /organizations/{id}/apikeys/test devuelve la llave (texto JSON)', async () => {
    fetch.mockResolvedValue(reply(200, 'sk_test_ficticia_org'));
    await expect(client().getTestApiKey('org_1')).resolves.toBe(
      'sk_test_ficticia_org',
    );
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/organizations/org_1/apikeys/test`);
    expect(init.method).toBe('GET');
  });

  it('createLiveApiKey: PUT /organizations/{id}/apikeys/live', async () => {
    fetch.mockResolvedValue(reply(200, 'sk_live_ficticia_org'));
    await expect(client().createLiveApiKey('org_1')).resolves.toBe(
      'sk_live_ficticia_org',
    );
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/organizations/org_1/apikeys/live`);
    expect(init.method).toBe('PUT');
  });

  it('una llave que no es texto es INVALID_RESPONSE', async () => {
    fetch.mockResolvedValue(reply(200, { nope: true }));
    await expect(client().getTestApiKey('org_1')).rejects.toMatchObject({
      type: 'INVALID_RESPONSE',
    });
  });

  it('updateLegal: PUT /organizations/{id}/legal con el formato de Facturapi (sin RFC)', async () => {
    fetch.mockResolvedValue(reply(200, { id: 'org_1' }));
    await client().updateLegal('org_1', {
      name: 'Tacos Ana',
      legalName: 'Ana Pérez López',
      taxSystem: '612',
      zip: '44940',
    });
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/organizations/org_1/legal`);
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body as string)).toEqual({
      name: 'Tacos Ana',
      legal_name: 'Ana Pérez López',
      tax_system: '612',
      address: { zip: '44940' },
    });
  });

  it('uploadCertificate: PUT multipart con cer, key y password', async () => {
    fetch.mockResolvedValue(
      reply(200, {
        id: 'org_1',
        certificate: {
          has_certificate: true,
          expires_at: '2030-05-05T20:55:33.468Z',
        },
      }),
    );
    const result = await client().uploadCertificate('org_1', {
      cer: Buffer.from('CER-BYTES'),
      key: Buffer.from('KEY-BYTES'),
      password: 'contraseña-ficticia',
    });
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/organizations/org_1/certificate`);
    expect(init.method).toBe('PUT');
    // Sin Content-Type propio: fetch arma el boundary del multipart.
    expect(headersOf(init)['Content-Type']).toBeUndefined();
    const form = init.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect([...form.keys()].sort()).toEqual(['cer', 'key', 'password']);
    expect(form.get('password')).toBe('contraseña-ficticia');
    const cer = form.get('cer') as File;
    const key = form.get('key') as File;
    expect(cer.name).toBe('csd.cer');
    expect(key.name).toBe('csd.key');
    expect(Buffer.from(await cer.arrayBuffer()).toString()).toBe('CER-BYTES');
    expect(Buffer.from(await key.arrayBuffer()).toString()).toBe('KEY-BYTES');
    expect(result.certificate).toEqual({
      uploaded: true,
      expiresAt: '2030-05-05T20:55:33.468Z',
    });
  });

  it('getOrganization: mapea el objeto Organization de Facturapi', async () => {
    fetch.mockResolvedValue(
      reply(200, {
        id: 'org_1',
        is_production_ready: false,
        pending_steps: [
          { type: 'certificate', description: 'Sube tu CSD' },
          { type: 'manifiesto', description: 'Firma' },
        ],
        legal: {
          name: 'Tacos Ana',
          legal_name: 'Ana Pérez López',
          tax_id: 'PELA800101AB1',
          tax_system: '612',
          address: { zip: '44940' },
        },
        certificate: { has_certificate: false },
      }),
    );
    await expect(client().getOrganization('org_1')).resolves.toEqual({
      id: 'org_1',
      isProductionReady: false,
      pendingSteps: [{ type: 'certificate' }, { type: 'manifiesto' }],
      legal: {
        legalName: 'Ana Pérez López',
        taxId: 'PELA800101AB1',
        taxSystem: '612',
        zip: '44940',
      },
      certificate: { uploaded: false, expiresAt: null },
    });
    expect(lastCall()[0]).toBe(`${BASE}/organizations/org_1`);
  });

  it('getOrganization: tolera campos ausentes', async () => {
    fetch.mockResolvedValue(reply(200, { id: 'org_1' }));
    await expect(client().getOrganization('org_1')).resolves.toEqual({
      id: 'org_1',
      isProductionReady: false,
      pendingSteps: [],
      legal: { legalName: null, taxId: null, taxSystem: null, zip: null },
      certificate: { uploaded: false, expiresAt: null },
    });
  });

  it('un error HTTP lanza FacturapiError con status y el mensaje de Facturapi', async () => {
    fetch.mockResolvedValue(reply(400, { message: 'Contraseña incorrecta' }));
    await expect(
      client().uploadCertificate('org_1', {
        cer: Buffer.from('a'),
        key: Buffer.from('b'),
        password: 'x',
      }),
    ).rejects.toMatchObject({
      name: 'FacturapiError',
      type: 'HTTP_ERROR',
      status: 400,
      message: 'Contraseña incorrecta',
    });
  });

  it('una respuesta que no es JSON es INVALID_RESPONSE', async () => {
    fetch.mockResolvedValue(new Response('<html>', { status: 200 }));
    await expect(client().getOrganization('org_1')).rejects.toMatchObject({
      type: 'INVALID_RESPONSE',
    });
  });
});
