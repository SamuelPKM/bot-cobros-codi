import { IsIn, IsString, MaxLength } from 'class-validator';
import {
  DELIVERY_CHANNELS,
  type DeliveryChannel,
} from '../interfaces/invoice-delivery.interfaces';

export class SendInvoiceCodeDto {
  @IsIn(DELIVERY_CHANNELS, { message: 'El canal debe ser whatsapp o email' })
  channel!: DeliveryChannel;

  /** Celular (10 dígitos, acepta +52, espacios y guiones) o correo, según el canal. */
  @IsString({ message: 'Escribe a dónde mandar el código' })
  @MaxLength(254, { message: 'Ese destino es demasiado largo' })
  to!: string;
}
