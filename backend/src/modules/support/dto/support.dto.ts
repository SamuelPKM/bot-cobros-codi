import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import {
  SUPPORT_TOPICS,
  type SupportTopic,
} from '../constants/support.constants';

/** Desde el panel, con sesión: ya sabemos quién es y de qué negocio. */
export class CreateSupportMessageDto {
  @IsIn(SUPPORT_TOPICS)
  topic!: SupportTopic;

  @IsString()
  @Length(10, 2000, {
    message: 'Cuéntanos un poco más (entre 10 y 2000 caracteres).',
  })
  message!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  page?: string;
}

/** Sin sesión (web pública o plugin de WooCommerce): pedimos nombre y correo. */
export class PublicSupportMessageDto extends CreateSupportMessageDto {
  @IsString()
  @Length(2, 80, { message: 'Escribe tu nombre.' })
  name!: string;

  @IsEmail({}, { message: 'Escribe un correo válido para poder contestarte.' })
  @MaxLength(200)
  email!: string;

  @IsIn(['web', 'plugin'])
  source!: 'web' | 'plugin';

  /** Trampa para bots: una persona nunca lo llena (va oculto en el formulario). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

export class ReplySupportMessageDto {
  @IsString()
  @Length(2, 4000)
  reply!: string;
}
