import { validateEnv } from './env.validation';

const ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');

const base = {
  DATABASE_URL: 'postgres://cobrale:cobrale@localhost:5433/cobrale',
  AUTH_SECRET: 'x'.repeat(32),
  ENCRYPTION_KEY,
};

describe('validateEnv', () => {
  it('acepta la configuración mínima y aplica valores por defecto', () => {
    expect(validateEnv(base)).toEqual({
      DATABASE_URL: base.DATABASE_URL,
      DATABASE_SSL: false,
      AUTH_SECRET: base.AUTH_SECRET,
      ENCRYPTION_KEY,
      PUBLIC_BASE_URL: undefined,
      FRONTEND_URL: undefined,
      PEY_BASE_URL: 'https://api.pey.mx',
      PORT: 3000,
      JWT_TTL: '12h',
      EXPO_ACCESS_TOKEN: undefined,
      SWEEPER_ENABLED: true,
      TRUST_PROXY: false,
      CORS_ORIGINS: [],
      PUBLIC_INVOICING_ORIGINS: [],
      FRONT_PROXY_SECRET: undefined,
      WHATSAPP: null,
      DEMO: null,
      LOGO_BUCKET: undefined,
      AWS_REGION: 'us-east-2',
      FACTURAPI_USER_KEY: undefined,
      FACTURAPI_MODE: 'test',
      INVOICE_PORTAL_URL: undefined,
      WHATSAPP_INVOICE_TEMPLATE: undefined,
      SES_FROM: undefined,
    });
  });

  describe('Envío del código de facturación', () => {
    it('son opcionales y se limpian los espacios', () => {
      const env = validateEnv({
        ...base,
        INVOICE_PORTAL_URL: ' https://facturas.ejemplo.mx/?codigo={code} ',
        WHATSAPP_INVOICE_TEMPLATE: ' codigo_factura ',
        SES_FROM: ' Cóbrale <facturas@ejemplo.mx> ',
      });
      expect(env.INVOICE_PORTAL_URL).toBe(
        'https://facturas.ejemplo.mx/?codigo={code}',
      );
      expect(env.WHATSAPP_INVOICE_TEMPLATE).toBe('codigo_factura');
      expect(env.SES_FROM).toBe('Cóbrale <facturas@ejemplo.mx>');
    });

    it('la liga del portal debe ser https y llevar {code}', () => {
      expect(() =>
        validateEnv({ ...base, INVOICE_PORTAL_URL: 'https://facturas.mx' }),
      ).toThrow(/INVOICE_PORTAL_URL/);
      expect(() =>
        validateEnv({ ...base, INVOICE_PORTAL_URL: 'ftp://x.mx/?c={code}' }),
      ).toThrow(/INVOICE_PORTAL_URL/);
    });
  });

  describe('Facturapi', () => {
    it('la User Key es opcional y el modo es test o live', () => {
      expect(
        validateEnv({ ...base, FACTURAPI_USER_KEY: ' sk_user_ficticia ' })
          .FACTURAPI_USER_KEY,
      ).toBe('sk_user_ficticia');
      expect(
        validateEnv({ ...base, FACTURAPI_MODE: 'live' }).FACTURAPI_MODE,
      ).toBe('live');
      expect(() => validateEnv({ ...base, FACTURAPI_MODE: 'prod' })).toThrow(
        /FACTURAPI_MODE/,
      );
    });
  });

  it('acepta un bucket de logos válido y rechaza un nombre que no lo es', () => {
    expect(
      validateEnv({ ...base, LOGO_BUCKET: 'cobrale-logos-123' }).LOGO_BUCKET,
    ).toBe('cobrale-logos-123');
    expect(() => validateEnv({ ...base, LOGO_BUCKET: 'Mi Bucket' })).toThrow(
      'LOGO_BUCKET',
    );
  });

  it('WhatsApp es opcional, pero se configura completo o nada', () => {
    const whatsapp = {
      WHATSAPP_TOKEN: 'token',
      WHATSAPP_PHONE_NUMBER_ID: '1234567890',
      WHATSAPP_APP_SECRET: 'secreto-de-la-app',
      WHATSAPP_VERIFY_TOKEN: 'verificacion',
    };
    expect(validateEnv({ ...base, ...whatsapp }).WHATSAPP).toEqual({
      token: 'token',
      phoneNumberId: '1234567890',
      appSecret: 'secreto-de-la-app',
      verifyToken: 'verificacion',
      apiVersion: 'v23.0',
    });
    expect(() => validateEnv({ ...base, WHATSAPP_TOKEN: 'token' })).toThrow(
      /WHATSAPP_PHONE_NUMBER_ID[\s\S]*WHATSAPP_APP_SECRET[\s\S]*WHATSAPP_VERIFY_TOKEN/,
    );
  });

  it('PUBLIC_INVOICING_ORIGINS: orígenes del portal de facturación (opcional) con el mismo formato que CORS_ORIGINS', () => {
    expect(
      validateEnv({
        ...base,
        PUBLIC_INVOICING_ORIGINS:
          'https://facturas.example.com, http://localhost:3005',
      }).PUBLIC_INVOICING_ORIGINS,
    ).toEqual(['https://facturas.example.com', 'http://localhost:3005']);
    for (const value of [
      '*',
      'https://facturas.example.com/portal',
      'facturas.example.com',
    ])
      expect(() =>
        validateEnv({ ...base, PUBLIC_INVOICING_ORIGINS: value }),
      ).toThrow('PUBLIC_INVOICING_ORIGINS');
  });

  it('FRONTEND_URL: el origen de la web (Next.js) para armar ligas a sus pantallas', () => {
    expect(
      validateEnv({ ...base, FRONTEND_URL: 'https://cobrale.app/' })
        .FRONTEND_URL,
    ).toBe('https://cobrale.app');
    expect(
      validateEnv({ ...base, FRONTEND_URL: 'http://localhost:3001' })
        .FRONTEND_URL,
    ).toBe('http://localhost:3001');
    for (const value of [
      'http://cobrale.app',
      'https://cobrale.app/panel',
      'cobrale.app',
    ]) {
      expect(() => validateEnv({ ...base, FRONTEND_URL: value })).toThrow(
        'FRONTEND_URL',
      );
    }
  });

  it('ya no pide credenciales de pey: cada negocio registra su propia API key', () => {
    const env = validateEnv(base) as unknown as Record<string, unknown>;
    expect(env).not.toHaveProperty('PEY_API_KEY');
    expect(env).not.toHaveProperty('PEY_WEBHOOK_SECRET');
  });

  it('exige una ENCRYPTION_KEY de 32 bytes en base64 para cifrar las API keys', () => {
    expect(() => validateEnv({ ...base, ENCRYPTION_KEY: 'corta' })).toThrow(
      'ENCRYPTION_KEY',
    );
  });

  it('acepta PUBLIC_BASE_URL https sin "/" final, para armar la URL del webhook', () => {
    expect(
      validateEnv({
        ...base,
        PUBLIC_BASE_URL: 'https://api.cobrale.example.com/',
      }).PUBLIC_BASE_URL,
    ).toBe('https://api.cobrale.example.com');
    expect(() =>
      validateEnv({ ...base, PUBLIC_BASE_URL: 'http://inseguro.com' }),
    ).toThrow('PUBLIC_BASE_URL');
  });

  it('lee TRUST_PROXY y la lista de orígenes permitidos para CORS', () => {
    const env = validateEnv({
      ...base,
      TRUST_PROXY: 'true',
      CORS_ORIGINS: 'https://cobrale-demo.netlify.app, http://localhost:8081',
    });
    expect(env.TRUST_PROXY).toBe(true);
    expect(env.CORS_ORIGINS).toEqual([
      'https://cobrale-demo.netlify.app',
      'http://localhost:8081',
    ]);
  });

  it('rechaza orígenes CORS que no son URLs http(s) sin ruta, y el comodín', () => {
    for (const value of [
      '*',
      'cobrale.app',
      'https://cobrale.app/login',
      'ftp://x.com',
    ]) {
      expect(() => validateEnv({ ...base, CORS_ORIGINS: value })).toThrow(
        'CORS_ORIGINS',
      );
    }
  });

  it('permite apagar el barrido (pruebas) y configurar el token de Expo', () => {
    const env = validateEnv({
      ...base,
      SWEEPER_ENABLED: 'false',
      EXPO_ACCESS_TOKEN: 'expo-token',
    });
    expect(env.SWEEPER_ENABLED).toBe(false);
    expect(env.EXPO_ACCESS_TOKEN).toBe('expo-token');
  });

  it('exige un JWT_TTL con formato como 15m, 12h o 1d', () => {
    expect(validateEnv({ ...base, JWT_TTL: '8h' }).JWT_TTL).toBe('8h');
    expect(() => validateEnv({ ...base, JWT_TTL: 'siempre' })).toThrow(
      'JWT_TTL',
    );
  });

  it('activa SSL para Neon y lee el puerto como número', () => {
    const env = validateEnv({ ...base, DATABASE_SSL: 'true', PORT: '8080' });
    expect(env.DATABASE_SSL).toBe(true);
    expect(env.PORT).toBe(8080);
  });

  it.each(['DATABASE_URL', 'AUTH_SECRET', 'ENCRYPTION_KEY'])(
    'falla si falta %s',
    (name) => {
      const env: Record<string, string> = { ...base };
      delete env[name];
      expect(() => validateEnv(env)).toThrow(name);
    },
  );

  it('exige un AUTH_SECRET de al menos 32 caracteres', () => {
    expect(() => validateEnv({ ...base, AUTH_SECRET: 'corto' })).toThrow(
      'AUTH_SECRET',
    );
  });

  it('exige que DATABASE_URL sea de postgres', () => {
    expect(() => validateEnv({ ...base, DATABASE_URL: 'mysql://x' })).toThrow(
      'DATABASE_URL',
    );
  });

  it('reporta todos los errores juntos', () => {
    expect(() => validateEnv({})).toThrow(
      /DATABASE_URL[\s\S]*AUTH_SECRET[\s\S]*ENCRYPTION_KEY/,
    );
  });

  describe('DEMO', () => {
    it('con DEMO_BUSINESS_ID se activa con tope de $1.00 y 10 cobros por hora', () => {
      expect(validateEnv({ ...base, DEMO_BUSINESS_ID: '7' }).DEMO).toEqual({
        businessId: 7,
        maxAmountCents: 100,
        chargesPerHour: 10,
      });
    });

    it('acepta otro tope en pesos y otro límite por hora', () => {
      expect(
        validateEnv({
          ...base,
          DEMO_BUSINESS_ID: '7',
          DEMO_MAX_AMOUNT: '5.50',
          DEMO_CHARGES_PER_HOUR: '3',
        }).DEMO,
      ).toEqual({ businessId: 7, maxAmountCents: 550, chargesPerHour: 3 });
    });

    it('rechaza valores que no son números válidos', () => {
      expect(() => validateEnv({ ...base, DEMO_BUSINESS_ID: 'abc' })).toThrow(
        /DEMO_BUSINESS_ID/,
      );
      expect(() =>
        validateEnv({ ...base, DEMO_BUSINESS_ID: '7', DEMO_MAX_AMOUNT: '0' }),
      ).toThrow(/DEMO_MAX_AMOUNT/);
      expect(() =>
        validateEnv({
          ...base,
          DEMO_BUSINESS_ID: '7',
          DEMO_CHARGES_PER_HOUR: '-1',
        }),
      ).toThrow(/DEMO_CHARGES_PER_HOUR/);
    });
  });

  describe('FRONT_PROXY_SECRET', () => {
    it('acepta un secreto largo para confiar en la IP que manda la web', () => {
      const secret = 's'.repeat(32);
      expect(
        validateEnv({ ...base, FRONT_PROXY_SECRET: secret }).FRONT_PROXY_SECRET,
      ).toBe(secret);
    });

    it('rechaza un secreto corto', () => {
      expect(() =>
        validateEnv({ ...base, FRONT_PROXY_SECRET: 'corto' }),
      ).toThrow(/FRONT_PROXY_SECRET/);
    });
  });
});
