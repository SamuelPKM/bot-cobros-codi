import { Transform } from 'class-transformer';
import { IsIn, IsString, Length, Matches } from 'class-validator';
import { TAX_ID_PATTERN, TAX_SYSTEMS } from '../policies/fiscal-data.policy';

export const LEGAL_NAME_MESSAGE =
  'El nombre fiscal debe tener de 1 a 100 caracteres';
export const TAX_ID_MESSAGE = 'Escribe un RFC válido (12 o 13 caracteres)';
export const TAX_SYSTEM_MESSAGE = 'Elige un régimen fiscal de la lista';
export const ZIP_MESSAGE = 'El código postal debe tener 5 dígitos';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;
const trimUpper = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Datos fiscales del negocio, tal como van en su constancia de situación fiscal. */
export class UpdateLegalDto {
  /** Nombre o razón social, sin el régimen societario (S.A. de C.V.). Facturapi lo limita a 100. */
  @Transform(trim)
  @IsString({ message: LEGAL_NAME_MESSAGE })
  @Length(1, 100, { message: LEGAL_NAME_MESSAGE })
  legalName!: string;

  @Transform(trimUpper)
  @IsString({ message: TAX_ID_MESSAGE })
  @Matches(TAX_ID_PATTERN, { message: TAX_ID_MESSAGE })
  taxId!: string;

  @Transform(trim)
  @IsString({ message: TAX_SYSTEM_MESSAGE })
  @IsIn(TAX_SYSTEMS, { message: TAX_SYSTEM_MESSAGE })
  taxSystem!: string;

  @Transform(trim)
  @IsString({ message: ZIP_MESSAGE })
  @Matches(/^\d{5}$/, { message: ZIP_MESSAGE })
  zip!: string;
}
