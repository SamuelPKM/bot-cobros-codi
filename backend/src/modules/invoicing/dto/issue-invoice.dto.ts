import { IsOptional, IsString } from 'class-validator';

const TEXT = 'Este dato debe ser texto.';

/**
 * Datos fiscales del cliente. Aquí solo se exige que sean texto: faltantes y
 * valores inválidos los revisa la política `validateCustomerFiscal` (422 con un
 * mensaje para la persona y el campo a corregir).
 */
export class IssueInvoiceDto {
  @IsOptional()
  @IsString({ message: TEXT })
  legalName?: string;

  @IsOptional()
  @IsString({ message: TEXT })
  taxId?: string;

  @IsOptional()
  @IsString({ message: TEXT })
  taxSystem?: string;

  @IsOptional()
  @IsString({ message: TEXT })
  zip?: string;

  @IsOptional()
  @IsString({ message: TEXT })
  email?: string;

  @IsOptional()
  @IsString({ message: TEXT })
  use?: string;
}
