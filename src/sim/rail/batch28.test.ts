import { describe, expect, it } from 'vitest';
import { countVotes, PLAYER, publicShares } from './control';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { reservedShares, buyInCost, buyInProblem, resaleProblem, resaleProceeds, treasuryShares } from './treasuryStock';

const start = () => newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
const mine = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller === PLAYER)!;

describe('treasury stock', () => {
  it('buys shares back out of surplus, takes them out of the count, and sells them again', () => {
    const g0 = start();
    const id = mine(g0);
    g0.companies[id]!.treasury = 5_000_000;
    const c0 = g0.companies[id]!;
    const n = Math.floor(c0.shares * 0.05);
    const pub0 = publicShares(g0, id);
    const votes0 = countVotes(g0, id);
    const cost = buyInCost(c0, n);
    expect(buyInProblem(g0, id, n)).toBeNull();

    const g = railStep(g0, { type: 'buyIn', railroad: id, shares: n });
    const c = g.companies[id]!;
    expect(c.shares).toBe(c0.shares - n);
    expect(treasuryShares(c)).toBe(n);
    expect(c.treasury).toBe(c0.treasury - cost);
    expect(c.price).toBeGreaterThan(c0.price);
    expect(publicShares(g, id)).toBe(pub0 - n);
    const votes = countVotes(g, id);
    expect(votes.management + votes.challenger).toBeLessThan(votes0.management + votes0.challenger);
    expect(g.news.at(-1)!.text).toMatch(/buys in/);

    const back = railStep(g, { type: 'resellTreasury', railroad: id, shares: n });
    const b = back.companies[id]!;
    expect(b.shares).toBe(c0.shares);
    expect(treasuryShares(b)).toBe(0);
    expect(b.treasury).toBe(c.treasury + resaleProceeds(c, n));
    expect(b.price).toBeLessThan(c.price);
  });

  it('refuses a buy-in the treasury cannot pay for, too big a one, and resales past what it holds', () => {
    const g = start();
    const id = mine(g);
    const c = g.companies[id]!;
    c.treasury = 1_000;
    const n = Math.floor(c.shares * 0.05);
    expect(buyInProblem(g, id, n)).toMatch(/out of surplus/);
    expect(railStep(g, { type: 'buyIn', railroad: id, shares: n })).toBe(g);
    c.treasury = 1e9;
    expect(buyInProblem(g, id, Math.floor(c.shares * 0.2))).toMatch(/at most 10%/);
    expect(resaleProblem(g, id, 10)).toMatch(/none of its own/);
    expect(railStep(g, { type: 'resellTreasury', railroad: id, shares: 10 })).toBe(g);
  });

  it('carries treasury stock through the months', () => {
    const g0 = start();
    const id = mine(g0);
    g0.companies[id]!.treasury = 5_000_000;
    let g = railStep(g0, { type: 'buyIn', railroad: id, shares: 1_000 });
    for (let i = 0; i < 6; i++) g = railStep(g, { type: 'endTurn' });
    expect(treasuryShares(g.companies[id]!)).toBe(1_000);
    expect(Number.isFinite(g.companies[id]!.price)).toBe(true);
  });
});

describe('treasury shares reserved at the charter', () => {
  it('holds back the chosen share of the stock, unpaid and without a vote', () => {
    let g = newRailGame(trunkLines1865.id, 3);
    g.cash = 5_000_000;
    const plain = railStep(g, { type: 'found', name: 'Lake Shore Line', capital: 1_000_000, publicShares: 10_000 });
    g = railStep(g, { type: 'found', name: 'Lake Shore Line', capital: 1_000_000, publicShares: 10_000, reserve: 0.2 });
    const id = g.founded[0]!.id;
    const c = g.companies[id]!;
    const p = plain.companies[id]!;
    expect(c.shares).toBe(20_000);
    expect(treasuryShares(c)).toBe(reservedShares(20_000, 0.2));
    expect(treasuryShares(c) / (c.shares + treasuryShares(c))).toBeCloseTo(0.2, 3);
    expect(c.treasury).toBe(p.treasury);
    expect(g.cash).toBe(plain.cash);
    expect(g.news.at(-1)!.text).toMatch(/held back in the treasury/);
    const sold = railStep(g, { type: 'resellTreasury', railroad: id, shares: 1_000 });
    expect(sold.companies[id]!.treasury).toBeGreaterThan(c.treasury);
    expect(railStep(g0(), { type: 'found', name: 'Too Much', capital: 1_000_000, reserve: 0.6 }).founded.length).toBe(0);
  });
});

function g0(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 3);
  g.cash = 5_000_000;
  return g;
}
