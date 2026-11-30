export type FacturapiErrorType =
  'TIMEOUT' | 'NETWORK_ERROR' | 'INVALID_RESPONSE' | 'HTTP_ERROR';

/**
 * Error de Facturapi. Los de red (`TIMEOUT`, `NETWORK_ERROR`) significan "no
 * se sabe si Facturapi lo procesó": un POST nunca se reintenta solo.
 */
export class FacturapiError extends Error {
  readonly type: FacturapiErrorType;
  /** Código HTTP; undefined si la petición no llegó a Facturapi. */
  readonly status?: number;
  /** Código de Facturapi, si lo manda. */
  readonly code?: string;

  constructor(
    message: string,
    options: {
      type: FacturapiErrorType;
      status?: number;
      code?: string;
      cause?: unknown;
    },
  ) {
    super(message, { cause: options.cause });
    this.name = 'FacturapiError';
    this.type = options.type;
    this.status = options.status;
    this.code = options.code;
  }

  get isOutcomeUnknown(): boolean {
    return this.type === 'TIMEOUT' || this.type === 'NETWORK_ERROR';
  }

  /** Facturapi rechazó lo que mandamos (4xx que no es de autenticación): el mensaje sirve a la persona. */
  get isRejection(): boolean {
    return (
      this.type === 'HTTP_ERROR' &&
      this.status !== undefined &&
      this.status >= 400 &&
      this.status < 500 &&
      this.status !== 401 &&
      this.status !== 403 &&
      this.status !== 429
    );
  }
}
