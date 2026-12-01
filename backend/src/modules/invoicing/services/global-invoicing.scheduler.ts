import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import type { Env } from '../../../config/env.validation';
import { withAdvisoryLock } from '../../../shared/database/advisory-lock';
import {
  GLOBAL_LOCK_KEY,
  GLOBAL_TIME_ZONE,
} from '../constants/invoicing.constants';
import { GlobalInvoicingRunner } from './global-invoicing.runner';

/**
 * Programa la factura global diaria: a las 00:30 (hora de la Ciudad de
 * México) emite la del día anterior y recupera días perdidos; cada minuto
 * retoma las globales pendientes cuyo reintento ya venció. Se apaga con
 * SWEEPER_ENABLED=false y usa un advisory lock para que dos instancias no
 * corran a la vez.
 */
@Injectable()
export class GlobalInvoicingScheduler {
  private readonly logger = new Logger(GlobalInvoicingScheduler.name);
  private running = false;

  constructor(
    private readonly runner: GlobalInvoicingRunner,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Cron('30 0 * * *', {
    name: 'invoicing-global-daily',
    timeZone: GLOBAL_TIME_ZONE,
  })
  daily(): Promise<void> {
    return this.guarded('diaria', () => this.runner.runDaily(new Date()));
  }

  @Cron(CronExpression.EVERY_MINUTE, { name: 'invoicing-global-retries' })
  retries(): Promise<void> {
    return this.guarded('de reintentos', () =>
      this.runner.retryDue(new Date()),
    );
  }

  private async guarded(label: string, work: () => Promise<void>) {
    if (!this.config.get('SWEEPER_ENABLED', { infer: true })) return;
    if (this.running) return;
    this.running = true;
    try {
      await withAdvisoryLock(this.dataSource, GLOBAL_LOCK_KEY, work);
    } catch (error) {
      this.logger.error(
        `corrida ${label} de facturas globales falló: ${(error as Error).message}`,
      );
    } finally {
      this.running = false;
    }
  }
}
