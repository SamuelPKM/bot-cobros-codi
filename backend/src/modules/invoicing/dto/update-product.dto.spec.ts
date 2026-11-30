import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProductDto } from './update-product.dto';

const errorsOf = async (body: object): Promise<string[]> =>
  (await validate(plainToInstance(UpdateProductDto, body))).flatMap((e) =>
    Object.values(e.constraints ?? {}),
  );

describe('UpdateProductDto', () => {
  it('acepta cambios válidos y un cuerpo vacío', async () => {
    expect(await errorsOf({})).toEqual([]);
    expect(
      await errorsOf({
        productKey: '90101501',
        productDescription: 'Consumo de alimentos',
        taxRate: 0,
      }),
    ).toEqual([]);
    expect(await errorsOf({ taxRate: 0.16 })).toEqual([]);
  });

  it('la clave de producto lleva exactamente 8 dígitos', async () => {
    for (const productKey of ['1234567', '123456789', 'abcdefgh', '9010150a'])
      expect(await errorsOf({ productKey })).toEqual([
        'La clave de producto del SAT debe tener 8 dígitos',
      ]);
  });

  it('la descripción lleva de 1 a 100 caracteres con algo visible', async () => {
    const message = 'La descripción debe tener de 1 a 100 caracteres';
    expect(await errorsOf({ productDescription: '' })).toContain(message);
    expect(await errorsOf({ productDescription: '   ' })).toContain(message);
    expect(await errorsOf({ productDescription: 'a'.repeat(101) })).toContain(
      message,
    );
    expect(await errorsOf({ productDescription: 'a'.repeat(100) })).toEqual([]);
  });

  it('el IVA solo puede ser 0 o 0.16', async () => {
    for (const taxRate of [0.08, 0.15, 16, -1, '0.16'])
      expect(await errorsOf({ taxRate })).toContain('El IVA debe ser 0% o 16%');
  });
});
