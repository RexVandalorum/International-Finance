import { describe, expect, it } from 'vitest';
import {
  CORNER,
  COMMISSION,
  PROMOTION,
  canSpringCorner,
  finalScore,
  netWorth,
  newGame,
  quote,
  step,
} from './game';
import { bondFigures, commodityFigures, companyFigures } from './accounts';
import { london1844 } from './scenarios/london1844';
import type { Action, GameState } from './types';

const SCENARIO = 'london-1844';

function play(state: GameState, months: number): GameState {
  for (let i = 0; i < months; i++) state = step(state, { type: 'endTurn' });
  return state;
}

function apply(state: GameState, ...actions: Action[]): GameState {
  return actions.reduce(step, state);
}

/** A game with extra cash, for testing schemes that need deep pockets. */
function richGame(seed: number, cash = 200_000): GameState {
  return { ...newGame(SCENARIO, seed), cash };
}

describe('new game', () => {
  it('starts in January 1844 with £10,000 and no holdings', () => {
    const g = newGame(SCENARIO, 1);
    expect([g.year, g.month, g.cash]).toEqual([1844, 1, 10_000]);
    expect(g.holdings).toEqual({});
    expect(netWorth(g)).toBe(10_000);
  });

  it('gives George Hudson a starting stake in the Midland', () => {
    const hudson = newGame(SCENARIO, 1).rivals[0]!;
    expect(hudson.holdings.midland).toBe(5_000);
  });
});

describe('trading', () => {
  it('buys at the impact-adjusted price plus commission', () => {
    const g0 = newGame(SCENARIO, 1);
    const avg = quote(g0.markets.consols!, 10);
    const g = step(g0, { type: 'buy', instrumentId: 'consols', units: 10 });
    expect(g.holdings.consols?.units).toBe(10);
    expect(g.cash).toBeCloseTo(10_000 - 10 * avg * (1 + COMMISSION));
  });

  it('moves the price more for a large order in a thin market', () => {
    const g0 = newGame(SCENARIO, 1);
    const small = step(g0, { type: 'buy', instrumentId: 'consols', units: 50 });
    const thin = step(g0, { type: 'buy', instrumentId: 'fenland', units: 300 });
    expect(small.markets.consols!.price).toBeCloseTo(99, 1);
    expect(thin.markets.fenland!.price).toBeGreaterThan(20 * 1.04);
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
    const g = apply(newGame(SCENARIO, 1), { type: 'buy', instrumentId: 'midland', units: 5 }, { type: 'sell', instrumentId: 'midland', units: 5 });
    expect(g.holdings.midland).toBeUndefined();
  });

  it('never mutates the state it is given', () => {
    const g0 = newGame(SCENARIO, 1);
    const snapshot = structuredClone(g0);
    apply(g0, { type: 'buy', instrumentId: 'midland', units: 5 }, { type: 'promote' }, { type: 'endTurn' });
    expect(g0).toEqual(snapshot);
  });
});

