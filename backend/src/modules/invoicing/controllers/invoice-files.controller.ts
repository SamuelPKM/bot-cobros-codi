import {
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  StreamableFile,
} from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { User } from '../../users/entities/user.entity';
import { InvoiceFilesService } from '../services/invoice-files.service';

/** Descarga de cualquier factura del negocio (cliente, global o nota de crédito). Solo admin. */
@Roles('admin')
@Controller('businesses/me/invoicing/invoices')
export class InvoiceFilesController {
  constructor(private readonly files: InvoiceFilesService) {}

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
    const file = await this.files.download(admin.businessId, id, format);
    return new StreamableFile(file.content, {
      type: file.contentType,
      disposition: `attachment; filename="${file.filename}"`,
    });
  }
}
