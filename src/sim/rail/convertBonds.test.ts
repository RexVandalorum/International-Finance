import { describe, expect, it } from 'vitest';
import { CONVERT_FLOOR, convertTerms, motionProblem, opposes } from './board';
import { PLAYER } from './control';
import { averageCost, newRailGame, railStep, recordDeal, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const ROAD = 'virginia-central';

/** You run the road, it owes $1M, you hold $100k of its bonds, its board is sitting, and the vote is in. */
function chaired(price = 40): RailGameState {
  const g = structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  c.price = price;
  c.priceHistory = c.priceHistory.map(() => price);
  c.bonds = 1_000_000;
  c.bondInterest = 70_000;
  c.constructionBonds = 0;
  c.issues = [];
  g.holdings[ROAD] = Math.round(c.shares * 0.6);
  recordDeal(g, { side: 'buy', id: ROAD, qty: g.holdings[ROAD]!, amount: g.holdings[ROAD]! * price });
  g.bondsHeld = { [ROAD]: { face: 100_000, cost: 90_000, of: c.bonds } };
  c.meetingMonth = g.month;
  c.motions = { year: g.year, done: ['vote'] };
  return g;
}

describe('converting bonds to stock at the annual meeting', () => {
  it('is refused with no bonds, on a cheap stock, or for an odd part', () => {
    const none = chaired();
    none.companies[ROAD]!.bonds = 0;
    expect(motionProblem(none, ROAD, 'convert', undefined, undefined, 0.5)).toMatch(/no bonds/);
    expect(motionProblem(chaired(CONVERT_FLOOR - 1), ROAD, 'convert', undefined, undefined, 0.5)).toBeTruthy();
    expect(motionProblem(chaired(), ROAD, 'convert', undefined, undefined, 0.25)).toBeTruthy();
    expect(motionProblem(chaired(), ROAD, 'convert', undefined, undefined, 0.5)).toBeNull();
  });

  it('turns half the bonds into new shares under the market, cuts the interest, and gives you shares for your bonds', () => {
    const g = chaired();
    const c = g.companies[ROAD]!;
    const shares = c.shares;
    const held = g.holdings[ROAD]!;
    const t = convertTerms(g, ROAD, 0.5)!;
    expect(t.perShare).toBe(36);
    const after = railStep(g, { type: 'boardMotion', railroad: ROAD, motion: 'convert', ratio: 0.5 });
    const a = after.companies[ROAD]!;
    expect(a.bonds).toBe(500_000);
    expect(a.bondInterest).toBeCloseTo(35_000, 6);
    expect(a.shares).toBe(shares + Math.round(500_000 / 36));
    expect(after.holdings[ROAD]).toBe(held + Math.round(50_000 / 36));
    expect(after.bondsHeld![ROAD]!.face).toBe(50_000);
    expect(after.bondsHeld![ROAD]!.cost).toBeCloseTo(45_000, 6);
    expect(a.price).toBeLessThan(40);
    expect(a.price).toBeGreaterThan(30);
    // The bond cost moves into the shares' basis, so the average cost falls a little.
    expect(averageCost(after, ROAD)).toBeLessThan(40);
    expect(after.news.some((x) => x.railroad === ROAD && /new shares/.test(x.text))).toBe(true);
    expect(railStep(after, { type: 'boardMotion', railroad: ROAD, motion: 'convert', ratio: 0.5 })).toBe(after);
  });

  it('pays a baron in shares for his bonds, and a baron with stock but no bonds stands against it', () => {
    const g = chaired();
    const c = g.companies[ROAD]!;
    const [b1, b2] = trunkLines1865.barons.map((b) => b.id);
    c.stakes[b1!] = 1000;
    c.stakes[b2!] = 1000;
    g.baronBonds = { [b1!]: { [ROAD]: { face: 72_000, cost: 70_000, of: c.bonds } } };
    expect(opposes(g, b1!, ROAD, 'convert')).toBe(false);
    expect(opposes(g, b2!, ROAD, 'convert')).toBe(true);
    const after = railStep(g, { type: 'boardMotion', railroad: ROAD, motion: 'convert', ratio: 1 });
    expect(after.companies[ROAD]!.bonds).toBe(0);
    expect(after.companies[ROAD]!.bondInterest).toBe(0);
    expect(after.companies[ROAD]!.stakes[b1!]).toBe(1000 + 2000);
    expect(after.baronBonds![b1!]![ROAD]!.face).toBe(0);
  });
});
