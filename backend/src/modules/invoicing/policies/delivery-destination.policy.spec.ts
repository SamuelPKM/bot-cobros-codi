import {
  hashDestination,
  maskEmail,
  maskPhone,
  normalizeEmail,
  normalizeMxPhone,
} from './delivery-destination.policy';

describe('normalizeMxPhone', () => {
  it.each([
    ['5512345678', '5512345678'],
    ['55 1234 5678', '5512345678'],
    ['55-1234-5678', '5512345678'],
    ['(55) 1234-5678', '5512345678'],
    ['+52 55 1234 5678', '5512345678'],
    ['+525512345678', '5512345678'],
    ['525512345678', '5512345678'],
    ['5215512345678', '5512345678'],
    [' 55.1234.5678 ', '5512345678'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizeMxPhone(input)).toBe(expected);
  });

  it.each(['', '123', '55123456789', 'abcdefghij', '+1 555 123 4567'])(
    'rechaza %p',
    (input) => {
      expect(normalizeMxPhone(input)).toBeNull();
    },
  );
});

describe('maskPhone', () => {
  it('deja la lada y los últimos 4', () => {
    expect(maskPhone('5512345678')).toBe('55 •••• 5678');
  });
});

describe('normalizeEmail', () => {
  it('quita espacios y pasa a minúsculas', () => {
    expect(normalizeEmail('  Claudia@Gmail.COM ')).toBe('claudia@gmail.com');
  });

  it.each(['', 'sin-arroba', 'a@b', 'a b@c.com', 'a@@c.com', '@c.com'])(
    'rechaza %p',
    (input) => {
      expect(normalizeEmail(input)).toBeNull();
    },
  );

  it('rechaza correos demasiado largos', () => {
    expect(normalizeEmail(`${'a'.repeat(250)}@x.com`)).toBeNull();
  });
});

describe('maskEmail', () => {
  it('deja dos letras del usuario y el dominio', () => {
    expect(maskEmail('claudia@gmail.com')).toBe('cl•••@gmail.com');
  });

  it('con usuario de una letra deja solo esa', () => {
    expect(maskEmail('c@gmail.com')).toBe('c•••@gmail.com');
  });
});

describe('hashDestination', () => {
  it('es sha256 hexadecimal y no contiene el destino', () => {
    const hash = hashDestination('5512345678');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain('5512345678');
    expect(hashDestination('5512345678')).toBe(hash);
    expect(hashDestination('5512345679')).not.toBe(hash);
  });
});
