import { IsString, Length } from 'class-validator';

export const CERTIFICATE_PASSWORD_MESSAGE =
  'Escribe la contraseña de tu certificado';

/** Campo de texto del multipart del CSD (los archivos `cer` y `key` van aparte). */
export class UploadCertificateDto {
  /** No se recorta: puede llevar espacios. Nunca se guarda ni se registra. */
  @IsString({ message: CERTIFICATE_PASSWORD_MESSAGE })
  @Length(1, 200, { message: CERTIFICATE_PASSWORD_MESSAGE })
  password!: string;
}
