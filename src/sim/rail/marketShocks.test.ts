import { describe, expect, it } from 'vitest';
import { trueValue, instrument } from './exchange';
import { coalStrikes, FLOOD_PASS, floodsNow, regionCrops, shockNews } from './marketShocks';
import { endTurn } from './month';
import { densityKey, operateMonth } from './operations';
import { monthBudgets, monthInput, newRailGame, operate, plantOf, RAIL_SCENARIOS, worldOf, type RailGameState } from './railGame';
import { harvestNews, harvestsNow, lanePulls, ordinaryPrice, regionalFactor, regionMarketsMonth, regionNotes } from './regionMarkets';
import { Rng } from '../rng';
import { parseSave, stringifySave } from './saveGame';
import { FREIGHTS } from './traffic';
import type { Freight } from './types';
import { iceDates, iceNews, openShare } from './winter';
import { marketMapOf } from './scenarios/marketRegions';

const TRUNK = 'trunk-lines-1865';
const opening = (seed = 7) => newRailGame(TRUNK, seed);
const at = (g: RailGameState, year: number, month: number) => Object.assign(structuredClone(g), { year, month });
const calm = Object.fromEntries(FREIGHTS.map((f) => [f, 1])) as Record<Freight, number>;
/** The seaports that live on western grain. */
const IMPORTERS = ['new-york', 'boston', 'philadelphia'];

describe('the regional harvests', () => {
  it('stray about the country\'s and add up to it', () => {
    const g = opening();
    const crops: number[] = [];
    for (let year = 1865; year < 1880; year++) {
      const now = harvestsNow(at(g, year, 10));
      const rows = Object.values(now);
      expect(rows.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1, 6);
      const ids = Object.keys(now);
      const country = 1.05;
      const drawn = regionCrops(at(g, year, 10), ids, rows.map((r) => r.share), country);
      expect(drawn.reduce((s, c, i) => s + c * rows[i]!.share, 0)).toBeCloseTo(country, 2);
      crops.push(now.chicago!.crop - now['st-louis']!.crop);
    }
    expect(Math.max(...crops)).toBeGreaterThan(0.1);
    expect(Math.min(...crops)).toBeLessThan(-0.1);
  });

  // The roadmap's own example: a short harvest in the West thins the grain on the roads that carry it and lifts prices where it is eaten.
  it('thin the grain trains and lift prices in the East when they fail', () => {
    const g = opening();
    // The same country and roads, under the shortest and the best crops of sixty seeds.
    const crop = (seed: number) => Object.values(harvestsNow({ ...at(g, 1866, 10), seed })).reduce((s, h) => s + h.crop * h.share, 0);
    const seeds = Array.from({ length: 60 }, (_, seed) => ({ seed, crop: crop(seed) })).sort((a, b) => a.crop - b.crop);
    const play = (seed: number) => {
      const s = { ...at(g, 1866, 9), seed };
      let grain = 0;
      let gross = 0;
      let road = 0;
      for (let k = 0; k < 8; k++) {
        operate(s, new Rng(1));
        for (const c of Object.values(s.companies)) { grain += c.results.at(-1)!.revenue.grain; gross += c.results.at(-1)!.gross; }
        road += s.companies['michigan-southern']!.results.at(-1)!.revenue.grain;
        regionMarketsMonth(s);
        if (++s.month > 12) { s.month = 1; s.year += 1; }
      }
      const rows = s.regionMarkets!.goods.grain.rows;
      return { grain, gross, road, price: IMPORTERS.reduce((t, id) => t + rows[id]!.price, 0) };
    };
    const mean = (rows: typeof seeds) => {
      const all = rows.map((r) => play(r.seed));
      return Object.fromEntries((['grain', 'gross', 'road', 'price'] as const).map((k) => [k, all.reduce((s, r) => s + r[k], 0) / all.length])) as ReturnType<typeof play>;
    };
    const poor = mean(seeds.slice(0, 3));
    const good = mean(seeds.slice(-3));
    expect(poor.grain).toBeLessThan(good.grain * 0.9);
    expect(poor.road).toBeLessThan(good.road * 0.95);
    expect(poor.price).toBeGreaterThan(good.price * 1.1);
    // It hurts the grain roads, and does not ruin them.
    expect(poor.gross).toBeGreaterThan(good.gross * 0.85);
  });

  it('are told in September when they are uneven, and marked on the page', () => {
    const g = opening();
    const news = Array.from({ length: 15 }, (_, k) => harvestNews(at(g, 1865 + k, 9))).flat();
    expect(news.length).toBeGreaterThan(3);
    expect(news.length).toBeLessThan(15);
    for (const n of news) expect(n.text).toMatch(/^The harvest is uneven\. The country around [A-Z][^:;]+\.$/);
    expect(harvestNews(at(g, 1866, 10))).toEqual([]);
    expect(Array.from({ length: 15 }, (_, k) => Object.values(regionNotes(at(g, 1865 + k, 10), 'grain'))).flat(2).some((n) => /crop/.test(n.label))).toBe(true);
  });
});

