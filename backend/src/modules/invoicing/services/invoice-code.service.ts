import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { INVOICE_STATUS_AVAILABLE } from '../constants/invoicing.constants';
import { generateInvoiceCode } from '../policies/invoice-code.policy';

/** Violación de unicidad de Postgres. */
const UNIQUE_VIOLATION = '23505';
const MAX_ATTEMPTS = 8;

/**
 * Código de facturación propio de Cóbrale. Se genera al marcar un cobro como
 * pagado, dentro de la misma transacción y sin llamadas externas.
 */
@Injectable()
export class InvoiceCodeService {
  private readonly logger = new Logger(InvoiceCodeService.name);

  /** Fuente de códigos (las pruebas la reemplazan para forzar colisiones). */
  generate: () => string = () => generateInvoiceCode();

  /**
   * Si el negocio tiene organización de Facturapi (aunque aún no esté lista),
   * le pone código al cobro. Ante una colisión del índice único reintenta con
   * otro código; cada intento va en un SAVEPOINT para no abortar el pago.
   * Devuelve el código, o null si el negocio no factura.
   */
  async assign(
    manager: EntityManager,
    chargeId: number,
    businessId: number,
  ): Promise<string | null> {
    const enabled = await manager.query<unknown[]>(
      `SELECT 1 FROM business_invoicing WHERE business_id = $1 AND organization_id IS NOT NULL`,
      [businessId],
    );
    if (enabled.length === 0) return null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const code = this.generate();
      await manager.query('SAVEPOINT invoice_code');
      try {
        await manager.query(
          `UPDATE charges SET invoice_code = $1, invoice_status = $2
            WHERE id = $3 AND invoice_code IS NULL`,
          [code, INVOICE_STATUS_AVAILABLE, chargeId],
        );
        await manager.query('RELEASE SAVEPOINT invoice_code');
        return code;
      } catch (error) {
        const pg = error as { code?: string; driverError?: { code?: string } };
        if ((pg.code ?? pg.driverError?.code) !== UNIQUE_VIOLATION) throw error;
        await manager.query('ROLLBACK TO SAVEPOINT invoice_code');
        this.logger.warn(`código de facturación repetido (intento ${attempt})`);
      }
    }
    // Nunca debería pasar (32^8 combinaciones): el pago se registra sin código.
    this.logger.error(`cobro ${chargeId}: no se pudo generar un código único`);
    return null;
  }
}
