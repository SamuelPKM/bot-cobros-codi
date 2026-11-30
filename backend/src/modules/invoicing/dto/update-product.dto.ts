import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { TAX_RATES } from '../constants/invoicing.constants';

export const PRODUCT_KEY_MESSAGE =
  'La clave de producto del SAT debe tener 8 dígitos';
export const PRODUCT_DESCRIPTION_MESSAGE =
  'La descripción debe tener de 1 a 100 caracteres';
export const TAX_RATE_MESSAGE = 'El IVA debe ser 0% o 16%';

/** Todos opcionales: solo cambia lo que viene. */
export class UpdateProductDto {
  @IsOptional()
  @IsString({ message: PRODUCT_KEY_MESSAGE })
  @Matches(/^\d{8}$/, { message: PRODUCT_KEY_MESSAGE })
  productKey?: string;

  @IsOptional()
  @IsString({ message: PRODUCT_DESCRIPTION_MESSAGE })
  @Length(1, 100, { message: PRODUCT_DESCRIPTION_MESSAGE })
  @Matches(/\S/, { message: PRODUCT_DESCRIPTION_MESSAGE })
  productDescription?: string;

  @IsOptional()
  @IsNumber({}, { message: TAX_RATE_MESSAGE })
  @IsIn(TAX_RATES, { message: TAX_RATE_MESSAGE })
  taxRate?: number;
}
