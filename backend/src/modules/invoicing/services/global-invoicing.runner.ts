import { Injectable, Logger } from '@nestjs/common';
import { GLOBAL_RECOVERY_DAYS } from '../constants/invoicing.constants';
import { mexicoDate, shiftDate } from '../policies/global-invoice.policy';
import { GlobalInvoicingService } from './global-invoicing.service';
import { GlobalSaleInvoicingService } from './global-sale-invoicing.service';

/**
 * Lo que corre la programación: la global del día anterior de cada negocio
 * listo para timbrar, la recuperación de los últimos 7 días que se quedaron
 * sin global (servidor caído, venta que se liberó tarde) y el reintento de las
 * pendientes. Un negocio con problemas no frena a los demás.
 */
@Injectable()
export class GlobalInvoicingRunner {
  private readonly logger = new Logger(GlobalInvoicingRunner.name);

  constructor(
    private readonly globals: GlobalInvoicingService,
    private readonly sales: GlobalSaleInvoicingService,
  ) {}

  async runDaily(now: Date = new Date()): Promise<void> {
    const today = mexicoDate(now);
    const from = shiftDate(today, -GLOBAL_RECOVERY_DAYS);
    const to = shiftDate(today, -1);
    // Primero: las ventas con nota de crédito que el cliente nunca completó
    // vuelven a estar disponibles y entran a la global de abajo.
    try {
      await this.sales.releaseAbandoned(now);
    } catch (error) {
      this.logger.error(
        `no se pudieron liberar las ventas con nota sin factura: ${(error as Error).message}`,
      );
    }
    for (const business of await this.globals.readyBusinesses()) {
      try {
        for (const day of await this.globals.eligibleDays(business, from, to))
          await this.globals.issueDay(business, day, now);
      } catch (error) {
        this.logger.error(
          `negocio ${business.businessId}: la global diaria falló: ${(error as Error).message}`,
        );
      }
    }
    await this.retryDue(now);
  }

  /**
   * Reintenta las globales pendientes cuyo `retry_at` ya venció y las facturas
   * de clientes con la nota de crédito emitida que fallaron de forma temporal.
   */
  async retryDue(now: Date = new Date()): Promise<void> {
    try {
      await this.sales.retryDue(now);
    } catch (error) {
      this.logger.error(
        `el reintento de facturas de clientes falló: ${(error as Error).message}`,
      );
    }
    for (const id of await this.globals.dueIds(now)) {
      try {
        await this.globals.stamp(id, now);
      } catch (error) {
        this.logger.error(
          `global ${id}: el reintento falló: ${(error as Error).message}`,
        );
      }
    }
  }
}
