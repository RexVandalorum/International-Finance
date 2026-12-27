import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { eraScale } from './sandbox';
import { trunkLines1865 } from './scenarios/trunkLines1865';

/** A year's gross on the whole map, opened on the calendar given. */
const grossIn = (calendar?: number): { g: RailGameState; gross: number; tons: number } => {
  let g = newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt', sandbox: calendar ? { calendar } : undefined });
  const before = Object.fromEntries(Object.entries(g.companies).map(([id, c]) => [id, c.results.length]));
  for (let m = 0; m < 12; m++) g = railStep(g, { type: 'endTurn' });
  let gross = 0;
  let tons = 0;
  for (const [id, c] of Object.entries(g.companies)) for (const r of c.results.slice(before[id] ?? 0)) { gross += r.gross; tons += r.tonMiles; }
  return { g, gross, tons };
};

describe('traffic scaled to the year the game opens', () => {
  it('follows the census and the growth in trade per head', () => {
    expect(eraScale('us', 1865, 1865)).toBe(1);
    expect(eraScale('us', 1865, 1840)).toBeGreaterThan(0.25);
    expect(eraScale('us', 1865, 1840)).toBeLessThan(0.45);
    expect(eraScale('us', 1865, 1900)).toBeGreaterThan(1.5);
    expect(eraScale('us', 1865, 1930)).toBe(2);
  });

  it('leaves a game opened in its own year alone', () => {
    expect(newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt' }).eraScale).toBeUndefined();
  });

  it('carries less in 1840 and more in 1900, with the old roads\' debts to match', () => {
    const base = grossIn();
    const early = grossIn(1840);
    const late = grossIn(1900);
    // The traffic, in ton-miles; the money it earns is at the year's prices besides (prices.test.ts).
    expect(early.tons / base.tons).toBeLessThan(0.6);
    expect(late.tons / base.tons).toBeGreaterThan(1.4);
    expect(early.gross / base.gross).toBeLessThan(early.tons / base.tons);
    const bonds = (g: RailGameState) => Object.values(g.companies).reduce((s, c) => s + c.bonds, 0);
    expect(bonds(newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt', sandbox: { calendar: 1840 } }))).toBeLessThan(bonds(newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt' })));
  }, 60_000);
});

describe('the automatic split', () => {
  it('splits a road quoted past the line until it is back under, and every holder keeps his worth', async () => {
    const { autoSplits, AUTO_SPLIT_PRICE } = await import('./board');
    const g = structuredClone(newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt' }));
    const id = Object.keys(g.companies)[0]!;
    const c = g.companies[id]!;
    c.price = 1_000;
    const shares = c.shares;
    g.holdings[id] = 100;
    g.shareBasis = { [id]: { shares: 100, cost: 50_000 } };
    g.railShorts = { [id]: { shares: 10, proceeds: 9_000, deposit: 4_500 } };
    const news: never[] = [];
    autoSplits(g, news);
    expect(c.price).toBeLessThan(AUTO_SPLIT_PRICE);
    expect(c.shares).toBe(shares * 4);
    expect(g.holdings[id]).toBe(400);
    expect(c.price * 400).toBeCloseTo(100_000, -2);
    expect(g.shareBasis[id]!.cost / g.shareBasis[id]!.shares).toBe(125);
    expect(g.railShorts[id]!.shares).toBe(40);
    expect(news).toHaveLength(1);
  });
});
