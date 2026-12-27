import { describe, expect, it, vi } from 'vitest';
import { setCrossing } from './bridges';
import { HIRED_BOATS, JAM, trackLimits } from './bulkFreight';
import { cropOf } from './cycle';
import { endTurn } from './month';
import { densityKey, operateMonth, type MonthTraffic, type OperateInput } from './operations';
import { monthBudgets, monthInput, newRailGame, plantOf, worldOf, type RailGameState } from './railGame';
import { lanePulls, readyMarkets, regionMarketsMonth } from './regionMarkets';
import { parseSave, stringifySave } from './saveGame';
import { FREIGHTS } from './traffic';
import type { Freight } from './types';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const opening = (seed = 7) => newRailGame('trunk-lines-1865', seed);
const calm = Object.fromEntries(FREIGHTS.map((f) => [f, 1])) as Record<Freight, number>;

/** What a month of operations would be given, with no wobble in trade. */
function inputOf(g: RailGameState): OperateInput & { bulk: NonNullable<OperateInput['bulk']> } {
  const world = worldOf(g);
  const plants = Object.fromEntries(Object.keys(g.companies).map((id) => [id, plantOf(g, id, world)]));
  const input = monthInput(g, world, plants, monthBudgets(g, world), calm);
  return { ...input, bulk: input.bulk! };
}
const grainOf = (t: MonthTraffic, id: string) => t.bulk!.roads[id]?.grain ?? [0, 0, 0];
/** Tons wanted over every lane, and tons left waiting. */
const lanes = (t: MonthTraffic, f: Freight) => Object.values(t.bulk!.lanes[f] ?? {}).reduce((s, [w, l]) => [s[0]! + w, s[1]! + l], [0, 0]) as [number, number];
const TOLEDO = densityKey('michigan-southern', 'toledo', 'south-bend');

