import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { delegatePlan, motionDone, motionProblem, SPLIT_PRICE, splitShares } from './board';
import { PLAYER } from './control';
import { marryProblem, propose, REFUSAL_MONTHS, suitChance } from './personal';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';
import { buildReport } from './report';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const ROAD = 'virginia-central';

/** A game in which you run a road whose board is sitting. */
function chaired(price = 150): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  g.holdings[ROAD] = Math.round(c.shares * 0.6);
  c.meetingMonth = g.month;
  c.price = price;
  c.priceHistory = c.priceHistory.map(() => price);
  c.dividend = 6;
  // The shareholders have voted: the board turns to business.
  c.motions = { year: g.year, done: ['vote'] };
  return g;
}

describe('a stock split', () => {
  it('doubles every holding and halves the price and the dividend, leaving worth about where it was', () => {
    const g = chaired();
    const c = g.companies[ROAD]!;
    const before = { shares: c.shares, mine: g.holdings[ROAD]!, worth: railNetWorth(g), stakes: { ...c.stakes } };
    splitShares(g, ROAD);
    expect(c.shares).toBe(before.shares * 2);
    expect(g.holdings[ROAD]).toBe(before.mine * 2);
    for (const [who, n] of Object.entries(before.stakes)) expect(c.stakes[who]).toBe(n * 2);
    // The price halves on the day; the new buyers come in over the months after.
    expect(c.price).toBe(75);
    expect(c.splitBuzz).toBeGreaterThan(0);
    expect(c.dividend).toBe(3);
    expect(Math.max(...c.priceHistory)).toBe(75);
    expect(Math.abs(railNetWorth(g) / before.worth - 1)).toBeLessThan(0.01);
  });

  it('is a motion at the annual meeting, refused while the shares are cheap', () => {
    expect(motionProblem(chaired(90), ROAD, 'split')).toMatch(String(SPLIT_PRICE));
    const g = chaired();
    expect(motionProblem(g, ROAD, 'split')).toBeNull();
    const shares = g.companies[ROAD]!.shares;
    const after = railStep(g, { type: 'boardMotion', railroad: ROAD, motion: 'split' });
    expect(after.companies[ROAD]!.shares).toBe(shares * 2);
    expect(after.news.some((x) => x.kind === 'finance' && x.railroad === ROAD && /two for one/.test(x.text))).toBe(true);
    expect(railStep(after, { type: 'boardMotion', railroad: ROAD, motion: 'split' })).toBe(after);
  });
});

describe('leaving the meeting to your men', () => {
  it('does what is sound, never repudiates or merges, and can be done once', () => {
    const g = chaired();
    const plan = delegatePlan(g, ROAD);
    expect(plan).toContain('split');
    expect(plan).not.toContain('repudiate');
    expect(plan).not.toContain('merge');
    const after = railStep(g, { type: 'boardDelegate', railroad: ROAD });
    expect(after.companies[ROAD]!.shares).toBe(g.companies[ROAD]!.shares * 2);
    expect(motionDone(after, ROAD, 'delegated')).toBe(true);
    expect(motionDone(after, ROAD, 'repudiate')).toBe(false);
    expect(delegatePlan(after, ROAD)).toEqual([]);
    expect(railStep(after, { type: 'boardDelegate', railroad: ROAD })).toBe(after);
  });

  it('is not offered when the board is not sitting', () => {
    const g = chaired();
    g.companies[ROAD]!.meetingMonth = (g.month % 12) + 1;
    expect(railStep(g, { type: 'boardDelegate', railroad: ROAD })).toBe(g);
  });
});

describe('a suit for a good match', () => {
  it('goes better with standing and fortune, worse with notoriety, and love never refuses', () => {
    const g = structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));
    g.personal!.standing = 5;
    const poor = suitChance(g, 'heiress', 40_000);
    g.personal!.standing = 70;
    const known = suitChance(g, 'heiress', 40_000);
    const rich = suitChance(g, 'heiress', 3_000_000);
    expect(poor).toBeLessThan(0.1);
    expect(known).toBeGreaterThan(poor);
    expect(rich).toBeGreaterThan(known);
    expect(rich).toBeGreaterThan(0.8);
    g.notoriety = 60;
    expect(suitChance(g, 'heiress', 3_000_000)).toBeLessThan(rich);
    expect(suitChance(g, 'heiress', 3_000_000)).toBeLessThan(suitChance(g, 'banker', 3_000_000));
    g.personal!.standing = 0;
    expect(suitChance(g, 'love', 0)).toBe(1);
  });

  it('a refusal costs standing and shuts the good houses for a time', () => {
    const g = structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));
    g.personal!.standing = 4;
    g.cash = 10_000;
    g.holdings = {};
    let refused = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = structuredClone(g);
      propose(s, 'heiress', new Rng(seed));
      if (!s.personal!.spouse) {
        refused++;
        expect(s.personal!.standing).toBe(2);
        expect(marryProblem(s, 'heiress')).toMatch(`${REFUSAL_MONTHS} more months`);
        expect(marryProblem(s, 'love')).toBeNull();
        expect(s.news.some((x) => x.kind === 'personal' && /declines/.test(x.text))).toBe(true);
      }
    }
    expect(refused).toBeGreaterThanOrEqual(17);
  });
});

describe('the report of what a road did', () => {
  it('lists share and bond issues and the split among the money matters', () => {
    let g = chaired();
    g = railStep(g, { type: 'boardMotion', railroad: ROAD, motion: 'split' });
    g = railStep(g, { type: 'endTurn' });
    const road = buildReport(g, 3).roads.find((r) => r.id === ROAD)!;
    const money = road.actions.find((a) => a.id === 'money');
    expect(money?.items.some((x) => /two for one/.test(x.text))).toBe(true);
    for (const a of road.actions) expect(a.items.length).toBeGreaterThan(0);
  });
});
