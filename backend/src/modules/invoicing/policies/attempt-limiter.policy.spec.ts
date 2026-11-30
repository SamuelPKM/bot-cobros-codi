import { AttemptLimiter } from './attempt-limiter.policy';

describe('AttemptLimiter', () => {
  let now = 0;
  const limiter = () => new AttemptLimiter(3, 1000, () => now);

  beforeEach(() => {
    now = 10_000;
  });

  it('permite hasta el máximo de fallos y luego bloquea ese código', () => {
    const l = limiter();
    expect(l.isBlocked('A')).toBe(false);
    l.recordFailure('A');
    l.recordFailure('A');
    expect(l.isBlocked('A')).toBe(false);
    l.recordFailure('A');
    expect(l.isBlocked('A')).toBe(true);
    expect(l.isBlocked('B')).toBe(false);
  });

  it('los fallos viejos salen de la ventana', () => {
    const l = limiter();
    for (let i = 0; i < 3; i++) l.recordFailure('A');
    expect(l.isBlocked('A')).toBe(true);
    now += 1001;
    expect(l.isBlocked('A')).toBe(false);
  });

  it('un éxito limpia los fallos del código', () => {
    const l = limiter();
    for (let i = 0; i < 3; i++) l.recordFailure('A');
    l.clear('A');
    expect(l.isBlocked('A')).toBe(false);
  });

  it('reset olvida todos los códigos', () => {
    const l = limiter();
    for (let i = 0; i < 3; i++) l.recordFailure('A');
    l.reset();
    expect(l.isBlocked('A')).toBe(false);
    expect(l.size).toBe(0);
  });

  it('no crece sin límite: purga las claves vencidas', () => {
    const l = limiter();
    l.recordFailure('A');
    now += 2000;
    l.recordFailure('B');
    expect(l.size).toBe(1);
  });
});
