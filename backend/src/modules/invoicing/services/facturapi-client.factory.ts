import type {
  FacturapiApi,
  FacturapiInvoicesApi,
} from '../interfaces/facturapi-api.interface';
import { FacturapiClient } from './facturapi-client.service';

/**
 * Arma el cliente de Facturapi con la User Key de la plataforma. Las pruebas
 * lo reemplazan por un fake.
 */
export class FacturapiClientFactory {
  constructor(
    private readonly baseUrl: string,
    private readonly fetch: typeof globalThis.fetch,
  ) {}

  create(userKey: string): FacturapiApi {
    return new FacturapiClient({
      userKey,
      baseUrl: this.baseUrl,
      fetch: this.fetch,
    });
  }

  /** Cliente de facturas con la llave secreta de una organización (un negocio). */
  createInvoices(orgKey: string): FacturapiInvoicesApi {
    return new FacturapiClient({
      userKey: orgKey,
      baseUrl: this.baseUrl,
      fetch: this.fetch,
    });
  }
}
