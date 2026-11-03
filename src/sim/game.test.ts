import { describe, expect, it } from 'vitest';
import { COMMISSION, netWorth, newGame, step } from './game';
import type { GameState } from './types';

const SCENARIO = 'london-1844';

function playMonths(state: GameState, n: number): GameState {
  for (let i = 0; i < n; i++) state = step(state, { type: 'endTurn' });
  return state;
}

describe('new game', () => {
  it('starts in January 1844 with £10,000 and no holdings', () => {
    const g = newGame(SCENARIO, 1);
    expect([g.year, g.month, g.cash]).toEqual([1844, 1, 10_000]);
    expect(g.holdings).toEqual({});
    expect(netWorth(g)).toBe(10_000);
  });
});

describe('trading', () => {
  it('buys at market price plus commission', () => {
    const g = step(newGame(SCENARIO, 1), { type: 'buy', instrumentId: 'consols', units: 10 });
    expect(g.holdings.consols?.units).toBe(10);
    expect(g.cash).toBeCloseTo(10_000 - 10 * 99 * (1 + COMMISSION));
  });

  it('refuses a purchase the player cannot afford', () => {
    const g0 = newGame(SCENARIO, 1);
    expect(step(g0, { type: 'buy', instrumentId: 'consols', units: 1_000 })).toBe(g0);
  });

  it('refuses to sell more than the player holds', () => {
    const g = step(newGame(SCENARIO, 1), { type: 'buy', instrumentId: 'midland', units: 5 });
    expect(step(g, { type: 'sell', instrumentId: 'midland', units: 6 })).toBe(g);
  });

  it('removes a holding once it is fully sold', () => {
    let g = step(newGame(SCENARIO, 1), { type: 'buy', instrumentId: 'midland', units: 5 });
    g = step(g, { type: 'sell', instrumentId: 'midland', units: 5 });
    expect(g.holdings.midland).toBeUndefined();
  });
});

describe('turns', () => {
  it('is deterministic for the same seed', () => {
    expect(playMonths(newGame(SCENARIO, 42), 24)).toEqual(playMonths(newGame(SCENARIO, 42), 24));
  });

  it('differs for different seeds', () => {
    const a = playMonths(newGame(SCENARIO, 1), 12);
    const b = playMonths(newGame(SCENARIO, 2), 12);
    expect(a.markets.midland?.price).not.toBe(b.markets.midland?.price);
  });

  it('pays monthly coupons on consols', () => {
    let g = step(newGame(SCENARIO, 1), { type: 'buy', instrumentId: 'consols', units: 10 });
    const before = g.cash;
    g = step(g, { type: 'endTurn' });
    expect(g.cash).toBeCloseTo(before + (10 * 3) / 12);
  });

  it('publishes the crash headline in October 1847', () => {
    const g = playMonths(newGame(SCENARIO, 1), 45);
    expect([g.year, g.month]).toEqual([1847, 10]);
    expect(g.news.join(' ')).toMatch(/Commercial crisis/);
  });

  it('railway shares fall on average through the 1847 crash', () => {
    const seeds = Array.from({ length: 50 }, (_, i) => i + 1);
    const falls = seeds.filter((seed) => {
      const before = playMonths(newGame(SCENARIO, seed), 44).markets['great-western']!.price;
      const after = playMonths(newGame(SCENARIO, seed), 50).markets['great-western']!.price;
      return after < before;
    });
    expect(falls.length).toBeGreaterThan(40);
  });

  it('ends after December 1850 and ignores further actions', () => {
    const g = playMonths(newGame(SCENARIO, 1), 84);
    expect(g.finished).toBe(true);
    expect(step(g, { type: 'endTurn' })).toBe(g);
  });
});
