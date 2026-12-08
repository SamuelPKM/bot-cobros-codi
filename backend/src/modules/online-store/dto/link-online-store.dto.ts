import { IsString, MaxLength } from 'class-validator';

/** El código de solo lectura que genera la tienda (lk_...). */
export class LinkOnlineStoreDto {
  @IsString()
  @MaxLength(200)
  code!: string;
}
