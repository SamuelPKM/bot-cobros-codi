import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../auth/decorators/public.decorator';
import {
  PUBLIC_GET_LIMIT,
  PUBLIC_POST_LIMIT,
  PUBLIC_WINDOW_MS,
} from '../constants/invoicing.constants';
import { IssueInvoiceDto } from '../dto/issue-invoice.dto';
import { PublicInvoicingThrottlerGuard } from '../guards/public-invoicing-throttler.guard';
import type {
  InvoicingCatalogs,
  PublicInvoice,
  PublicPurchase,
} from '../interfaces/invoicing.interfaces';
import { PublicInvoicingService } from '../services/public-invoicing.service';

const GET_LIMIT = {
  default: { limit: PUBLIC_GET_LIMIT, ttl: PUBLIC_WINDOW_MS },
};
const POST_LIMIT = {
  default: { limit: PUBLIC_POST_LIMIT, ttl: PUBLIC_WINDOW_MS },
};

/**
 * API pública de facturación para el portal externo del cliente: sin sesión,
 * con límite por IP. Solo JSON y archivos; las pantallas viven en el portal.
 */
@Public()
@UseGuards(PublicInvoicingThrottlerGuard)
@Controller('public/invoicing')
export class PublicInvoicingController {
  constructor(private readonly invoicing: PublicInvoicingService) {}

  @Get('catalogs')
  @Throttle(GET_LIMIT)
  @Header('Cache-Control', 'public, max-age=3600')
  catalogs(): InvoicingCatalogs {
    return this.invoicing.catalogs();
  }

  @Get(':code')
  @Throttle(GET_LIMIT)
  @Header('Cache-Control', 'no-store')
  purchase(@Param('code') code: string): Promise<{ purchase: PublicPurchase }> {
    return this.invoicing.purchase(code);
  }

  @Post(':code')
  @Throttle(POST_LIMIT)
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  issue(
    @Param('code') code: string,
    @Body() dto: IssueInvoiceDto,
  ): Promise<{ invoice: PublicInvoice }> {
    return this.invoicing.issue(code, dto);
  }

  @Get(':code/pdf')
  @Throttle(GET_LIMIT)
  @Header('Cache-Control', 'no-store')
  async pdf(@Param('code') code: string): Promise<StreamableFile> {
    return this.file(code, 'pdf');
  }

  @Get(':code/xml')
  @Throttle(GET_LIMIT)
  @Header('Cache-Control', 'no-store')
  async xml(@Param('code') code: string): Promise<StreamableFile> {
    return this.file(code, 'xml');
  }

  private async file(
    code: string,
    format: 'pdf' | 'xml',
  ): Promise<StreamableFile> {
    const file = await this.invoicing.download(code, format);
    return new StreamableFile(file.content, {
      type: file.contentType,
      disposition: `attachment; filename="${file.filename}"`,
    });
  }
}
