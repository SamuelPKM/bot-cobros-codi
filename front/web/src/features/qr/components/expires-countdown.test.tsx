import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExpiresCountdown } from './expires-countdown';

describe('ExpiresCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-08T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('cuenta hacia atrás cada segundo y dice cuando venció', () => {
    render(<ExpiresCountdown expiresAt="2026-12-08T12:02:05Z" />);
    expect(screen.getByText('Vence en 2:05')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(6_000));
    expect(screen.getByText('Vence en 1:59')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(120_000));
    expect(screen.getByText('Venció')).toBeInTheDocument();
  });
});
