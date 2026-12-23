import { afterEach, describe, expect, it } from 'vitest';
import { formatDollars, formatDollarsCompact } from '../../ui/format';
import { coin, fromCoin, inCoin, setCurrency } from './money';

afterEach(() => setCurrency(undefined));

describe('money', () => {
  it('writes American and British sums as they stand in the books', () => {
    expect(coin(1234.4)).toBe('$1,234');
    expect(coin(12.5, 2)).toBe('$12.50');
    setCurrency('£');
    expect(formatDollars(-2500)).toBe('−£2,500');
  });

  it('writes German books, kept in thalers, in marks', () => {
    setCurrency('ℳ');
    expect(coin(100)).toBe('ℳ300');
    expect(coin(33.4)).toBe('ℳ100');
    expect(formatDollarsCompact(400_000)).toBe('ℳ1.2m');
    expect(formatDollarsCompact(4_000)).toBe('ℳ12k');
    expect(inCoin(50)).toBe(150);
    expect(fromCoin(150)).toBe(50);
    expect(inCoin(fromCoin(0.1))).toBe(0.1);
  });

  it('is the only thing that writes a sum of money', () => {
    const source = import.meta.glob(['/src/**/*.ts', '/src/**/*.tsx', '!/src/**/*.test.ts', '!/src/sim/rail/money.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const found = Object.keys(source).filter((f) => /cur\(\)\}?[$+{]/.test(source[f]!));
    expect(found).toEqual([]);
  });
});