describe('turns', () => {
  it('is deterministic for the same seed', () => {
    expect(play(newGame(SCENARIO, 42), 24)).toEqual(play(newGame(SCENARIO, 42), 24));
  });

  it('differs for different seeds', () => {
    const a = play(newGame(SCENARIO, 1), 12);
    const b = play(newGame(SCENARIO, 2), 12);
    expect(a.markets.midland?.price).not.toBe(b.markets.midland?.price);
  });

  it('pays monthly coupons on consols', () => {
    const g = step(newGame(SCENARIO, 1), { type: 'buy', instrumentId: 'consols', units: 10 });
    expect(step(g, { type: 'endTurn' }).cash).toBeCloseTo(g.cash + (10 * 3) / 12);
  });

  it('publishes the crash headline in October 1847', () => {
    const g = play(newGame(SCENARIO, 1), 45);
    expect([g.year, g.month]).toEqual([1847, 10]);
    expect(g.news.map((n) => n.headline).join(' ')).toMatch(/Commercial crisis/);
  });

  it('prints a true rumour two months before the crash', () => {
    const g = play(newGame(SCENARIO, 1), 43);
    const rumour = g.news.find((n) => n.kind === 'rumour' && n.isTrue);
    expect(rumour?.headline).toMatch(/Lombard Street/);
  });

  it('railway shares fall on average through the 1847 crash', () => {
    const falls = Array.from({ length: 50 }, (_, i) => i + 1).filter((seed) => {
      const before = play(newGame(SCENARIO, seed), 44).markets['great-western']!.price;
      const after = play(newGame(SCENARIO, seed), 50).markets['great-western']!.price;
      return after < before;
    });
    expect(falls.length).toBeGreaterThan(40);
  });

  it('removes Hudson from play when he is exposed in April 1849', () => {
    const g = play(newGame(SCENARIO, 1), 63);
    expect([g.year, g.month]).toEqual([1849, 4]);
    expect(g.rivals[0]!.active).toBe(false);
    expect(g.rivals[0]!.holdings).toEqual({});
  });

  it('ends after December 1850 and ignores further actions', () => {
    const g = play(newGame(SCENARIO, 1), 84);
    expect(g.finished).toBe(true);
    expect(step(g, { type: 'endTurn' })).toBe(g);
    expect(finalScore(g).title).toBeTruthy();
  });
});

describe('newspaper and agent', () => {
  it('prints false rumours some months', () => {
    let g = newGame(SCENARIO, 3);
    let falseRumours = 0;
    for (let i = 0; i < 40; i++) {
      g = step(g, { type: 'endTurn' });
      falseRumours += g.news.filter((n) => n.kind === 'rumour' && n.isTrue === false).length;
    }
    expect(falseRumours).toBeGreaterThan(5);
  });

  it('charges the agent fee and adds an opinion to rumours', () => {
    let g = step(newGame(SCENARIO, 3), { type: 'toggleAgent' });
    const before = g.cash;
    g = step(g, { type: 'endTurn' });
    expect(g.cash).toBeCloseTo(before - 25);
    g = play(g, 40);
    expect(g.gazette.filter((n) => n.kind === 'rumour' && n.year >= 1844 && n.agentView).length).toBeGreaterThan(0);
  });
});

describe('railway promotion', () => {
  it('costs money and takes months to win an Act', () => {
    const g = step(newGame(SCENARIO, 1), { type: 'promote' });
    expect(g.cash).toBe(10_000 - PROMOTION.cost);
    expect(g.venture?.stage).toBe('seeking-act');
    expect(step(g, { type: 'promote' })).toBe(g);
  });

  it('floats the line with founder shares, or is rejected', () => {
    const outcomes = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const g = play(step(play(newGame(SCENARIO, seed), 10), { type: 'promote' }), PROMOTION.actMonths);
      outcomes.add(g.venture!.stage);
      if (g.venture!.stage === 'floated') {
        expect(g.holdings[PROMOTION.instrumentId]?.units).toBe(PROMOTION.founderShares);
        expect(g.markets[PROMOTION.instrumentId]).toBeDefined();
      }
    }
    expect(outcomes.has('floated')).toBe(true);
  });

  it('pays a dividend once built, and collapses if never built', () => {
    const floated = (seed: number) => {
      let g = { ...play(newGame(SCENARIO, seed), 10), cash: 20_000 };
      g = play(step(g, { type: 'promote' }), PROMOTION.actMonths);
      return g.venture?.stage === 'floated' ? g : null;
    };
    const seed = Array.from({ length: 30 }, (_, i) => i + 1).find((s) => floated(s));
    const g = floated(seed!)!;

    const built = play(step(g, { type: 'build' }), PROMOTION.buildMonths);
    expect(built.venture?.stage).toBe('complete');
    expect(built.extraInstruments[0]!.annualIncome).toBeGreaterThan(0);

    const dumped = play(step(g, { type: 'sell', instrumentId: PROMOTION.instrumentId, units: PROMOTION.founderShares }), PROMOTION.decideMonths);
    expect(dumped.venture?.stage).toBe('abandoned');
    expect(dumped.reputation.notoriety).toBeGreaterThanOrEqual(10);
  });
});

