import {
  Body,
  Controller,
  Get,
  Header,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { User } from '../../users/entities/user.entity';
import { GLOBAL_NO_SALES } from '../constants/invoicing.constants';
import {
  GenerateGlobalDto,
  ListGlobalsQueryDto,
} from '../dto/global-invoices.dto';
import type { PublicGlobalInvoice } from '../interfaces/invoicing.interfaces';
import { GlobalInvoicesService } from '../services/global-invoices.service';

/** Facturas globales diarias del negocio de quien pide. Solo admin. */
@Roles('admin')
@Controller('businesses/me/invoicing/globals')
export class GlobalInvoicesController {
  constructor(private readonly globals: GlobalInvoicesService) {}

  @Get()
  list(
    @CurrentUser() admin: User,
    @Query() query: ListGlobalsQueryDto,
  ): Promise<{ globals: PublicGlobalInvoice[] }> {
    return this.globals.list(admin.businessId, query.from, query.to);
  }

  /** Genera (o reintenta) la global de un día pasado. Sin ventas: 200 con un aviso. */
  @Post()
  async generate(
    @CurrentUser() admin: User,
    @Body() dto: GenerateGlobalDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ globals: PublicGlobalInvoice[]; message?: string }> {
    const result = await this.globals.generate(admin.businessId, dto.date);
    if (result.globals.length > 0) return result;
    res.status(HttpStatus.OK);
    return { globals: [], message: GLOBAL_NO_SALES };
  }

  @Get(':id/pdf')
  @Header('Cache-Control', 'no-store')
  pdf(
    @CurrentUser() admin: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<StreamableFile> {
    return this.file(admin, id, 'pdf');
  }

  @Get(':id/xml')
  @Header('Cache-Control', 'no-store')
  xml(
    @CurrentUser() admin: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<StreamableFile> {
    return this.file(admin, id, 'xml');
  }

  private async file(
    admin: User,
    id: number,
    format: 'pdf' | 'xml',
  ): Promise<StreamableFile> {
    const file = await this.globals.download(admin.businessId, id, format);
    return new StreamableFile(file.content, {
      type: file.contentType,
      disposition: `attachment; filename="${file.filename}"`,
    });
  }
}
