import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { User } from '../../users/entities/user.entity';
import { SendInvoiceCodeDto } from '../dto/send-invoice-code.dto';
import type { PublicDelivery } from '../interfaces/invoice-delivery.interfaces';
import { InvoiceCodeDeliveryService } from '../services/invoice-code-delivery.service';

/** Mandar al cliente el código de facturación de un cobro pagado. */
@Controller('charges')
export class InvoiceCodeDeliveryController {
  constructor(private readonly deliveries: InvoiceCodeDeliveryService) {}

  /** Vendedor: solo sus cobros. Admin: los del negocio. */
  @Post(':id/invoice-code/send')
  @HttpCode(200)
  send(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SendInvoiceCodeDto,
  ): Promise<{ delivery: PublicDelivery }> {
    return this.deliveries.send(user, id, dto);
  }
}
