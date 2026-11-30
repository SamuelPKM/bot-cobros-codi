/**
 * Cuenta intentos fallidos por clave dentro de una ventana de tiempo (en
 * memoria; cada instancia de la API lleva su cuenta). `now` se inyecta en
 * pruebas.
 */
export class AttemptLimiter {
  private readonly failures = new Map<string, number[]>();

  constructor(
    private readonly maxFailures: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  get size(): number {
    return this.failures.size;
  }

  isBlocked(key: string): boolean {
    return this.recent(key).length >= this.maxFailures;
  }

  recordFailure(key: string): void {
    this.purge();
    this.failures.set(key, [...this.recent(key), this.now()]);
  }

  clear(key: string): void {
    this.failures.delete(key);
  }

  reset(): void {
    this.failures.clear();
  }

  private recent(key: string): number[] {
    const limit = this.now() - this.windowMs;
    return (this.failures.get(key) ?? []).filter((at) => at > limit);
  }

  /** Quita las claves cuyos fallos ya salieron de la ventana. */
  private purge(): void {
    for (const key of [...this.failures.keys()])
      if (this.recent(key).length === 0) this.failures.delete(key);
  }
}