describe('cornering the Fenland Junction', () => {
  it('starts watching once the player holds a quarter of the float', () => {
    const g = play(step(richGame(1), { type: 'buy', instrumentId: 'fenland', units: 900 }), 1);
    expect(g.corner?.instrumentId).toBe('fenland');
  });

  it('can be sprung at 60% ownership and pays the squeeze price', () => {
    const g = step(richGame(1), { type: 'buy', instrumentId: 'fenland', units: 2_000 });
    expect(canSpringCorner({ ...g, corner: { instrumentId: 'fenland', exposed: false, sprung: false } })).toBe(true);
    const ready = { ...g, corner: { instrumentId: 'fenland', exposed: false, sprung: false } };
    const sprung = step(ready, { type: 'springCorner' });
    expect(sprung.corner?.sprung).toBe(true);
    expect(sprung.markets.fenland!.shortInterest).toBe(0);
    expect(sprung.holdings.fenland!.units).toBe(2_000 - 1_200);
    expect(sprung.cash).toBeGreaterThan(ready.cash + 1_200 * ready.markets.fenland!.price);
    expect(sprung.reputation.notoriety).toBeGreaterThanOrEqual(25);
  });

  it('is sometimes exposed or broken while the player accumulates', () => {
    const outcomes = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const g = play(step(richGame(seed), { type: 'buy', instrumentId: 'fenland', units: 1_500 }), 6);
      if (g.corner?.exposed) outcomes.add('exposed');
      if (g.rivals[0]!.counteredCorner) outcomes.add('watered');
      if (g.corner && !g.corner.exposed && !g.rivals[0]!.counteredCorner) outcomes.add('undetected');
    }
    expect(outcomes.has('exposed')).toBe(true);
    expect(outcomes.has('undetected')).toBe(true);
  });

  it('cannot be sprung below the threshold', () => {
    const g = step(richGame(1), { type: 'buy', instrumentId: 'fenland', units: 1_000 });
    const ready = { ...g, corner: { instrumentId: 'fenland', exposed: false, sprung: false } };
    expect(CORNER.springShare).toBeGreaterThan(1_000 / 3_000);
    expect(step(ready, { type: 'springCorner' })).toBe(ready);
  });
});

describe('the wider market', () => {
  it('lists foreign bonds, shipping, insurance and new commodities', () => {
    const ids = Object.keys(newGame(SCENARIO, 1).markets);
    for (const id of ['french-rentes', 'spanish-actives', 'pennsylvania-5', 'p-and-o', 'alliance', 'cotton', 'iron']) {
      expect(ids).toContain(id);
    }
  });

  it('pays nothing on Pennsylvania stock until it resumes in February 1845', () => {
    let g = step(newGame(SCENARIO, 1), { type: 'buy', instrumentId: 'pennsylvania-5', units: 10 });
    const before = g.cash;
    g = step(g, { type: 'endTurn' });
    expect(g.cash).toBeCloseTo(before);
    g = play(g, 12);
    expect([g.year, g.month]).toEqual([1845, 2]);
    expect(g.markets['pennsylvania-5']!.defaulted).toBe(false);
    const cash = g.cash;
    expect(step(g, { type: 'endTurn' }).cash).toBeCloseTo(cash + (10 * 5) / 12);
  });

  it('hits French rentes far harder than consols in the 1848 revolution', () => {
    const before = play(newGame(SCENARIO, 1), 48);
    const after = play(newGame(SCENARIO, 1), 51);
    const rentes = after.markets['french-rentes']!.price / before.markets['french-rentes']!.price;
    const consols = after.markets.consols!.price / before.markets.consols!.price;
    expect(rentes).toBeLessThan(0.85);
    expect(consols).toBeGreaterThan(0.95);
  });

  it('lets regional moods fade over time', () => {
    const g = play(newGame(SCENARIO, 1), 50);
    expect(g.moods.france).toBeLessThan(0);
    expect(Math.abs(play(g, 12).moods.france)).toBeLessThan(Math.abs(g.moods.france));
  });

  it('sometimes sees Spain resume payment over the game', () => {
    const resumed = Array.from({ length: 30 }, (_, i) => i + 1).filter((seed) => {
      let g = newGame(SCENARIO, seed);
      for (let i = 0; i < 84 && g.markets['spanish-actives']!.defaulted; i++) g = step(g, { type: 'endTurn' });
      return !g.markets['spanish-actives']!.defaulted;
    });
    expect(resumed.length).toBeGreaterThan(5);
    expect(resumed.length).toBeLessThan(30);
  });

  it('keeps Hudson to railway shares', () => {
    const g = play(newGame(SCENARIO, 1), 30);
    const sectors = new Set(Object.keys(g.rivals[0]!.holdings).map((id) => london1844.instruments.find((i) => i.id === id)?.sector));
    expect([...sectors]).toEqual(['railway']);
  });
});