describe('grain and coal on the track', () => {
  it('are all carried while there is room, and earn what they would have without the markets', () => {
    const input = inputOf(opening());
    input.bulk.pull = () => 1;
    const { bulk, ...plain } = input;
    const loose = operateMonth({ ...input, bulk: { ...bulk, limit: {} } });
    const old = operateMonth(plain);
    expect(old.bulk).toBeUndefined();
    expect(lanes(loose, 'grain')[1]).toBeCloseTo(0, 6);
    for (const [id, r] of Object.entries(old.results)) {
      expect(loose.results[id]!.gross, id).toBeCloseTo(r.gross, 4);
      expect(loose.results[id]!.tonMiles, id).toBeCloseTo(r.tonMiles, 2);
      const [wanted, carried, turned] = grainOf(loose, id);
      expect(carried).toBeCloseTo(wanted, 4);
      expect(turned).toBeCloseTo(0, 6);
    }
  });

  it('go round a lost bridge by other roads, and what is left waits', () => {
    const g = opening();
    g.month = 1;
    const input = inputOf(g);
    const usual = operateMonth(input);
    const cut = operateMonth({ ...input, bulk: { ...input.bulk, broken: { [TOLEDO]: HIRED_BOATS } } });
    expect(grainOf(cut, 'michigan-southern')[0]).toBeCloseTo(grainOf(usual, 'michigan-southern')[0], 4);
    expect(grainOf(cut, 'michigan-southern')[1]).toBeLessThan(grainOf(usual, 'michigan-southern')[1] * 0.75);
    expect(grainOf(cut, 'michigan-southern')[2]).toBeGreaterThan(0);
    // The roads that run beside it take most of what it lost.
    const beside = ['michigan-central', 'fort-wayne', 'great-western-canada', 'grand-trunk'];
    const gained = beside.reduce((s, id) => s + grainOf(cut, id)[1] - grainOf(usual, id)[1], 0);
    expect(gained).toBeGreaterThan(0);
    expect(cut.results['michigan-southern']!.revenue.grain).toBeLessThan(usual.results['michigan-southern']!.revenue.grain);
    const [wanted, left] = lanes(cut, 'grain');
    expect(wanted).toBeCloseTo(lanes(usual, 'grain')[0], 4);
    expect(left).toBeLessThan(wanted * 0.05);
  });

  it('take to the boats in summer, and wait in winter, when no road has room', () => {
    const waits = (month: number) => {
      const g = opening();
      g.month = month;
      const input = inputOf(g);
      const limit = Object.fromEntries(Object.keys(input.bulk.limit).map((k) => [k, 0]));
      const [wanted, left] = lanes(operateMonth({ ...input, bulk: { ...input.bulk, limit } }), 'grain');
      return left / wanted;
    };
    expect(waits(1)).toBeCloseTo(1, 6);
    // Only towns on the same water can send by it, and the boats already have most of their trade.
    expect(waits(7)).toBeLessThan(0.95);
  });

  it('never load a division past its limit', () => {
    const g = opening();
    g.month = 11;
    const input = inputOf(g);
    input.bulk.pull = () => 4;
    const plants = (id: string) => plantOf(g, id).capacity;
    const rest = operateMonth({ ...input, bulk: { ...input.bulk, pull: () => 0 } });
    const full = operateMonth(input);
    for (const [k, most] of Object.entries(trackLimits(worldOf(g).scenario.railroads, plants))) expect(full.density[k] ?? 0, k).toBeLessThanOrEqual(Math.max(most, rest.density[k] ?? 0) + 0.01);
    expect(JAM).toBeGreaterThan(1);
    const [wanted, left] = lanes(full, 'grain');
    expect(left).toBeGreaterThan(0);
    // Every ton first offered to a road was carried by it, or turned away by it.
    for (const id of Object.keys(full.results)) {
      const [w, c, t] = grainOf(full, id);
      expect(c).toBeGreaterThanOrEqual(w - t - 0.01);
    }
    expect(left).toBeLessThan(wanted);
  });

  it('go to other roads when the men are out, and the struck road earns only on what it moved', () => {
    const g = opening();
    g.month = 1;
    const usual = operateMonth(inputOf(g));
    g.companies['michigan-southern']!.strike = 2;
    const struck = operateMonth(inputOf(g));
    const [, before] = grainOf(usual, 'michigan-southern');
    const [, after] = grainOf(struck, 'michigan-southern');
    expect(after / before).toBeGreaterThan(0.25);
    expect(after / before).toBeLessThan(0.45);
    expect(struck.results['michigan-southern']!.revenue.grain / usual.results['michigan-southern']!.revenue.grain).toBeCloseTo(after / before, 1);
    expect(grainOf(struck, 'michigan-central')[1]).toBeGreaterThan(grainOf(usual, 'michigan-central')[1]);
  });

  it('lose a road with a bridge down only the tons that went another way', () => {
    const g = opening();
    setCrossing(g, { railroad: 'jeffersonville', from: 'indianapolis', to: 'louisville', river: 'Ohio River', type: 'wood', built: 1865, out: { damage: 1, cause: 'flood', turn: 0 } });
    const input = inputOf(g);
    expect(input.bulk.broken[densityKey('jeffersonville', 'indianapolis', 'louisville')]).toBe(HIRED_BOATS);
    expect(input.service!.jeffersonville! * input.boost!.jeffersonville!.grain!).toBeCloseTo(inputOf(opening()).service!.jeffersonville!, 6);
  });
});