describe('the winters of the trunk lines', () => {
  it('follow the ice at Buffalo, late in 1875 and early in 1878', () => {
    const g = opening();
    expect(openShare(at(g, 1875, 4))).toBeLessThan(0.2);
    expect(openShare(at(g, 1878, 3))).toBeGreaterThan(0.8);
    for (let y = 1865; y <= 1880; y++) {
      expect(openShare(at(g, y, 1))).toBe(0);
      expect(openShare(at(g, y, 7))).toBe(1);
      expect(iceDates(g, y).close).toBeGreaterThan(11);
    }
    const told = Array.from({ length: 24 }, (_, k) => iceNews(at(g, 1874 + Math.floor(k / 12), (k % 12) + 1))).filter(Boolean);
    expect(told).toHaveLength(4);
  });

  it('pile grain up in Chicago and draw it down in New York', () => {
    const g = opening();
    const stock: Record<string, Record<number, number>> = { chicago: {}, 'new-york': {} };
    for (let k = 0; k < 24; k++) {
      regionMarketsMonth(g);
      if (k >= 10) for (const id in stock) stock[id]![g.month] = g.regionMarkets!.goods.grain.rows[id]!.stock;
      if (++g.month > 12) { g.month = 1; g.year += 1; }
    }
    expect(stock.chicago![2]).toBeGreaterThan(stock.chicago![10]! * 1.5);
    expect(stock['new-york']![2]).toBeLessThan(stock['new-york']![10]! * 0.8);
  });
});

describe('the miners\' strikes', () => {
  it('come when the record says, and by the dice off it', () => {
    const g = opening();
    const out = (y: number, m: number) => coalStrikes(at(g, y, m)).map((s) => s.field.id).filter((id) => ['schuylkill', 'lehigh', 'wyoming', 'lackawanna'].includes(id));
    expect(out(1875, 3)).toEqual(['schuylkill', 'lehigh', 'wyoming']);
    expect(out(1877, 9)).toEqual(['lackawanna']);
    expect(out(1872, 6)).toEqual([]);
    const loose = { ...g, sandbox: { history: false } } as RailGameState;
    let months = 0;
    for (let k = 0; k < 480; k++) months += coalStrikes(at(loose, 1865 + Math.floor(k / 12), (k % 12) + 1)).length;
    expect(months).toBeGreaterThan(5);
    expect(months).toBeLessThan(150);
  });

  it('cut the coal that is raised, thin the coal lanes and lift the price', () => {
    const g = opening();
    regionMarketsMonth(g);
    const quiet = at(g, 1873, 3);
    const struck = at(g, 1875, 3);
    // The same towns and the same roads, so only the strike differs.
    expect(lanePulls(struck).coal!['philadelphia>new-york']).toBeLessThan(lanePulls(quiet).coal!['philadelphia>new-york']! * 0.8);
    regionMarketsMonth(quiet);
    regionMarketsMonth(struck);
    const [a, b] = [quiet, struck].map((s) => s.regionMarkets!.goods.coal.rows.philadelphia!);
    expect(b!.made).toBeLessThan(a!.made * 0.7);
    expect(b!.price).toBeGreaterThan(a!.price);
    const strikes = regionNotes(at(g, 1875, 5), 'coal').philadelphia!.filter((n) => n.label === 'Strike');
    expect(strikes.map((n) => n.tip)).toEqual(['The miners of the Schuylkill, Lehigh and Wyoming Valley fields are out']);
  });

  it('are in the papers when the men go out and when they go back', () => {
    const g = opening();
    const text = (y: number, m: number) => shockNews(at(g, y, m)).map((n) => n.text).join(' ');
    expect(text(1875, 1)).toMatch(/miners of the Schuylkill and Lehigh fields go out/);
    expect(text(1875, 7)).toMatch(/miners of the Schuylkill, Lehigh and Wyoming Valley fields go back/);
    expect(text(1875, 5)).not.toMatch(/Schuylkill/);
    for (const s of RAIL_SCENARIOS) if (!marketMapOf(s.id)) {
      const o = { ...g, scenarioId: s.id };
      expect([shockNews(o), harvestNews(o), coalStrikes(o), floodsNow(o)].flat()).toEqual([]);
    }
  });
});

