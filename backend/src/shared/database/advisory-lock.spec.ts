import type { DataSource } from 'typeorm';
import { withAdvisoryLock } from './advisory-lock';

function fakeDataSource(locked: boolean) {
  const queries: string[] = [];
  const runner = {
    connect: jest.fn().mockResolvedValue(undefined),
    release: jest.fn().mockResolvedValue(undefined),
    query: jest.fn((sql: string) => {
      queries.push(sql);
      return Promise.resolve(sql.includes('try') ? [{ locked }] : []);
    }),
  };
  const dataSource = {
    createQueryRunner: () => runner,
  } as unknown as DataSource;
  return { dataSource, runner, queries };
}

describe('withAdvisoryLock', () => {
  it('corre la función con el lock tomado y lo suelta al terminar', async () => {
    const { dataSource, runner, queries } = fakeDataSource(true);
    const work = jest.fn().mockResolvedValue(undefined);
    await expect(withAdvisoryLock(dataSource, 1, work)).resolves.toBe(true);
    expect(work).toHaveBeenCalledTimes(1);
    expect(queries[1]).toContain('pg_advisory_unlock');
    expect(runner.release).toHaveBeenCalled();
  });

  it('si otra instancia lo tiene, no corre la función', async () => {
    const { dataSource, runner } = fakeDataSource(false);
    const work = jest.fn();
    await expect(withAdvisoryLock(dataSource, 1, work)).resolves.toBe(false);
    expect(work).not.toHaveBeenCalled();
    expect(runner.release).toHaveBeenCalled();
  });

  it('suelta el lock aunque la función falle', async () => {
    const { dataSource, queries } = fakeDataSource(true);
    await expect(
      withAdvisoryLock(dataSource, 1, () => Promise.reject(new Error('x'))),
    ).rejects.toThrow('x');
    expect(queries.some((q) => q.includes('pg_advisory_unlock'))).toBe(true);
  });
});