describe('the pull of the markets', () => {
  const lane = (g: RailGameState, f: 'grain' | 'coal', k: string) => lanePulls(g)[f]![k]!;

  it('leaves an ordinary month as it was, and does not touch the game', () => {
    const g = opening();
    g.month = 5;
    const before = structuredClone(g);
    const pulls = lanePulls(g);
    expect(g).toEqual(before);
    for (const good of ['grain', 'coal'] as const) {
      const all = Object.values(pulls[good]!);
      expect(all).toHaveLength(144);
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      expect(mean).toBeGreaterThan(0.85);
      expect(mean).toBeLessThan(1.2);
    }
    expect(inputOf(newRailGame('trunk-lines-1865', 3)).bulk).toBeDefined();
    const other = newRailGame(PLAIN, 3);
    const world = worldOf(other);
    const plants = Object.fromEntries(Object.keys(other.companies).map((id) => [id, plantOf(other, id, world)]));
    expect(monthInput(other, world, plants, monthBudgets(other, world), calm).bulk).toBeUndefined();
  });

  it('sends more from a full region, more to a bare one, and more at a lower rate', () => {
    const g = opening();
    readyMarkets(g);
    const k = 'chicago>new-york';
    const usual = lane(g, 'grain', k);
    const glut = structuredClone(g);
    glut.regionMarkets!.goods.grain.rows.chicago!.stock *= 1.6;
    expect(lane(glut, 'grain', k)).toBeGreaterThan(usual * 1.03);
    const bare = structuredClone(g);
    bare.regionMarkets!.goods.grain.rows['new-york']!.stock *= 0.6;
    expect(lane(bare, 'grain', k)).toBeGreaterThan(usual * 1.03);
    const cheap = structuredClone(g);
    for (const c of Object.values(cheap.companies)) c.rateIndex *= 0.7;
    expect(lane(cheap, 'grain', k)).toBeGreaterThan(usual * 1.05);
  });

  it('sends a good crop over the roads, and less of a poor one', () => {
    // The same November with the best and the worst crops of some years' chances: only the seed's weather differs.
    const g = opening();
    g.month = 11;
    readyMarkets(g);
    const seeds = Array.from({ length: 40 }, (_, i) => i + 1).sort((a, b) => cropOf(a, g.year) - cropOf(b, g.year));
    const tons = (seed: number) => {
      const t = operateMonth(inputOf({ ...structuredClone(g), seed }));
      return lanes(t, 'grain')[0];
    };
    const [worst, best] = [seeds[0]!, seeds[seeds.length - 1]!];
    expect(tons(best) / tons(worst)).toBeGreaterThan(1.1);
    expect(tons(best) / tons(worst)).toBeLessThan(cropOf(best, g.year) / cropOf(worst, g.year));
  });

  it('keeps freight that waited in the seller\'s stores, and raises the price where it was going', () => {
    const g = opening();
    g.month = 2;
    readyMarkets(g);
    const held = structuredClone(g);
    held.regionMarkets!.goods.grain.waiting = Object.fromEntries(['chicago', 'cleveland', 'buffalo', 'pittsburgh', 'cincinnati'].flatMap((a) => ['new-york', 'boston', 'philadelphia', 'baltimore'].map((b) => [`${a}>${b}`, 0.6])));
    regionMarketsMonth(g);
    regionMarketsMonth(held);
    const [a, b] = [g.regionMarkets!.goods.grain.rows, held.regionMarkets!.goods.grain.rows];
    expect(b['new-york']!.price).toBeGreaterThan(a['new-york']!.price);
    expect(Object.values(b).reduce((s, r) => s + (r.held ?? 0), 0)).toBeGreaterThan(0);
    for (const [id, r] of Object.entries(b)) {
      expect(Math.abs(r.opening + r.made + r.inward + r.landed - r.used - r.outward - r.exported - r.stock), id).toBeLessThan(0.01);
      expect(r.used, id).toBeGreaterThanOrEqual(0);
      expect(r.stock, id).toBeGreaterThanOrEqual(0);
    }
  });

  it('is learned by a save made before the railroads read the markets, and comes back from a save', () => {
    let g = endTurn(opening());
    expect(parseSave(stringifySave(g))).toEqual(g);
    expect(g.companies['ny-central']!.bulk!.grain![1]).toBeGreaterThan(0);
    for (const good of ['grain', 'coal'] as const) {
      const book = g.regionMarkets!.goods[good];
      delete book.usual;
      delete book.charge;
      delete book.waiting;
    }
    g = endTurn(parseSave(stringifySave(g)));
    expect(g.regionMarkets!.goods.grain.usual!.chicago!.send).toHaveLength(12);
  });
});
