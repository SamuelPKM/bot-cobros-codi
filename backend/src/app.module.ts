import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Env, validateEnv } from './config/env.validation';
import { typeOrmOptions } from './database/data-source';
import { AuthModule } from './modules/auth/auth.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { ChargesModule } from './modules/charges/charges.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { HealthModule } from './modules/health/health.module';
import { InvoicingModule } from './modules/invoicing/invoicing.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OnlineStoreModule } from './modules/online-store/online-store.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SupportModule } from './modules/support/support.module';
import { SweeperModule } from './modules/sweeper/sweeper.module';
import { UsersModule } from './modules/users/users.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { DemoModule } from './modules/demo/demo.module';
import { WhatsAppModule } from './modules/whatsapp/whatsapp.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        typeOrmOptions({
          DATABASE_URL: config.get('DATABASE_URL', { infer: true }),
          DATABASE_SSL: config.get('DATABASE_SSL', { infer: true }),
        }),
    }),
    AuthModule,
    UsersModule,
    BusinessesModule,
    InvitationsModule,
    ChargesModule,
    InvoicingModule,
    ReportsModule,
    ConversationsModule,
    WebhooksModule,
    NotificationsModule,
    OnlineStoreModule,
    SweeperModule,
    SupportModule,
    WhatsAppModule,
    DemoModule,
    HealthModule,
  ],
})
export class AppModule {}
