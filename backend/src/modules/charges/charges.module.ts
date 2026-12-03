import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessesModule } from '../businesses/businesses.module';
import { InvoicingModule } from '../invoicing/invoicing.module';
import { ChargesController } from './controllers/charges.controller';
import { Charge } from './entities/charge.entity';
import { PaymentAttempt } from './entities/payment-attempt.entity';
import { ChargeLifecycleService } from './services/charge-lifecycle.service';
import { ChargePaymentsService } from './services/charge-payments.service';
import { ChargesService } from './services/charges.service';
import { PaymentCheckService } from './services/payment-check.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Charge, PaymentAttempt]),
    BusinessesModule,
    InvoicingModule,
  ],
  controllers: [ChargesController],
  providers: [
    ChargesService,
    ChargePaymentsService,
    ChargeLifecycleService,
    PaymentCheckService,
  ],
  exports: [
    ChargesService,
    ChargePaymentsService,
    ChargeLifecycleService,
    PaymentCheckService,
  ],
})
export class ChargesModule {}
