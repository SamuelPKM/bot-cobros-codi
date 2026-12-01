import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.validation';
import { SecretBox } from '../../shared/security/secret-box';
import { WhatsAppMessagingModule } from '../whatsapp/whatsapp-messaging.module';
import {
  FACTURAPI_BASE_URL,
  FACTURAPI_FETCH,
  CODE_FAILURE_LIMIT,
  FACTURAPI_SETTINGS,
  INVOICE_DELIVERY_SETTINGS,
  INVOICING_SECRET_BOX,
  PUBLIC_WINDOW_MS,
} from './constants/invoicing.constants';
import { InvoiceCodeDeliveryController } from './controllers/invoice-code-delivery.controller';
import { GlobalInvoicesController } from './controllers/global-invoices.controller';
import { InvoiceFilesController } from './controllers/invoice-files.controller';
import { InvoicingController } from './controllers/invoicing.controller';
import { PublicInvoicingController } from './controllers/public-invoicing.controller';
import type { FacturapiSettings } from './interfaces/facturapi-api.interface';
import type { InvoiceDeliverySettings } from './interfaces/invoice-delivery.interfaces';
import { InvoiceMailer, SesInvoiceMailer } from './mail/invoice-mailer';
import { PublicInvoicingThrottlerGuard } from './guards/public-invoicing-throttler.guard';
import { AttemptLimiter } from './policies/attempt-limiter.policy';
import { FacturapiClientFactory } from './services/facturapi-client.factory';
import { FacturapiPlatform } from './services/facturapi-platform.service';
import { GlobalInvoicesService } from './services/global-invoices.service';
import { GlobalInvoicingRunner } from './services/global-invoicing.runner';
import { GlobalInvoicingScheduler } from './services/global-invoicing.scheduler';
import { GlobalInvoicingService } from './services/global-invoicing.service';
import { GlobalSaleInvoicingService } from './services/global-sale-invoicing.service';
import { InvoiceFilesService } from './services/invoice-files.service';
import { InvoiceCodeDeliveryService } from './services/invoice-code-delivery.service';
import { InvoiceCodeService } from './services/invoice-code.service';
import { InvoicingOrganizationService } from './services/invoicing-organization.service';
import { InvoicingSettingsService } from './services/invoicing-settings.service';
import { PublicInvoicingService } from './services/public-invoicing.service';

/**
 * Facturación con modelo de plataforma: Cóbrale tiene UNA cuenta de Facturapi
 * (FACTURAPI_USER_KEY) y crea una organización por negocio. Al pagarse un
 * cobro genera su propio código de facturación; el timbrado llega en fases
 * siguientes. La API pública (`/public/invoicing`) deja que el cliente final
 * consulte su compra y facture con su código.
 */
@Module({
  imports: [WhatsAppMessagingModule],
  controllers: [
    InvoicingController,
    PublicInvoicingController,
    InvoiceCodeDeliveryController,
    GlobalInvoicesController,
    InvoiceFilesController,
  ],
  providers: [
    InvoiceCodeDeliveryService,
    {
      // Objeto mutable: las pruebas cambian la plantilla, el portal o el remitente.
      provide: INVOICE_DELIVERY_SETTINGS,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService<Env, true>,
      ): InvoiceDeliverySettings => ({
        portalUrl: config.get('INVOICE_PORTAL_URL', { infer: true }),
        whatsappTemplate: config.get('WHATSAPP_INVOICE_TEMPLATE', {
          infer: true,
        }),
        sesFrom: config.get('SES_FROM', { infer: true }),
      }),
    },
    {
      // Amazon SES con las credenciales del rol del servidor.
      provide: InvoiceMailer,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new SesInvoiceMailer(config.get('AWS_REGION', { infer: true })),
    },
    InvoicingSettingsService,
    InvoicingOrganizationService,
    InvoiceCodeService,
    FacturapiPlatform,
    PublicInvoicingService,
    GlobalInvoicingService,
    GlobalInvoicingRunner,
    GlobalInvoicingScheduler,
    GlobalInvoicesService,
    GlobalSaleInvoicingService,
    InvoiceFilesService,
    PublicInvoicingThrottlerGuard,
    // Intentos fallidos por código (frena barridos aunque cambie la IP).
    {
      provide: AttemptLimiter,
      useFactory: () =>
        new AttemptLimiter(CODE_FAILURE_LIMIT, PUBLIC_WINDOW_MS),
    },
    { provide: FACTURAPI_FETCH, useValue: globalThis.fetch },
    {
      provide: FacturapiClientFactory,
      inject: [FACTURAPI_FETCH],
      useFactory: (fetch: typeof globalThis.fetch) =>
        new FacturapiClientFactory(FACTURAPI_BASE_URL, fetch),
    },
    {
      // Objeto simple y mutable: las pruebas apagan la facturación o cambian el modo.
      provide: FACTURAPI_SETTINGS,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): FacturapiSettings => ({
        userKey: config.get('FACTURAPI_USER_KEY', { infer: true }),
        mode: config.get('FACTURAPI_MODE', { infer: true }),
      }),
    },
    {
      provide: INVOICING_SECRET_BOX,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new SecretBox(config.get('ENCRYPTION_KEY', { infer: true })),
    },
  ],
  exports: [InvoiceCodeService, InvoiceCodeDeliveryService],
})
export class InvoicingModule {}
