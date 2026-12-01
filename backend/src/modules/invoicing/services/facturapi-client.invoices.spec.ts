import type { CreateInvoiceInput } from '../interfaces/facturapi-api.interface';
import { FacturapiClient } from './facturapi-client.service';

const BASE = 'https://facturapi.test/v2';
const ORG_KEY = 'sk_test_org_ficticia';

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

type Call = [string, RequestInit];

const input: CreateInvoiceInput = {
  customer: {
    legalName: 'Ana Pérez López',
    taxId: 'PELA800101AB1',
    taxSystem: '612',
    zip: '44940',
    email: 'ana@example.com',
  },
  use: 'G03',
  paymentForm: '03',
  paymentMethod: 'PUE',
  item: {
    description: 'Consumo',
    productKey: '90101501',
    price: 150,
    taxRate: 0.16,
  },
  idempotencyKey: 'cobrale-invoice-7',
  externalId: 'cobrale-invoice-7',
};

describe('FacturapiClient (facturas)', () => {
  let fetch: jest.Mock;
  const client = () =>
    new FacturapiClient({
      userKey: ORG_KEY,
      baseUrl: BASE,
      fetch,
      timeoutMs: 50,
    });
  const lastCall = (): Call => fetch.mock.calls.at(-1) as Call;
  const headersOf = (init: RequestInit) =>
    init.headers as Record<string, string>;

  beforeEach(() => {
    fetch = jest.fn();
  });

  it('createInvoice: POST /invoices con cliente, uso, forma y método de pago, un concepto con IVA incluido y la clave de idempotencia', async () => {
    fetch.mockResolvedValue(
      json(200, {
        id: 'inv_1',
        uuid: '39c85a3f-275b-4341-b259-e8971d9f8a94',
        total: 150,
        date: '2026-11-29T18:00:00.000Z',
      }),
    );
    await expect(client().createInvoice(input)).resolves.toEqual({
      id: 'inv_1',
      uuid: '39c85a3f-275b-4341-b259-e8971d9f8a94',
      total: 150,
      date: '2026-11-29T18:00:00.000Z',
    });
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/invoices`);
    expect(init.method).toBe('POST');
    expect(headersOf(init).Authorization).toBe(`Bearer ${ORG_KEY}`);
    expect(headersOf(init)['Accept-Language']).toBe('es');
    expect(JSON.parse(init.body as string)).toEqual({
      customer: {
        legal_name: 'Ana Pérez López',
        tax_id: 'PELA800101AB1',
        tax_system: '612',
        email: 'ana@example.com',
        address: { zip: '44940' },
      },
      use: 'G03',
      payment_form: '03',
      payment_method: 'PUE',
      items: [
        {
          quantity: 1,
          product: {
            description: 'Consumo',
            product_key: '90101501',
            price: 150,
            tax_included: true,
            taxes: [{ type: 'IVA', rate: 0.16 }],
          },
        },
      ],
      idempotency_key: 'cobrale-invoice-7',
      external_id: 'cobrale-invoice-7',
    });
  });

  it('createInvoice con IVA 0%: manda la tasa 0 explícita', async () => {
    fetch.mockResolvedValue(json(200, { id: 'inv_1', uuid: 'u', total: 10 }));
    await client().createInvoice({
      ...input,
      item: { ...input.item, taxRate: 0 },
    });
    const body = JSON.parse(lastCall()[1].body as string) as {
      items: { product: { taxes: unknown } }[];
    };
    expect(body.items[0].product.taxes).toEqual([{ type: 'IVA', rate: 0 }]);
  });

  it('createInvoice: sin uuid (CFDI aún sin timbrar) es INVALID_RESPONSE y no reintenta', async () => {
    fetch.mockResolvedValue(json(202, { id: 'inv_1', total: 150 }));
    await expect(client().createInvoice(input)).rejects.toMatchObject({
      type: 'INVALID_RESPONSE',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('createInvoice: 409 idempotency_key_in_use conserva status y code, sin reintentar', async () => {
    fetch.mockResolvedValue(
      json(409, {
        message:
          'La clave de idempotencia (idempotency_key) ya está siendo usada.',
        code: 'idempotency_key_in_use',
      }),
    );
    await expect(client().createInvoice(input)).rejects.toMatchObject({
      type: 'HTTP_ERROR',
      status: 409,
      code: 'idempotency_key_in_use',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('createInvoice: un timeout es de resultado desconocido y no reintenta', async () => {
    fetch.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(init.signal?.reason as Error),
          );
        }),
    );
    await expect(client().createInvoice(input)).rejects.toMatchObject({
      type: 'TIMEOUT',
      isOutcomeUnknown: true,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('findInvoiceByExternalId: GET /invoices?external_id= y devuelve la factura timbrada', async () => {
    fetch.mockResolvedValue(
      json(200, {
        data: [
          {
            id: 'inv_9',
            uuid: 'uuid-9',
            total: 150,
            date: '2026-11-29T18:00:00.000Z',
            external_id: 'cobrale-invoice-7',
          },
        ],
      }),
    );
    await expect(
      client().findInvoiceByExternalId('cobrale-invoice-7'),
    ).resolves.toEqual({
      id: 'inv_9',
      uuid: 'uuid-9',
      total: 150,
      date: '2026-11-29T18:00:00.000Z',
    });
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/invoices?external_id=cobrale-invoice-7&limit=5`);
    expect(init.method).toBe('GET');
  });

  it('findInvoiceByExternalId: sin resultados, o sin uuid todavía, devuelve null', async () => {
    fetch.mockResolvedValueOnce(json(200, { data: [] }));
    await expect(client().findInvoiceByExternalId('x')).resolves.toBeNull();
    fetch.mockResolvedValueOnce(
      json(200, { data: [{ id: 'i', external_id: 'x', total: 1 }] }),
    );
    await expect(client().findInvoiceByExternalId('x')).resolves.toBeNull();
  });

  it('sendInvoiceEmail: POST /invoices/{id}/email con el correo', async () => {
    fetch.mockResolvedValue(json(200, { ok: true }));
    await client().sendInvoiceEmail('inv_1', 'ana@example.com');
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/invoices/inv_1/email`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({
      email: 'ana@example.com',
    });
  });

  it('downloadInvoice: GET /invoices/{id}/pdf|xml devuelve los bytes y el tipo', async () => {
    fetch.mockImplementation(() =>
      Promise.resolve(
        new Response(Buffer.from('%PDF-1.4 ficticio'), {
          status: 200,
          headers: { 'content-type': 'application/pdf' },
        }),
      ),
    );
    const file = await client().downloadInvoice('inv_1', 'pdf');
    expect(lastCall()[0]).toBe(`${BASE}/invoices/inv_1/pdf`);
    expect(lastCall()[1].method).toBe('GET');
    expect(file.contentType).toBe('application/pdf');
    expect(file.content.toString()).toBe('%PDF-1.4 ficticio');
    await client().downloadInvoice('inv_1', 'xml');
    expect(lastCall()[0]).toBe(`${BASE}/invoices/inv_1/xml`);
  });

  it('downloadInvoice: un error HTTP lanza FacturapiError', async () => {
    fetch.mockResolvedValue(json(404, { message: 'No existe' }));
    await expect(
      client().downloadInvoice('inv_x', 'pdf'),
    ).rejects.toMatchObject({ type: 'HTTP_ERROR', status: 404 });
  });

  it('createGlobalInvoice: POST /invoices a público en general con el objeto global diario y NoIdentificacion en product.sku', async () => {
    fetch.mockResolvedValue(
      json(200, { id: 'inv_g1', uuid: 'uuid-g1', total: 200.5 }),
    );
    await expect(
      client().createGlobalInvoice({
        customer: {
          legalName: 'PUBLICO EN GENERAL',
          taxId: 'XAXX010101000',
          taxSystem: '616',
          zip: '44100',
        },
        use: 'S01',
        paymentForm: '03',
        paymentMethod: 'PUE',
        global: { periodicity: 'day', months: '11', year: 2026 },
        items: [
          {
            description: 'Tacos',
            productKey: '90101501',
            price: 150,
            taxRate: 0.16,
            sku: 'ABCD2345',
          },
          {
            description: 'Consumo',
            productKey: '90101501',
            price: 50.5,
            taxRate: 0,
            sku: 'CB-11',
          },
        ],
        idempotencyKey: 'cobrale-global-7-2026-11-29-1',
        externalId: 'cobrale-global-7-2026-11-29-1',
      }),
    ).resolves.toEqual({ id: 'inv_g1', uuid: 'uuid-g1', total: 200.5 });
    const [url, init] = lastCall();
    expect(url).toBe(`${BASE}/invoices`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({
      customer: {
        legal_name: 'PUBLICO EN GENERAL',
        tax_id: 'XAXX010101000',
        tax_system: '616',
        address: { zip: '44100' },
      },
      use: 'S01',
      payment_form: '03',
      payment_method: 'PUE',
      global: { periodicity: 'day', months: '11', year: 2026 },
      items: [
        {
          quantity: 1,
          product: {
            description: 'Tacos',
            product_key: '90101501',
            price: 150,
            sku: 'ABCD2345',
            tax_included: true,
            taxes: [{ type: 'IVA', rate: 0.16 }],
          },
        },
        {
          quantity: 1,
          product: {
            description: 'Consumo',
            product_key: '90101501',
            price: 50.5,
            sku: 'CB-11',
            tax_included: true,
            taxes: [{ type: 'IVA', rate: 0 }],
          },
        },
      ],
      idempotency_key: 'cobrale-global-7-2026-11-29-1',
      external_id: 'cobrale-global-7-2026-11-29-1',
    });
  });
});
