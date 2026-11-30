import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.validation';
import { SecretBox } from '../../shared/security/secret-box';
import {
  FACTURAPI_BASE_URL,
  FACTURAPI_FETCH,
  CODE_FAILURE_LIMIT,
  FACTURAPI_SETTINGS,
  INVOICING_SECRET_BOX,
  PUBLIC_WINDOW_MS,
} from './constants/invoicing.constants';
import { InvoicingController } from './controllers/invoicing.controller';
import { PublicInvoicingController } from './controllers/public-invoicing.controller';
import type { FacturapiSettings } from './interfaces/facturapi-api.interface';
import { PublicInvoicingThrottlerGuard } from './guards/public-invoicing-throttler.guard';
import { AttemptLimiter } from './policies/attempt-limiter.policy';
import { FacturapiClientFactory } from './services/facturapi-client.factory';
import { FacturapiPlatform } from './services/facturapi-platform.service';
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
  controllers: [InvoicingController, PublicInvoicingController],
  providers: [
    InvoicingSettingsService,
    InvoicingOrganizationService,
    InvoiceCodeService,
    FacturapiPlatform,
    PublicInvoicingService,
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
  exports: [InvoiceCodeService],
})
export class InvoicingModule {}
