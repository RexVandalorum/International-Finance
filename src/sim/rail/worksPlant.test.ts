import { describe, expect, it, vi } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { capacityOf, expandCost, foundingCostAt, improveCost, improveProblem, industryMonth, planContext, planWorks, worksLabel, type Works, type WorksKind } from './industry';
import { capitalistsMonth, rivalWorksOf } from './capitalists';
import { behindTrade, effectWords, improvementOf, improvementsFor, isOut, midLabel, ownersPlant, plantPrice, withPlant } from './worksPlant';
import { choicesFor, managerPick, managersMonth, weigh } from './worksAdvice';
import { validateGame } from './saveGame';
import { Rng } from '../rng';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const TRUNK = 'trunk-lines-1865';
const KINDS: WorksKind[] = ['colliery', 'furnace', 'sawmill', 'oilwells', 'saltworks', 'quarry', 'stockfarm', 'farm', 'flourmill', 'packing', 'rollingmill', 'refinery', 'textile', 'distillery', 'wharves'];

const OPENING = newRailGame(TRUNK, 5);

/** A trunk-line game in a given month with one works of yours, cash to spare. */
function withWorks(kind: WorksKind, city: string, year = 1868, more: Partial<Works> = {}): RailGameState {
  const s = structuredClone(OPENING);
  s.year = year;
  s.month = 3;
  s.cash = 5_000_000;
  s.industries = [{
    id: 1, kind, city, name: 'Test Works', size: 0, building: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1,
    invested: foundingCostAt(s, worldOf(s).network, kind, city), founded: [1865, 1], books: [], paid: 0, ...more,
  }];
  s.nextWorks = 2;
  return s;
}
const month = (s: RailGameState) => industryMonth(s, worldOf(s), new Rng(1), s.news);

