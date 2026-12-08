import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Env } from '../../config/env.validation';
import { SecretBox } from '../../shared/security/secret-box';
import { AuthModule } from '../auth/auth.module';
import {
  ONLINE_STORE_BOX,
  ONLINE_STORE_CLIENT,
} from './constants/online-store.constants';
import { OnlineStoreController } from './controllers/online-store.controller';
import { OnlineStoreLink } from './entities/online-store-link.entity';
import { OnlineStoreClient } from './services/online-store-client';
import { OnlineStoreService } from './services/online-store.service';

@Module({
  imports: [TypeOrmModule.forFeature([OnlineStoreLink]), AuthModule],
  controllers: [OnlineStoreController],
  providers: [
    OnlineStoreService,
    {
      provide: ONLINE_STORE_BOX,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new SecretBox(config.get('ENCRYPTION_KEY', { infer: true })),
    },
    {
      provide: ONLINE_STORE_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const url = config.get('ONLINE_STORE_API_URL', { infer: true });
        return url ? new OnlineStoreClient(url) : null;
      },
    },
  ],
  exports: [ONLINE_STORE_CLIENT],
})
export class OnlineStoreModule {}
