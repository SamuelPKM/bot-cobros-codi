import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  DEFAULT_PRODUCT_DESCRIPTION,
  DEFAULT_PRODUCT_KEY,
  DEFAULT_TAX_RATE,
} from '../constants/invoicing.constants';
import { BusinessInvoicing } from '../entities/business-invoicing.entity';
import type {
  PublicInvoicing,
  UpdateProductInput,
} from '../interfaces/invoicing.interfaces';
import { toPublicInvoicing } from '../mappers/invoicing.mapper';
import {
  localStatus,
  organizationStatus,
} from '../policies/organization-status.policy';
import { FacturapiPlatform } from './facturapi-platform.service';

/**
 * Lo que el admin ve y cambia de la facturación de su negocio: estado (con lo
 * que dice Facturapi) y el concepto de sus facturas.
 */
@Injectable()
export class InvoicingSettingsService {
  private readonly logger = new Logger(InvoicingSettingsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly platform: FacturapiPlatform,
  ) {}

  async get(businessId: number): Promise<PublicInvoicing> {
    const row =
      (await this.dataSource
        .getRepository(BusinessInvoicing)
        .findOneBy({ businessId })) ?? this.defaults(businessId);
    const mode = this.platform.mode;
    const available = this.platform.available;
    const local = localStatus(
      {
        hasLegal: row.legalName !== null,
        certificateUploaded: row.certificateUploadedAt !== null,
      },
      mode,
    );

    if (!available || !row.organizationId)
      return toPublicInvoicing(row, { available, mode, status: local });

    try {
      const org = await this.platform
        .client()
        .getOrganization(row.organizationId);
      return toPublicInvoicing(row, {
        available,
        mode,
        status: organizationStatus(org, mode),
        certificate: org.certificate,
      });
    } catch (error) {
      // Facturapi no respondió: se muestra lo propio, sin afirmar que está listo.
      this.logger.warn(
        `negocio ${businessId}: no se pudo consultar la organización: ${(error as Error).message}`,
      );
      return toPublicInvoicing(row, { available, mode, status: local });
    }
  }

  /** Cambia solo lo que viene. */
  async updateProduct(
    businessId: number,
    input: UpdateProductInput,
  ): Promise<PublicInvoicing> {
    this.platform.client(); // 503 si la facturación está apagada
    const changes: Partial<BusinessInvoicing> = {};
    if (input.productKey !== undefined) changes.productKey = input.productKey;
    if (input.productDescription !== undefined)
      changes.productDescription = input.productDescription.trim();
    if (input.taxRate !== undefined) changes.taxRate = input.taxRate;

    if (Object.keys(changes).length > 0) {
      // Solo se escriben las columnas que cambian; el resto queda con su valor o su default.
      await this.dataSource
        .getRepository(BusinessInvoicing)
        .upsert({ businessId, ...changes }, ['businessId']);
    }
    return this.get(businessId);
  }

  private defaults(businessId: number): BusinessInvoicing {
    return Object.assign(new BusinessInvoicing(), {
      businessId,
      organizationId: null,
      orgKeySealed: null,
      orgKeyMode: null,
      legalName: null,
      taxId: null,
      taxSystem: null,
      zip: null,
      certificateUploadedAt: null,
      certificateExpiresAt: null,
      productKey: DEFAULT_PRODUCT_KEY,
      productDescription: DEFAULT_PRODUCT_DESCRIPTION,
      taxRate: DEFAULT_TAX_RATE,
    });
  }
}
