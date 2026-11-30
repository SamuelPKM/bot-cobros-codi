import {
  Body,
  Controller,
  Get,
  Patch,
  Put,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { User } from '../../users/entities/user.entity';
import { MAX_CERTIFICATE_FILE_BYTES } from '../constants/invoicing.constants';
import { UpdateLegalDto } from '../dto/update-legal.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { UploadCertificateDto } from '../dto/upload-certificate.dto';
import type {
  PublicInvoicing,
  UploadedBuffer,
} from '../interfaces/invoicing.interfaces';
import { InvoicingOrganizationService } from '../services/invoicing-organization.service';
import { InvoicingSettingsService } from '../services/invoicing-settings.service';

/** Facturación del negocio de quien pide. Solo admin. */
@Controller('businesses/me/invoicing')
export class InvoicingController {
  constructor(
    private readonly settings: InvoicingSettingsService,
    private readonly organizations: InvoicingOrganizationService,
  ) {}

  @Roles('admin')
  @Get()
  async get(
    @CurrentUser() admin: User,
  ): Promise<{ invoicing: PublicInvoicing }> {
    return { invoicing: await this.settings.get(admin.businessId) };
  }

  /** Datos fiscales; la primera vez también crea la organización en Facturapi. */
  @Roles('admin')
  @Put('legal')
  async saveLegal(
    @CurrentUser() admin: User,
    @Body() dto: UpdateLegalDto,
  ): Promise<{ invoicing: PublicInvoicing }> {
    return {
      invoicing: await this.organizations.saveLegal(admin.businessId, dto),
    };
  }

  /**
   * CSD del SAT (multipart: `cer`, `key` y `password`). Los archivos se
   * reciben en memoria: el límite de multer es el doble del permitido y el
   * servicio rechaza con mensaje claro lo que pase de 50 KB.
   */
  @Roles('admin')
  @Put('certificate')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'cer', maxCount: 1 },
        { name: 'key', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 2 * MAX_CERTIFICATE_FILE_BYTES,
          files: 2,
          fields: 1,
        },
      },
    ),
  )
  async uploadCertificate(
    @CurrentUser() admin: User,
    @UploadedFiles()
    files: { cer?: UploadedBuffer[]; key?: UploadedBuffer[] } | undefined,
    @Body() dto: UploadCertificateDto,
  ): Promise<{ invoicing: PublicInvoicing; notice?: string }> {
    return this.organizations.uploadCertificate(
      admin.businessId,
      { cer: files?.cer?.[0], key: files?.key?.[0] },
      dto.password,
    );
  }

  @Roles('admin')
  @Patch('product')
  async updateProduct(
    @CurrentUser() admin: User,
    @Body() dto: UpdateProductDto,
  ): Promise<{ invoicing: PublicInvoicing }> {
    return {
      invoicing: await this.settings.updateProduct(admin.businessId, dto),
    };
  }
}
