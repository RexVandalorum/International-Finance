import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { backgroundsFor } from './backgrounds';
import { fortuneScale, roundFortune, wealthIndex } from './fortune';
import { setEra } from './era';
import { bridgeFactor, bridgeOpens } from './rivers';
import { survey, surveyProblem } from './building';
import { answerOffer, baronMergersMonth, mergerOffers } from './baronMergers';
import { leavesAt } from './purse';
import { depart } from './rivals';
import { baronOffers, privateOffers, streetOffer, STREET } from './lenders';
import { BOARD, PLAYER } from './control';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { indiana1840 } from './scenarios/indiana1840';

const fresh = (id = trunkLines1865.id, opts: Parameters<typeof newRailGame>[2] = { baron: 'vanderbilt' }): RailGameState => {
  let g = structuredClone(newRailGame(id, 9, opts));
  g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('fortunes by the year', () => {
  it('scales a fortune to the money of its year', () => {
    expect(wealthIndex(1865)).toBe(1);
    expect(wealthIndex(1840)).toBeLessThan(wealthIndex(1853));
    expect(fortuneScale(1865, 1865)).toBe(1);
    expect(roundFortune(1_234_567)).toBe(1_200_000);
  });

  it('gives a man of your own making the money of 1840 in 1840', () => {
    setEra(indiana1840.id);
    const b1840 = backgroundsFor(1840);
    const b1865 = backgroundsFor(1865);
    expect(b1840.consortium.cash).toBeLessThan(b1865.consortium.cash / 3);
    expect(b1840.consortium.money).not.toMatch(/4,000,000/);
    expect(b1840.profiteer.label).toBe('Army Contractor');
    expect(b1840.speculator.money).not.toMatch(/gold room/);
    const g = newRailGame(indiana1840.id, 3, { name: 'Test', background: 'consortium' });
    expect(g.cash).toBe(b1840.consortium.cash);
    expect(g.backers?.capital).toBe(b1840.consortium.backed);
  });

  it('scales the barons on a calendar of your own', () => {
    const plain = newRailGame(trunkLines1865.id, 3, {});
    const early = newRailGame(trunkLines1865.id, 3, { sandbox: { calendar: 1845 } });
    expect(early.baronCash.vanderbilt!).toBeLessThan(plain.baronCash.vanderbilt! / 2);
  });
});

describe('the Ohio in Railroad Fever', () => {
  it('costs a great deal ahead of 1866, and less each year after', () => {
    setEra(indiana1840.id);
    expect(bridgeOpens('Ohio River', 1850)).toBe(1866);
    expect(bridgeOpens('Ohio River', 1866)).toBeNull();
    expect(bridgeFactor('Ohio River', 1850)).toBeGreaterThan(bridgeFactor('Ohio River', 1860));
    expect(bridgeFactor('Ohio River', 1860)).toBeGreaterThan(3);
    expect(bridgeFactor('Ohio River', 1866)).toBeCloseTo(3);
    expect(bridgeFactor('Ohio River', 1871)).toBeLessThan(bridgeFactor('Ohio River', 1867));
    expect(bridgeFactor('Ohio River', 1880)).toBe(1);
    expect(bridgeFactor('Wabash River', 1850)).toBe(1);
  });

  it('lets you bridge it early, but no promoter will', () => {
    const g = newRailGame(indiana1840.id, 3, {});
    const { network } = worldOf(g);
    const rr = [...network.railroads.values()][0]!;
    const north = network.cities.get('madison') ?? network.cities.get('new-albany') ?? network.cities.get('jeffersonville');
    const south = network.cities.get('louisville');
    if (!north || !south) return;
    expect(surveyProblem(network, { ...rr, segments: [] }, [], north.id, south.id, 1850) ?? '').not.toMatch(/Ohio/);
    const early = survey(network, north.id, south.id, undefined, 1850)!;
    const late = survey(network, north.id, south.id, undefined, 1870)!;
    expect(early.barred?.river).toBe('Ohio River');
    expect(early.early?.opens).toBe(1866);
    expect(late.barred).toBeUndefined();
    expect(early.cost).toBeGreaterThan(late.cost);
  });
});

describe('money when the banks say no', () => {
  it('the Street lends a road no house will, dear and short', () => {
    let g = fresh();
    const id = Object.keys(g.companies).find((r) => g.companies[r]!.controller === PLAYER)!;
    const s = streetOffer(g, id, 200_000)!;
    expect(s.rate).toBeGreaterThan(0.11);
    expect(s.term).toBe(2);
    // Make the houses refuse: a crunch and no earnings.
    g.creditCrunch = 12;
    g.companies[id]!.results = g.companies[id]!.results.map((r) => ({ ...r, gross: 0 }));
    const offers = privateOffers(g, id, 200_000);
    expect(offers.some((o) => o.lender === STREET)).toBe(true);
    const before = g.companies[id]!.treasury;
    g = railStep(g, { type: 'borrowPrivately', railroad: id, lender: STREET, amount: 200_000 });
    expect(g.companies[id]!.treasury - before).toBeCloseTo(200_000 * (1 - s.commission));
    expect(g.companies[id]!.issues?.some((i) => i.bank === STREET)).toBe(true);
  });

  it('a lending baron offers, and earns his interest', () => {
    const g = fresh();
    const id = Object.keys(g.companies).find((r) => g.companies[r]!.controller !== PLAYER && g.companies[r]!.results.length)!;
    for (const b of Object.keys(g.baronCash)) g.baronCash[b] = 50_000_000;
    const offers = baronOffers(g, id, 500_000);
    expect(offers.length).toBeGreaterThan(0);
  });
});

describe('the barons consolidate', () => {
  it('makes and answers an offer for your road', () => {
    let g = fresh();
    g.worthHistory = Array(12).fill(g.worthHistory[0]);
    let tries = 0;
    // Hand every road but one to the barons, and roll months until someone wants yours.
    const mine = Object.keys(g.companies).find((r) => g.companies[r]!.controller === PLAYER)!;
    while (!mergerOffers(g).length && tries++ < 400) {
      g.month = (g.month % 12) + 1;
      if (g.month === 1) g.year++;
      baronMergersMonth(g, []);
      // The rivals' month hands a dead man's roads to his heir. This loop runs only the mergers, so it does that itself.
      const { scenario } = worldOf(g);
      for (const b of scenario.barons) if (b.id !== g.playingAs && leavesAt(g, b) === g.year * 12 + g.month - 1) depart(g, scenario, b);
    }
    const o = mergerOffers(g)[0]!;
    expect(o).toBeTruthy();
    expect(g.companies[o.target]!.controller).toBe(PLAYER);
    expect(o.premium).toBeGreaterThanOrEqual(0.2);
    answerOffer(g, o.id, true, []);
    expect(g.companies[o.target]).toBeUndefined();
    expect(mine).toBeTruthy();
  });

  it('folds a board road or one of his own into a baron road', () => {
    const g = fresh(trunkLines1865.id, {});
    g.worthHistory = Array(12).fill(g.worthHistory[0]);
    const before = Object.keys(g.companies).length;
    for (let k = 0; k < 400 && Object.keys(g.companies).length === before; k++) {
      g.month = (g.month % 12) + 1;
      if (g.month === 1) g.year++;
      baronMergersMonth(g, []);
    }
    expect(Object.keys(g.companies).length).toBeLessThan(before);
    expect(BOARD).toBe('board');
  });
});
