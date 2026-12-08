import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Env } from '../../config/env.validation';
import {
  PublicSupportController,
  SupportController,
} from './controllers/support.controller';
import { SupportMessage } from './entities/support-message.entity';
import { SUPPORT_TEAM, SupportService } from './services/support.service';

@Module({
  imports: [TypeOrmModule.forFeature([SupportMessage])],
  controllers: [SupportController, PublicSupportController],
  providers: [
    SupportService,
    {
      provide: SUPPORT_TEAM,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new Set(config.get('SUPPORT_TEAM', { infer: true })),
    },
  ],
})
export class SupportModule {}
