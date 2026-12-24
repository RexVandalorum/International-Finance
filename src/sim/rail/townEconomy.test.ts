import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { accessNow, growCities, growthParts, tradeMix } from './growth';
import { handsOf, PEOPLE_PER_HAND, planContext, planWorks, siteProblemFor } from './industry';
import { depositAt, resourcesMonth } from './resources';
import { buyOutPrice, capitalistsMonth, newcomers, rivalShipments } from './capitalists';
import { landIndex, lotsMonth, lotsWorth, LOT_FEE } from './townLots';
import { worthSnap } from './worthBook';
import { railroadsAt } from './network';

const TRUNK = 'trunk-lines-1865';

/** The cities' growth alone, month by month. */
function grow(s: RailGameState, months: number): void {
  for (let m = 0; m < months; m++) {
    s.month = (s.month % 12) + 1;
    if (s.month === 1) s.year++;
    growCities(s, []);
  }
}

/** Lay a line on the map at once, as if it had been built. */
function lay(s: RailGameState, railroad: string, from: string, to: string, miles: number): void {
  s.built = [...(s.built ?? []), { railroad, from, to, miles, opened: s.year }];
}

describe('reach to markets', () => {
  it('draws people to a town a new line brings nearer its markets, and starves one its road charges dear', () => {
    const s = newRailGame(TRUNK, 7);
    const before = growthParts(s, 'erie');
    expect(before.access).toBeCloseTo(1, 3);
    lay(s, 'pennsylvania', 'erie', 'pittsburgh', 128);
    const after = growthParts(s, 'erie');
    expect(after.access!).toBeGreaterThan(1.02);
    expect(after.railroads).toBeGreaterThan(before.railroads);

    const t = newRailGame(TRUNK, 7);
    const base = growthParts(t, 'cleveland');
    for (const r of railroadsAt(worldOf(t).network, 'cleveland')) t.companies[r.id]!.rateIndex *= 1.6;
    const dear = growthParts(t, 'cleveland');
    expect(dear.access!).toBeLessThan(0.97);
    expect(dear.total).toBeLessThan(base.total);
  });

  it('counts the drift of the times against no road', () => {
    const s = newRailGame(TRUNK, 7);
    const a = accessNow(s, 'chicago');
    s.year += 5;
    for (const c of Object.values(s.companies)) c.rateIndex *= Math.pow(0.97, 5);
    expect(accessNow(s, 'chicago')).toBeCloseTo(a, 3);
  });

  it('booms a town the railroad reaches for the first time, and measures its reach from then on', () => {
    const s = newRailGame(TRUNK, 7);
    expect(growthParts(s, 'ithaca').railroads).toBeLessThan(0);
    lay(s, 'erie', 'elmira', 'ithaca', 35);
    expect(growthParts(s, 'ithaca').railroads).toBeGreaterThan(0);
    s.month = 12;
    grow(s, 1);
    expect(s.cityGrowth!.access0!.ithaca).toBeGreaterThan(0);
  });
});

