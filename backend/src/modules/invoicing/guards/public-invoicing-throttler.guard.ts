import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { TOO_MANY_REQUESTS_MESSAGE } from '../constants/invoicing.constants';

/**
 * Límite por IP de la API pública de facturación. Todos los GET comparten un
 * mismo contador y todos los POST otro (si no, cada ruta tendría el suyo y un
 * barrido podría repartirse entre ellas). Los topes van en cada ruta con
 * `@Throttle`.
 */
@Injectable()
export class PublicInvoicingThrottlerGuard extends ThrottlerGuard {
  protected generateKey(
    context: ExecutionContext,
    tracker: string,
    name: string,
  ): string {
    const { method } = context.switchToHttp().getRequest<{ method: string }>();
    return `public-invoicing:${method}:${name}:${tracker}`;
  }

  protected getErrorMessage(): Promise<string> {
    return Promise.resolve(TOO_MANY_REQUESTS_MESSAGE);
  }
}
