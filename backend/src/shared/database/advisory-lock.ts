import type { DataSource } from 'typeorm';

/**
 * Corre `work` solo si se pudo tomar el advisory lock de Postgres `key` (de
 * sesión: se toma y se suelta en la misma conexión). false si otra instancia
 * ya lo tiene.
 */
export async function withAdvisoryLock(
  dataSource: DataSource,
  key: number,
  work: () => Promise<void>,
): Promise<boolean> {
  const runner = dataSource.createQueryRunner();
  await runner.connect();
  try {
    const [{ locked }] = (await runner.query(
      'SELECT pg_try_advisory_lock($1) AS locked',
      [key],
    )) as { locked: boolean }[];
    if (!locked) return false;
    try {
      await work();
      return true;
    } finally {
      await runner.query('SELECT pg_advisory_unlock($1)', [key]);
    }
  } finally {
    await runner.release();
  }
}
