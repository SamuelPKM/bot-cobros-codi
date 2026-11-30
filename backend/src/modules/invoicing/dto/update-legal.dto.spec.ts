import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateLegalDto } from './update-legal.dto';

const valid = {
  legalName: 'Ana Pérez López',
  taxId: 'PELA800101AB1',
  taxSystem: '612',
  zip: '44940',
};

const run = async (body: object) => {
  const dto = plainToInstance(UpdateLegalDto, body);
  const errors = (await validate(dto)).flatMap((e) =>
    Object.values(e.constraints ?? {}),
  );
  return { dto, errors };
};

describe('UpdateLegalDto', () => {
  it('acepta datos válidos', async () => {
    expect((await run(valid)).errors).toEqual([]);
  });

  it('pasa el RFC a mayúsculas y recorta espacios', async () => {
    const { dto, errors } = await run({
      ...valid,
      taxId: ' pela800101ab1 ',
      legalName: '  Ana  ',
    });
    expect(errors).toEqual([]);
    expect(dto.taxId).toBe('PELA800101AB1');
    expect(dto.legalName).toBe('Ana');
  });

  it('RFC inválido', async () => {
    for (const taxId of ['', 'ABC', 'PELA801301AB1', 123])
      expect((await run({ ...valid, taxId })).errors).toContain(
        'Escribe un RFC válido (12 o 13 caracteres)',
      );
  });

  it('régimen fiscal fuera del catálogo', async () => {
    for (const taxSystem of ['', '61', '999', 612])
      expect((await run({ ...valid, taxSystem })).errors).toContain(
        'Elige un régimen fiscal de la lista',
      );
  });

  it('código postal de 5 dígitos', async () => {
    for (const zip of ['', '4494', '449400', 'abcde', 44940])
      expect((await run({ ...valid, zip })).errors).toContain(
        'El código postal debe tener 5 dígitos',
      );
  });

  it('nombre fiscal de 1 a 100 caracteres (límite de Facturapi)', async () => {
    const message = 'El nombre fiscal debe tener de 1 a 100 caracteres';
    for (const legalName of ['', '   ', 'a'.repeat(101), 7])
      expect((await run({ ...valid, legalName })).errors).toContain(message);
    expect(
      (await run({ ...valid, legalName: 'a'.repeat(100) })).errors,
    ).toEqual([]);
  });
});
