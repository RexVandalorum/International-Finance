import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { dividendIncome, newRailGame, railStep, recordDeal, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const ROAD = 'virginia-central';

function fresh(): RailGameState {
  return structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
}

/** Play on until the road has paid you a dividend at a half-year. */
function untilPaid(g: RailGameState, id: string): RailGameState {
  for (let i = 0; i < 14 && dividendIncome(g, id) === 0; i++) g = railStep(g, { type: 'endTurn' });
  return g;
}

describe('the Income a holding has earned', () => {
  it('adds up the dividends paid on the shares you hold', () => {
    let g = fresh();
    const road = Object.entries(g.companies).sort((a, b) => b[1].dividend - a[1].dividend)[0]![0];
    g = railStep(g, { type: 'buy', railroad: road, shares: 100 });
    expect(dividendIncome(g, road)).toBe(0);
    g = untilPaid(g, road);
    const paid = g.companies[road]!.accounts.at(-1)!.dividend * 100;
    expect(paid).toBeGreaterThan(0);
    expect(dividendIncome(g, road)).toBeCloseTo(paid, 6);
  });

  it('a sale takes its part of the earnings with it, and selling out clears them', () => {
    let g = fresh();
    const road = Object.entries(g.companies).sort((a, b) => b[1].dividend - a[1].dividend)[0]![0];
    g = railStep(g, { type: 'buy', railroad: road, shares: 100 });
    g = untilPaid(g, road);
    const earned = dividendIncome(g, road);
    g = railStep(g, { type: 'sell', railroad: road, shares: 40 });
    expect(dividendIncome(g, road)).toBeCloseTo(earned * 0.6, 6);
    g = railStep(g, { type: 'sell', railroad: road, shares: 60 });
    expect(dividendIncome(g, road)).toBe(0);
  });

  it('counts a special dividend the board votes', () => {
    const g = fresh();
    const c = g.companies[ROAD]!;
    c.controller = PLAYER;
    c.treasury = 2_000_000;
    g.holdings[ROAD] = Math.round(c.shares * 0.6);
    recordDeal(g, { side: 'buy', id: ROAD, qty: g.holdings[ROAD]!, amount: g.holdings[ROAD]! * c.price });
    c.meetingMonth = g.month;
    c.motions = { year: g.year, done: ['vote'] };
    const after = railStep(g, { type: 'boardMotion', railroad: ROAD, motion: 'dividend' });
    expect(after.cash).toBeGreaterThan(g.cash);
    expect(dividendIncome(after, ROAD)).toBeCloseTo(after.cash - g.cash, 2);
  });
});
