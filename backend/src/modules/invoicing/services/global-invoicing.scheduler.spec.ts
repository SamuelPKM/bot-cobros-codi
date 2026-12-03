import type { ConfigService } from '@nestjs/config';
import { CronExpression } from '@nestjs/schedule';
import type { DataSource } from 'typeorm';
import type { Env } from '../../../config/env.validation';
import type { GlobalInvoicingRunner } from './global-invoicing.runner';
import { GlobalInvoicingScheduler } from './global-invoicing.scheduler';

const config = (enabled: boolean) =>
  ({ get: () => enabled }) as unknown as ConfigService<Env, true>;

function setup(enabled: boolean, locked = true) {
  const runner = {
    runDaily: jest.fn().mockResolvedValue(undefined),
    retryDue: jest.fn().mockResolvedValue(undefined),
  };
  const query = jest.fn((sql: string) =>
    Promise.resolve(sql.includes('try') ? [{ locked }] : []),
  );
  const dataSource = {
    createQueryRunner: () => ({
      connect: jest.fn(),
      release: jest.fn(),
      query,
    }),
  } as unknown as DataSource;
  const scheduler = new GlobalInvoicingScheduler(
    runner as unknown as GlobalInvoicingRunner,
    dataSource,
    config(enabled),
  );
  return { runner, scheduler };
}

describe('GlobalInvoicingScheduler', () => {
  it('programa la corrida diaria a las 00:30 de la Ciudad de México y los reintentos cada minuto', () => {
    const cron = (method: 'daily' | 'retries') =>
      Reflect.getMetadata(
        'SCHEDULE_CRON_OPTIONS',
        GlobalInvoicingScheduler.prototype[method],
      ) as { cronTime: string; timeZone?: string };
    expect(cron('daily')).toMatchObject({
      cronTime: '30 0 * * *',
      timeZone: 'America/Mexico_City',
    });
    expect(cron('retries')).toMatchObject({
      cronTime: CronExpression.EVERY_MINUTE,
    });
  });

  it('la corrida diaria llama al runner', async () => {
    const { runner, scheduler } = setup(true);
    await scheduler.daily();
    expect(runner.runDaily).toHaveBeenCalledTimes(1);
  });

  it('los reintentos llaman al runner', async () => {
    const { runner, scheduler } = setup(true);
    await scheduler.retries();
    expect(runner.retryDue).toHaveBeenCalledTimes(1);
  });

  it('apagado con SWEEPER_ENABLED=false no hace nada', async () => {
    const { runner, scheduler } = setup(false);
    await scheduler.daily();
    await scheduler.retries();
    expect(runner.runDaily).not.toHaveBeenCalled();
    expect(runner.retryDue).not.toHaveBeenCalled();
  });

  it('si otra instancia tiene el lock, se salta', async () => {
    const { runner, scheduler } = setup(true, false);
    await scheduler.daily();
    expect(runner.runDaily).not.toHaveBeenCalled();
  });

  it('un error no tumba el proceso', async () => {
    const { runner, scheduler } = setup(true);
    runner.runDaily.mockRejectedValue(new Error('boom'));
    await expect(scheduler.daily()).resolves.toBeUndefined();
  });
});
