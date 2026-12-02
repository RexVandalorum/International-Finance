import { describe, expect, it } from 'vitest';
import { motionProblem, REVERSE_SPLIT_PRICE } from './board';
import { PLAYER } from './control';
import { averageCost, newRailGame, railNetWorth, railStep, recordDeal, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const ROAD = 'virginia-central';

/** You run the road, its board is sitting, and the vote is in. */
function chaired(price: number, mine = 1001): RailGameState {
  const g = structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  c.price = price;
  c.priceHistory = c.priceHistory.map(() => price);
  const big = Math.round(c.shares * 0.6);
  g.holdings[ROAD] = big - (big % 10) + (mine % 10);
  recordDeal(g, { side: 'buy', id: ROAD, qty: g.holdings[ROAD]!, amount: g.holdings[ROAD]! * price });
  c.meetingMonth = g.month;
  c.motions = { year: g.year, done: ['vote'] };
  return g;
}

describe('choosing the ratio of a split', () => {
  it('splits three for two, two for one or three for one, each with its own floor on the price', () => {
    expect(motionProblem(chaired(100), ROAD, 'split', undefined, undefined, 1.5)).toBeNull();
    expect(motionProblem(chaired(100), ROAD, 'split', undefined, undefined, 2)).toMatch(/120/);
    expect(motionProblem(chaired(170), ROAD, 'split', undefined, undefined, 3)).toMatch(/180/);
    expect(motionProblem(chaired(200), ROAD, 'split', undefined, undefined, 2.5)).toBeTruthy();
  });

  it('three for one triples the holding, keeps what you paid, and says so in the news', () => {
    const g = chaired(240);
    const held = g.holdings[ROAD]!;
    const after = railStep(g, { type: 'boardMotion', railroad: ROAD, motion: 'split', ratio: 3 });
    expect(after.holdings[ROAD]).toBe(held * 3);
    expect(after.companies[ROAD]!.price).toBe(80);
    expect(averageCost(after, ROAD)).toBeCloseTo(80, 6);
    expect(after.news.some((x) => x.railroad === ROAD && /three for one/.test(x.text))).toBe(true);
  });
});

describe('a reverse split', () => {
  it('is refused while the shares sell well, and once the stock has been split this year', () => {
    expect(motionProblem(chaired(30), ROAD, 'reverseSplit', undefined, undefined, 0.5)).toMatch(String(REVERSE_SPLIT_PRICE));
    expect(motionProblem(chaired(10), ROAD, 'reverseSplit', undefined, undefined, 0.2)).toBeNull();
  });

  it('gives one share for five, raises the price to match, pays the odd shares in cash, and leaves you no poorer', () => {
    const g = chaired(10, 1003);
    const c = g.companies[ROAD]!;
    const held = g.holdings[ROAD]!;
    const shares = c.shares;
    const cash = g.cash;
    const worth = railNetWorth(g);
    const after = railStep(g, { type: 'boardMotion', railroad: ROAD, motion: 'reverseSplit', ratio: 0.2 });
    const a = after.companies[ROAD]!;
    expect(a.shares).toBe(Math.round(shares / 5));
    expect(a.price).toBe(50);
    expect(after.holdings[ROAD]).toBe(Math.floor(held / 5));
    // Three odd shares, three fifths of a new one at $50.
    expect(after.cash - cash).toBeCloseTo(30, 6);
    expect(averageCost(after, ROAD)).toBeCloseTo(50, 6);
    expect(Math.abs(railNetWorth(after) / worth - 1)).toBeLessThan(0.01);
    expect(after.news.some((x) => x.railroad === ROAD && /one for five/.test(x.text))).toBe(true);
    expect(motionProblem(after, ROAD, 'split', undefined, undefined, 1.5)).toMatch(/consolidated/);
  });
});
