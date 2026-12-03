import { IsOptional, IsString, Matches } from 'class-validator';

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DATE_MESSAGE = 'La fecha debe tener la forma AAAA-MM-DD';

/** Rango del listado de globales (por defecto, los últimos 30 días). */
export class ListGlobalsQueryDto {
  @IsOptional()
  @Matches(DATE, { message: DATE_MESSAGE })
  from?: string;

  @IsOptional()
  @Matches(DATE, { message: DATE_MESSAGE })
  to?: string;
}

/** Día cuya global se genera (o reintenta) ahora. */
export class GenerateGlobalDto {
  @IsString({ message: DATE_MESSAGE })
  @Matches(DATE, { message: DATE_MESSAGE })
  date!: string;
}
