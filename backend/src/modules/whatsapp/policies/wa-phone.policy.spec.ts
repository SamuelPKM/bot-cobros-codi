import { phoneFromWaId, recipientFromWaId } from './wa-phone.policy';

describe('phoneFromWaId', () => {
  it('quita el 521 con que Meta entrega los celulares mexicanos', () => {
    expect(phoneFromWaId('5215511112222')).toBe('5511112222');
  });

  it('quita el 52 del formato nuevo', () => {
    expect(phoneFromWaId('525511112222')).toBe('5511112222');
  });

  it('un número de otro país no es un celular de México', () => {
    expect(phoneFromWaId('14155550100')).toBeNull();
    expect(phoneFromWaId('5511112222')).toBeNull();
    expect(phoneFromWaId('52abc')).toBeNull();
  });
});

describe('recipientFromWaId', () => {
  it('un celular mexicano 521 + 10 dígitos se manda como 52 + 10 dígitos', () => {
    expect(recipientFromWaId('5214561174954')).toBe('524561174954');
  });

  it('deja igual 52 + 10 dígitos y los números de otros países', () => {
    expect(recipientFromWaId('524561174954')).toBe('524561174954');
    expect(recipientFromWaId('15556313559')).toBe('15556313559');
    expect(recipientFromWaId('52155')).toBe('52155');
  });
});