describe('works plant', () => {
  it('gives every kind some improvements where there are regional markets, and none elsewhere', () => {
    for (const k of KINDS) {
      const n = improvementsFor(k, TRUNK).length;
      expect(n, k).toBeGreaterThanOrEqual(2);
      expect(improvementsFor(k, PLAIN), k).toEqual([]);
    }
    expect(plantPrice('rollingmill', PLAIN, undefined, 1880, 1)).toBe(1);
  });

  it('writes its effects without colons or semicolons', () => {
    for (const k of KINDS) for (const i of improvementsFor(k, TRUNK)) for (const t of [i.label, i.blurb, midLabel(i), ...effectWords(i)]) expect(t).not.toMatch(/[:;]/);
  });

  it('buys, fits and works an improvement', () => {
    let s = withWorks('furnace', 'pittsburgh', 1873);
    const net = worldOf(s).network;
    const i = improvementOf('furnace', 'blowing', 'trunk-lines-1865')!;
    const cost = improveCost(s, net, s.industries![0]!, i);
    const cash = s.cash;
    const before = capacityOf(s.industries![0]!);
    const put = s.industries![0]!.invested;
    s = structuredClone(railStep(s, { type: 'improveWorks', id: 1, item: 'blowing' }));
    expect(s.cash).toBe(cash - cost);
    expect(s.industries![0]!.invested).toBe(put + cost);
    expect(improveProblem(s, 1, 'gas', net)).toMatch(/One improvement/);
    for (let m = 0; m < i.months; m++) {
      expect(s.industries![0]!.plant ?? []).not.toContain('blowing');
      month(s);
    }
    expect(s.industries![0]!.plant).toEqual(['blowing']);
    expect(s.industries![0]!.fitting).toBeUndefined();
    s.industries![0]!.morale = 0.6;
    expect(capacityOf(s.industries![0]!) / before).toBeCloseTo(1.16, 5);
    expect(improveProblem(s, 1, 'blowing', net)).toMatch(/already/);
    expect(s.news.some((n) => n.text.includes('heavy blowing engines'))).toBe(true);
  });

  it('refuses what is not out yet, what you cannot pay for, and what is not of its trade', () => {
    const s = withWorks('rollingmill', 'pittsburgh', 1866);
    const net = worldOf(s).network;
    expect(improveProblem(s, 1, 'bessemer', net)).toMatch(/not to be had/);
    expect(improveProblem(s, 1, 'purifier', net)).toBeTruthy();
    s.cash = 100;
    expect(improveProblem(s, 1, 'threehigh', net)).toMatch(/cash/);
    expect(railStep(s, { type: 'improveWorks', id: 1, item: 'threehigh' })).toBe(s);
  });

  it('makes steel only with converters, and iron earns what it did before', () => {
    const s = withWorks('rollingmill', 'pittsburgh', 1867);
    s.month = 1;
    const w = s.industries![0]!;
    expect(worksLabel('rollingmill', 1870, TRUNK)).toBe('Rolling mill');
    expect(worksLabel('rollingmill', 1870, TRUNK, ['bessemer'])).toBe('Bessemer steel works');
    expect(worksLabel('rollingmill', 1870, PLAIN)).toBe('Bessemer steel works');
    const ctx = planContext(s, worldOf(s));
    const iron = planWorks(ctx, w);
    const steel = planWorks(ctx, { ...w, plant: ['bessemer'] });
    expect(steel.price / iron.price).toBeGreaterThan(1.24);
    // The day before steel, the same mill fetched the same price.
    const eve = planWorks({ ...ctx, year: 1866, month: 12 }, w);
    expect(iron.price / eve.price).toBeGreaterThan(0.97);
    expect(iron.price / eve.price).toBeLessThan(1.001);
  });

  it('lets old plant fall behind little by little, and never a works that keeps up', () => {
    const all = improvementsFor('flourmill', TRUNK).map((i) => i.id);
    const lost = [1865, 1867, 1870, 1874, 1880].map((y) => behindTrade('flourmill', TRUNK, undefined, y, 1));
    expect(lost[0]).toBe(0);
    for (let k = 1; k < lost.length; k++) expect(lost[k]!).toBeGreaterThan(lost[k - 1]!);
    expect(lost.at(-1)!).toBeLessThan(0.1);
    expect(behindTrade('flourmill', TRUNK, all, 1880, 1)).toBe(0);
  });

  it('uses less of its stuff for a ton, from the market or from a works of yours', () => {
    const s = withWorks('furnace', 'pittsburgh', 1876);
    s.industries!.push({ ...s.industries![0]!, id: 2, kind: 'colliery', name: 'Test Pit' });
    s.industries![0]!.supply = 'own';
    const coal = () => {
      const p = planWorks(planContext(s, worldOf(s)), s.industries![0]!);
      return p.suppliers.reduce((t, x) => t + (x.tons ?? 0), 0) / p.tons;
    };
    const plain = coal();
    s.industries![0]!.plant = ['stoves', 'gas'];
    expect(coal() / plain).toBeCloseTo(0.8 * 0.84, 2);
  });

  it('pays for itself in 3 to 10 years at a fair site', () => {
    for (const [kind, city] of [['furnace', 'harrisburg'], ['rollingmill', 'pittsburgh'], ['textile', 'bridgeport'], ['packing', 'chicago'], ['distillery', 'troy']] as [WorksKind, string][]) {
      const s = withWorks(kind, city, 1869);
      for (const c of choicesFor(s, s.industries![0]!)) {
        expect(c.years, `${kind} ${c.item.id}`).toBeGreaterThan(3);
        expect(c.years, `${kind} ${c.item.id}`).toBeLessThan(10);
      }
    }
  });

  it('prices an improvement by the size of the works, and new plant with the improvements in it', () => {
    const s = withWorks('textile', 'bridgeport', 1870);
    const net = worldOf(s).network;
    const w = s.industries![0]!;
    const ring = improvementOf('textile', 'ring', 'trunk-lines-1865')!;
    expect(improveCost(s, net, { ...w, size: 2 }, ring) / improveCost(s, net, w, ring)).toBeCloseTo(1 + 3.8 * 0.9, 1);
    expect(expandCost(s, { ...w, plant: ['ring'] }, net)!).toBeGreaterThan(expandCost(s, w, net)!);
  });

  it('brings the manager to ask once, for the one that pays soonest', () => {
    const s = withWorks('furnace', 'harrisburg', 1873);
    s.month = 1;
    const w = s.industries![0]!;
    managersMonth(s, s.news);
    expect(w.asked).toBeUndefined();
    w.officers = { manager: { name: 'Amos Pell', skill: 0.6, temper: 'plain', salary: 2000, hired: 1870 } as never };
    const choices = choicesFor(s, w);
    const pick = managerPick(w, choices)!;
    expect(pick.years).toBe(Math.min(...choices.map((c) => c.years ?? Infinity)));
    s.news = [];
    managersMonth(s, s.news);
    expect(w.asked).toEqual([pick.item.id]);
    expect(s.news.filter((n) => n.text.includes('Amos Pell'))).toHaveLength(1);
    managersMonth(s, s.news);
    managersMonth(s, s.news);
    s.month = 8;
    managersMonth(s, s.news);
    expect(s.news.filter((n) => n.text.includes('Amos Pell'))).toHaveLength(2);
    expect(new Set(w.asked).size).toBe(w.asked!.length);
  });

  it('adds what weigh says it will', () => {
    const s = withWorks('textile', 'bridgeport', 1870);
    const w = s.industries![0]!;
    const c = weigh(s, w, improvementOf('textile', 'ring', 'trunk-lines-1865')!);
    expect(c.gain).toBeGreaterThan(0);
    expect(c.years).toBeCloseTo(c.cost / c.gain, 6);
  });

  it('has other owners buy it too, each in his own time and at his own cost', () => {
    const early = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((o) => ownersPlant('rollingmill', TRUNK, o, 1870, 1).includes('bessemer'));
    expect(new Set(early).size).toBe(2);
    expect(ownersPlant('rollingmill', TRUNK, 'a', 1876, 1)).toContain('bessemer');
    const s = withWorks('quarry', 'altoona', 1877);
    s.industries = [];
    s.rivalWorks = [{ id: 1, kind: 'rollingmill', city: 'pittsburgh', name: 'Old Mill', owner: 'Pittsburgh men', size: 0, building: 0, yield: 1, invested: 250_000, founded: [1865, 1], earn: 4000 }];
    capitalistsMonth(s, new Rng(3), s.news);
    const r = rivalWorksOf(s)[0]!;
    expect(r.plant).toHaveLength(1);
    expect(r.invested).toBeGreaterThan(250_000);
  });

  it('keeps plant in a save, and reads one without it', () => {
    const s = withWorks('furnace', 'pittsburgh', 1870, { plant: ['gas'], fitting: { item: 'stoves', months: 2 }, asked: ['gas'] });
    expect(() => validateGame(JSON.parse(JSON.stringify(s)))).not.toThrow();
    expect(() => validateGame(JSON.parse(JSON.stringify(withWorks('furnace', 'pittsburgh'))))).not.toThrow();
  });

  it('gives works in an older save the plant their trade has by now, steel and all', () => {
    const s = withWorks('rollingmill', 'pittsburgh', 1874);
    delete s.industries![0]!.plant;
    const read = withPlant(s);
    expect(read.industries![0]!.plant).toContain('bessemer');
    expect(s.industries![0]!.plant).toBeUndefined();
    // Once given, it stays as it is.
    expect(withPlant(read)).toBe(read);
    const plain = withWorks('rollingmill', 'pittsburgh', 1874, { plant: [] });
    expect(withPlant(plain)).toBe(plain);
    const other = structuredClone(newRailGame(PLAIN, 5));
    expect(withPlant(other)).toBe(other);
  });

  it('is out from its month on', () => {
    const i = improvementOf('furnace', 'stoves', 'trunk-lines-1865')!;
    expect(isOut(i, 1875, 5)).toBe(false);
    expect(isOut(i, 1875, 6)).toBe(true);
  });
});