describe('works bring their hands', () => {
  it('fills a town with its works\' people over a year, and they leave when it shuts', () => {
    const s = newRailGame(TRUNK, 7);
    const plain = newRailGame(TRUNK, 7);
    const next = railStep(s, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    next.industries![0]!.building = 0;
    const hands = handsOf(next.industries![0]!);
    expect(hands).toBeGreaterThan(50);
    expect(growthParts(next, 'harrisburg').works).toBeGreaterThan(0);
    grow(next, 18);
    grow(plain, 18);
    const came = next.cityGrowth!.hands!.harrisburg!;
    expect(came).toBeGreaterThan(0.7 * hands * PEOPLE_PER_HAND);
    expect(came).toBeLessThanOrEqual(hands * PEOPLE_PER_HAND);
    expect(next.cityGrowth!.index.harrisburg!).toBeGreaterThan(plain.cityGrowth!.index.harrisburg!);
    // A works town sends more of its own manufactures.
    expect(tradeMix(next)!.harrisburg!.merchandise!).toBeGreaterThan(tradeMix(plain)!.harrisburg?.merchandise ?? 1);
    // Shut it, and the people drift away.
    next.industries![0]!.output = 'shut';
    grow(next, 24);
    expect(next.cityGrowth!.hands!.harrisburg ?? 0).toBeLessThan(came * 0.6);
  });
});

describe('strikes and prospecting', () => {
  it('keeps the same deposits under the same game', () => {
    const s = newRailGame(TRUNK, 1);
    const akron = worldOf(s).network.cities.get('akron')!;
    expect(depositAt(1, TRUNK, akron)).toBe('oil');
    expect(depositAt(1, TRUNK, akron)).toBe(depositAt(1, TRUNK, akron));
    // A town already known for its works has nothing new to find.
    expect(depositAt(1, TRUNK, worldOf(s).network.cities.get('harrisburg')!)).toBeNull();
  });

  it('lets your party find oil and keep it secret until word gets out', () => {
    let g = newRailGame(TRUNK, 1);
    const cash = g.cash;
    g = railStep(g, { type: 'survey', city: 'akron' });
    expect(g.cash).toBeLessThan(cash);
    expect(g.finds).toEqual([expect.objectContaining({ city: 'akron', industry: 'oil' })]);
    expect(g.finds![0]!.secretUntil).toBeDefined();
    // You may drill there; others do not know to.
    const { network } = worldOf(g);
    expect(siteProblemFor(g, network, 'oilwells', 'akron')).toBeNull();
    expect(siteProblemFor(g, network, 'oilwells', 'akron', false)).not.toBeNull();
    expect(network.cities.get('akron')!.industry).toBeUndefined();
    // Nobody looks twice.
    expect(railStep(g, { type: 'survey', city: 'akron' })).toBe(g);
    // Word gets out: the town is marked for its oil, and the rush begins.
    g.finds![0]!.secretUntil = 0;
    const news: RailNews[] = [];
    resourcesMonth(g, new Rng(5), news);
    expect(g.finds![0]!.secretUntil).toBeUndefined();
    expect(worldOf(g).network.cities.get('akron')!.industry).toBe('oil');
    expect(g.cityGrowth!.rush!.akron).toBeGreaterThan(0);
    expect(growthParts(g, 'akron').rush).toBeGreaterThan(0);
    expect(news.some((n) => /Oil is struck at Akron/.test(n.text))).toBe(true);
  });

  it('finds nothing where there is nothing', () => {
    let g = newRailGame(TRUNK, 1);
    g = railStep(g, { type: 'survey', city: 'lansing' });
    expect(g.finds ?? []).toHaveLength(0);
    expect(g.surveyed).toContain('lansing');
    expect(g.news.some((n) => /nothing worth the working/.test(n.text))).toBe(true);
  });
});

describe('other men\'s works', () => {
  it('founds works where the railroad meets something worth working, ships their freight, and sells them to you', () => {
    const g = newRailGame(TRUNK, 3);
    g.economy = 1.1;
    for (let i = 0; i < 80 && !newcomers(g).length; i++) capitalistsMonth(g, new Rng(1000 + i), []);
    expect(newcomers(g).length).toBeGreaterThan(0);
    const r = newcomers(g)[0]!;
    const town = worldOf(g).network.cities.get(r.city)!;
    expect(railroadsAt(worldOf(g).network, r.city).length).toBeGreaterThan(0);
    expect(!!town.industry || !!town.hilly || !!town.west).toBe(true);
    r.building = 0;
    const ctx = planContext(g, worldOf(g));
    expect(planWorks(ctx, { ...r, output: 'full', wages: 'fair', shipping: 'cheapest' }).tons).toBeGreaterThan(0);
    expect(rivalShipments(g, worldOf(g)).length).toBeGreaterThan(0);
    // Their people come to the town too.
    grow(g, 6);
    expect(g.cityGrowth!.hands?.[r.city] ?? 0).toBeGreaterThan(0);
    // Buy them out.
    const price = buyOutPrice(r);
    const cash = g.cash;
    const after = railStep(g, { type: 'buyRivalWorks', id: r.id });
    expect(after.cash).toBe(cash - price);
    expect(after.rivalWorks!.some((x) => x.id === r.id)).toBe(false);
    expect(after.industries!.some((w) => w.city === r.city && w.kind === r.kind)).toBe(true);
  });
});

describe('town lots', () => {
  it('rise when the railroad comes, pay a ground rent, and count in your fortune', () => {
    let g = newRailGame(TRUNK, 7);
    const worth = railNetWorth(g);
    g = railStep(g, { type: 'buyLots', city: 'ithaca', amount: 10_000 });
    expect(g.lots).toHaveLength(1);
    expect(railNetWorth(g)).toBeCloseTo(worth - 10_000 * LOT_FEE * (2 - LOT_FEE), -1);
    const parts = worthSnap(g).parts;
    expect(Object.values(parts).reduce((s, v) => s + v!, 0)).toBeCloseTo(railNetWorth(g), 0);
    const before = lotsWorth(g);
    const land = landIndex(g, 'ithaca');
    lay(g, 'erie', 'elmira', 'ithaca', 35);
    expect(landIndex(g, 'ithaca')).toBeGreaterThan(land * 1.3);
    const news: RailNews[] = [];
    const cash = g.cash;
    lotsMonth(g, news);
    expect(g.cash).toBeGreaterThan(cash);
    expect(news.some((n) => /railroad reaches Ithaca/.test(n.text))).toBe(true);
    expect(lotsWorth(g)).toBeGreaterThan(before * 1.3);
    // Too much of one town is refused.
    expect(railStep(g, { type: 'buyLots', city: 'ithaca', amount: 900_000 })).toBe(g);
    const sold = railStep(g, { type: 'sellLots', city: 'ithaca' });
    expect(sold.lots ?? []).toHaveLength(0);
    expect(sold.cash).toBe(g.cash + lotsWorth(g));
  });
});
