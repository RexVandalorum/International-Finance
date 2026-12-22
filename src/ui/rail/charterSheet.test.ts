import { describe, expect, it } from 'vitest';
import { ESTIMATE_SWING, netRange, treasuryMonths } from './CharterSheet';

describe('build forecast', () => {
  it('spreads net earnings for a poor and a good season around the average', () => {
    const [low, high] = netRange(1_000_000, 700_000, 50_000);
    const mid = 1_000_000 - 700_000 - 50_000;
    expect(low).toBeLessThan(mid);
    expect(high).toBeGreaterThan(mid);
    expect(low).toBeCloseTo(1_000_000 * (1 - ESTIMATE_SWING) - 700_000 * (1 - ESTIMATE_SWING / 2) - 50_000);
  });
  it('says how many months the treasury carries the cash draw', () => {
    expect(treasuryMonths(600_000, 150_000, 50_000)).toBe(6);
    expect(treasuryMonths(-10_000, 150_000, 0)).toBe(0);
    expect(treasuryMonths(100_000, 40_000, 50_000)).toBe(Infinity);
  });
});