describe('the floods', () => {
  const trafficOf = (g: RailGameState) => {
    const world = worldOf(g);
    const plants = Object.fromEntries(Object.keys(g.companies).map((id) => [id, plantOf(g, id, world)]));
    const input = monthInput(g, world, plants, monthBudgets(g, world), calm);
    return { input, traffic: operateMonth(input) };
  };

  it('hold up the grain and coal beside the river, which is offered again the next month', () => {
    const wet = at(opening(), 1865, 3);
    expect(floodsNow(wet).map((r) => r.name)).toContain('Susquehanna River');
    const { input, traffic } = trafficOf(wet);
    const seg = worldOf(wet).scenario.railroads.find((r) => r.id === 'pennsylvania')!.segments.find((s) => s.from === 'harrisburg' || s.to === 'harrisburg')!;
    expect(input.bulk!.broken[densityKey('pennsylvania', seg.from, seg.to)]).toBe(FLOOD_PASS);
    const dry = operateMonth({ ...input, bulk: { ...input.bulk!, broken: {} } });
    expect(traffic.results.pennsylvania!.revenue.coal).toBeLessThan(dry.results.pennsylvania!.revenue.coal);

    operate(wet, new Rng(1));
    const { late } = wet.regionMarkets!.goods.coal;
    const lane = Object.entries(late!).sort((a, b) => b[1] - a[1])[0]![0];
    const next = at(wet, 1865, 4);
    const without = structuredClone(next);
    delete without.regionMarkets!.goods.coal.late;
    expect(lanePulls(next).coal![lane]!).toBeGreaterThan(lanePulls(without).coal![lane]!);
    // It comes back from a save, and goes when nothing is left behind.
    expect(parseSave(stringifySave(wet)).regionMarkets).toEqual(wet.regionMarkets);
  });
});

describe('the iron tariff and the Exchange', () => {
  it('let British iron in more cheaply once the duty is cut', () => {
    const war = opening();
    const cut = structuredClone(war);
    cut.tariff = 'reduced';
    for (const g of [war, cut]) for (let k = 0; k < 12; k++) { g.economy = 1.2; regionMarketsMonth(g); if (++g.month > 12) { g.month = 1; g.year += 1; } }
    const iron = (g: RailGameState) => g.regionMarkets!.goods.iron.rows['new-york']!;
    expect(iron(cut).price).toBeLessThan(iron(war).price);
  });

  it('move wheat, corn and pig iron with the markets, and nothing else', () => {
    const g = opening();
    regionMarketsMonth(g);
    const dear = structuredClone(g);
    dear.regionMarkets!.goods.grain.rows.chicago!.price *= 1.5;
    dear.regionMarkets!.goods.iron.rows.philadelphia!.price *= 1.5;
    for (const id of ['wheat', 'corn', 'pig-iron']) expect(trueValue(dear, instrument(id)!), id).toBeGreaterThan(trueValue(g, instrument(id)!) * 1.2);
    for (const id of ['oats', 'cotton', 'copper']) expect(trueValue(dear, instrument(id)!), id).toBe(trueValue(g, instrument(id)!));
    expect(regionalFactor(g, 'oats')).toBeUndefined();
  });

  it('do not make the seasons themselves a sure thing', () => {
    const g = opening();
    const months: number[][] = Array.from({ length: 12 }, () => []);
    for (let k = 0; k < 144; k++) {
      regionMarketsMonth(g);
      months[g.month - 1]!.push(regionalFactor(g, 'corn')!);
      if (++g.month > 12) { g.month = 1; g.year += 1; }
    }
    const mean = months.map((m) => m.reduce((a, b) => a + b, 0) / m.length);
    // The price at Chicago itself doubles between winter and summer.
    expect(Math.max(...mean) / Math.min(...mean)).toBeLessThan(1.15);
    expect(g.regionMarkets!.goods.grain.rows.chicago!.price).toBeLessThan(ordinaryPrice(g, 'grain') * 2);
  });

  it('open in a save made before the pits followed them', () => {
    const old = endTurn(opening());
    for (const book of Object.values(old.regionMarkets!.goods)) { delete book.norm; delete book.late; }
    const back = endTurn(parseSave(stringifySave(old)));
    expect(back.regionMarkets!.goods.iron.norm!.philadelphia).toHaveLength(12);
    expect(back.regionMarkets!.goods.iron.usual!.philadelphia!.send).toHaveLength(12);
  });
});
