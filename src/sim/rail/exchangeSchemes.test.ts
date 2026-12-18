import { describe, expect, it } from 'vitest';
import { closeHalf, newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import {
  baronPress, cornerChance, cornerProblem, lockupProblem, schemeProblem, schemesMonth, squeezeOptions, squeezeProblem, treasuryManProblem,
} from './schemes';
import { barredReason, committeeHears, cornerable, shortProblem, startRailCorner, streetMonth } from './street';
import { railShortProblem } from './railShort';
import { marginBuy } from './margin';
import { exchangeOf } from './exchange';
import { darkArtProblem, reckoning } from './darkArts';
import { Rng } from '../rng';

const fresh = (): RailGameState => {
  const g = structuredClone(newRailGame(trunkLines1865.id, 9, { baron: 'vanderbilt' }));
  g.cash = 5_000_000;
  return g;
};
const prices = (g: RailGameState) => JSON.stringify([Object.values(g.companies).map((c) => c.price), exchangeOf(g).prices]);

describe('the Governing Committee', () => {
  it('suspends you, then expels you, for wash sales', () => {
    const g = fresh();
    let tries = 0;
    while (!g.exchangeBan && tries++ < 50) {
      g.month = (g.month % 12) + 1;
      committeeHears(g, g.news, 'wash sales in Erie');
    }
    expect(g.exchangeBan?.strikes).toBe(1);
    expect(g.exchangeBan?.expelled).toBeUndefined();
    expect(g.exchangeBan?.months).toBe(6);
    while (g.exchangeBan!.strikes < 2 && tries++ < 100) {
      g.month = (g.month % 12) + 1;
      committeeHears(g, g.news, 'wash sales in Erie');
    }
    expect(g.exchangeBan?.expelled).toBe(true);
    expect(g.exchangeBan?.months).toBe(36);
  });

  it('bars short sales, margin and schemes while you are out', () => {
    const g = fresh();
    g.exchangeBan = { months: 3, strikes: 1 };
    const why = barredReason(g)!;
    expect(why).toMatch(/suspended/);
    expect(shortProblem(g, 'western-union', 1)).toBe(why);
    expect(railShortProblem(g, 'erie', 100)).toBe(why);
    expect(marginBuy(g, 'erie', 10_000)).toMatch(/suspended/);
    expect(schemeProblem(g, 'wash', 'exchange', 'western-union')).toBe(why);
    expect(cornerProblem(g, 'exchange', 'gold')).toBe(why);
    expect(lockupProblem(g, 500_000)).toBe(why);
  });

  it('lets you back in when the months run out', () => {
    let g = fresh();
    g.exchangeBan = { months: 1, strikes: 1 };
    g = structuredClone(g);
    streetMonth(g, g.news);
    expect(barredReason(g)).toBeNull();
    expect(g.exchangeBan?.strikes).toBe(1);
  });
});

describe('the rate squeeze', () => {
  const road = (g: RailGameState) => {
    g.companies['michigan-southern']!.controller = 'player';
    return 'michigan-southern';
  };

  it('offers the staples the road carries', () => {
    const g = fresh();
    const id = road(g);
    const grain = squeezeOptions(g, id).find((o) => o.freight === 'grain');
    expect(grain?.staples).toContain('wheat');
    expect(grain!.earnings).toBeGreaterThan(0);
    expect(squeezeOptions(g, 'erie')).toEqual([]);
  });

  it('a squeeze raises the staple month by month and costs the road', () => {
    let g = fresh();
    const id = road(g);
    const before = prices(g);
    g = railStep(g, { type: 'startSqueeze', kind: 'squeeze', railroad: id, freight: 'grain', asset: 'wheat' });
    expect(g.schemes?.[0]?.kind).toBe('squeeze');
    expect(squeezeProblem(g, 'flood', id, 'grain', 'corn')).toMatch(/already/);
    // Nothing moves until the month does: no flip while the clock stands still.
    expect(prices(g)).toBe(before);
    const wheat = exchangeOf(g).prices.wheat!;
    const treasury = g.companies[id]!.treasury;
    schemesMonth(g, g.news, new Rng(1));
    expect(exchangeOf(g).prices.wheat!).toBeGreaterThan(wheat);
    expect(g.companies[id]!.treasury).toBeLessThan(treasury);
  });

  it('a flood knocks the staple down', () => {
    let g = fresh();
    const id = road(g);
    g = railStep(g, { type: 'startSqueeze', kind: 'flood', railroad: id, freight: 'grain', asset: 'corn' });
    const corn = exchangeOf(g).prices.corn!;
    schemesMonth(g, g.news, new Rng(1));
    expect(exchangeOf(g).prices.corn!).toBeLessThan(corn);
  });

  it('needs a road you run', () => {
    const g = fresh();
    expect(squeezeProblem(g, 'squeeze', 'michigan-southern', 'grain', 'wheat')).toMatch(/run the road/);
  });
});

describe('locking up greenbacks', () => {
  it('takes the money, keeps it in your fortune, knocks the market down and gives it back', () => {
    let g = fresh();
    const worth = railNetWorth(g);
    const before = prices(g);
    g = railStep(g, { type: 'lockUp', stake: 1_000_000 });
    expect(g.cash).toBe(4_000_000);
    expect(prices(g)).toBe(before);
    expect(Math.abs(railNetWorth(g) - worth)).toBeLessThan(1);
    const erie = g.companies.erie!.price;
    let months = 0;
    while (g.schemes?.length && months++ < 5) schemesMonth(g, g.news, new Rng(1));
    expect(g.schemes ?? []).toEqual([]);
    expect(g.companies.erie!.price).toBeLessThan(erie);
    // The stake comes back, less the interest.
    expect(g.cash).toBeGreaterThan(4_950_000);
    expect(g.cash).toBeLessThan(5_000_000);
  });

  it('wants a quarter of a million at least', () => {
    expect(lockupProblem(fresh(), 100_000)).toMatch(/at least/);
  });
});

describe('a corner on your own road', () => {
  it('a baron corners your road, and you print into it', () => {
    let g = fresh();
    expect(cornerable(g)).toContain('hudson-river');
    expect(darkArtProblem(g, { type: 'breakCorner', railroad: 'hudson-river' })).toMatch(/Nobody/);
    startRailCorner(g, 'drew', 'hudson-river', g.news);
    expect(g.news.at(-1)!.pop).toBe('cornered');
    const c0 = structuredClone(g.companies['hudson-river']!);
    streetMonth(g, g.news);
    const c1 = g.companies['hudson-river']!;
    expect(c1.price).toBeGreaterThan(c0.price);
    expect(c1.stakes.drew ?? 0).toBeGreaterThan(c0.stakes.drew ?? 0);
    g = railStep(g, { type: 'breakCorner', railroad: 'hudson-river' });
    const c2 = g.companies['hudson-river']!;
    expect(g.railCorner).toBeUndefined();
    expect(c2.shares).toBeGreaterThan(c1.shares);
    expect(c2.treasury).toBeGreaterThan(c1.treasury);
    expect(c2.price).toBeLessThan(c1.price);
  });

  it('runs its course and settles if you leave it', () => {
    const g = fresh();
    startRailCorner(g, 'drew', 'harlem', g.news);
    for (let k = 0; k < 6 && g.railCorner; k++) streetMonth(g, g.news);
    expect(g.railCorner).toBeUndefined();
    expect(g.companies.harlem!.stakes.drew ?? 0).toBeGreaterThan(0);
  });

  it('a baron who runs a road prints into your corner on it', () => {
    const g = fresh();
    const c = g.companies.erie!;
    c.controller = 'drew';
    delete c.printedYear;
    g.holdings.erie = Math.round(c.shares * 0.5);
    expect(baronPress(g, 'rail', 'erie')?.id).toBe('drew');
    const with_ = cornerChance(g, 'rail', 'erie');
    c.printedYear = g.year;
    expect(baronPress(g, 'rail', 'erie')).toBeNull();
    expect(cornerChance(g, 'rail', 'erie')).toBeGreaterThan(with_);
  });
});

describe('a man at the Treasury', () => {
  it('makes a gold corner likelier', () => {
    let g = fresh();
    const odds = cornerChance(g, 'exchange', 'gold');
    g = railStep(g, { type: 'treasuryMan' });
    expect(g.treasuryMan).toBe(6);
    expect(g.cash).toBe(4_900_000);
    expect(cornerChance(g, 'exchange', 'gold')).toBeGreaterThan(odds);
    expect(treasuryManProblem(g)).toMatch(/already/);
  });
});

describe('enjoining a rival road\'s dividend', () => {
  it('knocks the price when the Street hears and stops the dividend', () => {
    let g = fresh();
    const id = Object.entries(g.companies).find(([, c]) => c.controller !== 'player' && c.dividend > 0)![0];
    const price = g.companies[id]!.price;
    g = railStep(g, { type: 'enjoinDividend', railroad: id });
    expect(g.companies[id]!.divEnjoined?.months).toBe(6);
    expect(g.companies[id]!.price).toBe(price);
    reckoning(g, new Rng(3), g.news);
    expect(g.companies[id]!.price).toBeLessThan(price);
    g.month = 6;
    closeHalf(g, g.news);
    expect(g.companies[id]!.dividend).toBe(0);
  });
});