describe('investor information', () => {
  const def = (id: string) => london1844.instruments.find((i) => i.id === id)!;

  it('opens with two half-years of accounts and a year of receipts for every company', () => {
    const g = newGame(SCENARIO, 1);
    for (const inst of london1844.instruments.filter((i) => i.company)) {
      expect(g.markets[inst.id]!.reports.map((r) => [r.year, r.half])).toEqual([[1843, 1], [1843, 2]]);
      expect(g.markets[inst.id]!.receipts).toHaveLength(12);
      expect(g.markets[inst.id]!.dividend).toBe(inst.annualIncome);
    }
  });

  it('publishes accounts at the end of June and December and sets the dividend from them', () => {
    const g = play(newGame(SCENARIO, 1), 6);
    const m = g.markets['great-western']!;
    expect(m.reports.at(-1)).toMatchObject({ year: 1844, half: 1 });
    expect(m.dividend).toBeCloseTo(m.reports.at(-1)!.dividend * 2);
    const r = m.reports.at(-1)!;
    expect(r.revenue - r.expenses - r.interest).toBeCloseTo(r.netEarnings, -1);
  });

  it("inflates Hudson's published earnings above what the traffic returns support, until 1849", () => {
    const g = play(newGame(SCENARIO, 1), 24);
    const m = g.markets.midland!;
    const reportedRevenue = m.reports.slice(-2).reduce((a, r) => a + r.revenue, 0);
    const receipts = m.receipts.slice(-12).reduce((a, b) => a + b, 0);
    expect(reportedRevenue / receipts).toBeGreaterThan(1.1);
    const later = play(newGame(SCENARIO, 1), 72);
    expect(later.markets.midland!.cooked).toBe(false);
    expect(later.markets['great-western']!.cooked).toBe(false);
  });

  it('cuts railway dividends after the 1847 crash', () => {
    const before = play(newGame(SCENARIO, 1), 42).markets['great-western']!.dividend;
    const after = play(newGame(SCENARIO, 1), 54).markets['great-western']!.dividend;
    expect(after).toBeLessThan(before);
  });

  it('works out yields, spreads and debt service for bonds', () => {
    const g = newGame(SCENARIO, 1);
    const f = bondFigures(g, def('french-rentes'), g.markets['french-rentes']!)!;
    expect(f.currentYield).toBeCloseTo(3 / 82);
    expect(f.spreadOverConsols).toBeGreaterThan(0);
    expect(f.debtService).toBeCloseTo((180_000_000 * 0.03) / 52_000_000);
  });

  it('shows thinner warehouse stocks when a commodity is dear', () => {
    const g = newGame(SCENARIO, 1);
    const m = g.markets.wheat!;
    const cheap = commodityFigures(def('wheat'), m)!.stocks;
    const dear = commodityFigures(def('wheat'), { ...m, price: m.price * 1.5 })!.stocks;
    expect(dear).toBeLessThan(cheap);
  });

  it('gives P/E, cover and market value for companies', () => {
    const g = newGame(SCENARIO, 1);
    const f = companyFigures(def('london-birmingham'), g.markets['london-birmingham']!)!;
    expect(f.marketCap).toBe(40_000 * 105);
    expect(f.priceEarnings).toBeGreaterThan(5);
    expect(f.dividendCover).toBeGreaterThan(0.9);
  });
});
