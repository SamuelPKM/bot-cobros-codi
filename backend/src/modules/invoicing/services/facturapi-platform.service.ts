import {
  HttpException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  FACTURAPI_SETTINGS,
  INVOICING_SERVICE_ERROR,
  INVOICING_UNAVAILABLE,
} from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type {
  FacturapiApi,
  FacturapiMode,
  FacturapiSettings,
} from '../interfaces/facturapi-api.interface';
import { FacturapiClientFactory } from './facturapi-client.factory';

/**
 * La cuenta de Facturapi de Cóbrale (plataforma): cliente con su User Key,
 * modo vigente y traducción de errores a respuestas para la persona.
 */
@Injectable()
export class FacturapiPlatform {
  private readonly logger = new Logger(FacturapiPlatform.name);

  constructor(
    @Inject(FACTURAPI_SETTINGS) private readonly settings: FacturapiSettings,
    private readonly factory: FacturapiClientFactory,
  ) {}

  /** Hay User Key: sin ella la facturación está apagada para todos. */
  get available(): boolean {
    return this.settings.userKey !== undefined;
  }

  get mode(): FacturapiMode {
    return this.settings.mode;
  }

  /** El cliente de Facturapi; 503 si la facturación está apagada. */
  client(): FacturapiApi {
    if (this.settings.userKey === undefined)
      throw new ServiceUnavailableException(INVOICING_UNAVAILABLE);
    return this.factory.create(this.settings.userKey);
  }

  /**
   * Facturapi rechazó algo que la persona puede corregir: 422 con su mensaje.
   * Falla de red, llave de plataforma inválida o cuota: 503 genérico (el
   * detalle técnico solo va al log). Lo que no es de Facturapi se deja igual.
   */
  toHttp(error: unknown): unknown {
    if (!(error instanceof FacturapiError)) return error;
    if (error.isRejection)
      return new UnprocessableEntityException(error.message);
    this.logger.warn(
      `Facturapi no pudo atender la petición (${error.type} ${error.status ?? ''}): ${error.message}`,
    );
    return new ServiceUnavailableException(INVOICING_SERVICE_ERROR);
  }

  /** Ejecuta `work` y traduce sus errores de Facturapi. */
  async run<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      const translated = this.toHttp(error);
      if (translated instanceof HttpException) throw translated;
      throw translated;
    }
  }
}
