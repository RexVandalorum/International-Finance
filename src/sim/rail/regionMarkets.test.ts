import { describe, expect, it } from 'vitest';
import { MONTH_STAGES, endTurn, type MonthStage } from './month';
import { newRailGame, RAIL_SCENARIOS, type RailGameState } from './railGame';
import { GOODS, marketsNow, openMarkets, ordinaryPrice, PRICE_CEILING, PRICE_FLOOR, regionMarketsMonth, regionOf, trade, type RegionMarkets } from './regionMarkets';
import { parseSave, stringifySave } from './saveGame';

const TRUNK = 'trunk-lines-1865';
const opening = (seed = 7) => newRailGame(TRUNK, seed);

/** Every region's books balance, and what one region sends another gets. */
function balanced(m: RegionMarkets) {
  for (const good of GOODS) {
    const { rows, trades } = m.goods[good];
    let sent = 0;
    let got = 0;
    for (const [id, r] of Object.entries(rows)) {
      expect(Math.abs(r.opening + r.made + r.inward + r.landed - r.used - r.outward - r.exported - r.stock), `${good} at ${id}`).toBeLessThan(0.01);
      for (const k of ['stock', 'made', 'used', 'inward', 'outward', 'exported', 'landed', 'short'] as const) expect(r[k]).toBeGreaterThanOrEqual(0);
      sent += r.outward;
      got += r.inward;
    }
    expect(Math.abs(sent - got)).toBeLessThan(0.01);
    expect(Math.abs(trades.reduce((s, t) => s + t[2], 0) - sent)).toBeLessThan(0.05);
  }
}

/** The ledger alone through some years, with towns growing and business rising and falling, without the rest of the game. */
function run(g: RailGameState, years: number, each: (g: RailGameState) => void) {
  for (let k = 0; k < years * 12; k++) {
    g.economy = 1 + 0.12 * Math.sin(k / 11);
    regionMarketsMonth(g);
    each(g);
    for (const id of Object.keys(g.cityGrowth!.index)) g.cityGrowth!.index[id]! *= 1.0025;
    if (++g.month > 12) { g.month = 1; g.year += 1; g.costLevel *= 0.98; }
  }
}

describe('the regional markets', () => {
  it('are kept only on maps with trade centers', () => {
    for (const s of RAIL_SCENARIOS) if (s.id !== TRUNK) expect(openMarkets({ scenarioId: s.id } as RailGameState)).toBeUndefined();
    expect(Object.keys(openMarkets(opening())!.goods.grain.rows)).toHaveLength(12);
  });

  it('put each town at the center nearest to it', () => {
    const g = opening();
    expect(regionOf(g, 'trenton')).toBe('philadelphia');
    expect(regionOf(g, 'peoria')).toBe('chicago');
    expect(regionOf(g, 'edge-kansas-city')).toBe('st-louis');
  });

  it.each([7, 99])('balance every month and keep sensible prices over fifteen years, seed %i', (seed) => {
    const g = opening(seed);
    const pinned: Record<string, number> = {};
    run(g, 15, () => {
      balanced(g.regionMarkets!);
      for (const good of GOODS) for (const [id, r] of Object.entries(g.regionMarkets!.goods[good].rows)) {
        const p = r.price / ordinaryPrice(g, good);
        expect(p).toBeGreaterThanOrEqual(PRICE_FLOOR - 0.01);
        expect(p).toBeLessThanOrEqual(PRICE_CEILING + 0.01);
        if (p < PRICE_FLOOR + 0.005 || p > PRICE_CEILING - 0.05) pinned[`${good} ${id}`] = (pinned[`${good} ${id}`] ?? 0) + 1;
      }
    });
    // No market sits at the end of its range for more than a few months of the fifteen years.
    for (const [k, n] of Object.entries(pinned)) expect(n, k).toBeLessThan(12);
    // Nor do the stores pile up without end: less than a year's output of anything is on hand.
    for (const good of GOODS) {
      const rows = Object.values(g.regionMarkets!.goods[good].rows);
      expect(rows.reduce((s, r) => s + r.stock, 0), good).toBeLessThan(12 * rows.reduce((s, r) => s + r.made, 0));
    }
    // Two years of prices are kept, no more.
    expect(g.regionMarkets!.goods.coal.history['new-york']).toHaveLength(24);
  });

  it('draw New York and Chicago apart when the ice shuts the lakes', () => {
    const g = opening();
    const gap: Record<number, number[]> = {};
    run(g, 5, () => {
      const r = g.regionMarkets!.goods.grain.rows;
      (gap[g.month] ??= []).push(r['new-york']!.price - r.chicago!.price);
    });
    const mean = (m: number) => gap[m]!.reduce((a, b) => a + b, 0) / gap[m]!.length;
    expect(mean(3)).toBeGreaterThan(mean(9) * 1.5);
  });

  it('answer a failed harvest with higher prices, and a slump with cheaper iron', () => {
    const usual = opening();
    const slump = structuredClone(usual);
    for (let k = 0; k < 12; k++) {
      usual.economy = 1;
      slump.economy = 0.8;
      regionMarketsMonth(usual);
      regionMarketsMonth(slump);
    }
    expect(slump.regionMarkets!.goods.iron.rows.pittsburgh!.price).toBeLessThan(usual.regionMarkets!.goods.iron.rows.pittsburgh!.price * 0.9);
    // Take most of the stores away, as a short crop would.
    const bare = structuredClone(usual);
    for (const r of Object.values(bare.regionMarkets!.goods.grain.rows)) r.stock *= 0.5;
    regionMarketsMonth(usual);
    regionMarketsMonth(bare);
    expect(bare.regionMarkets!.goods.grain.rows['new-york']!.price).toBeGreaterThan(usual.regionMarkets!.goods.grain.rows['new-york']!.price);
  });

  it('change nothing else in the game', () => {
    const at = MONTH_STAGES.findIndex((s) => s.name === 'regionMarkets');
    const stage = MONTH_STAGES[at] as { run: MonthStage['run'] };
    const play = () => {
      let g = opening(31);
      for (let k = 0; k < 6; k++) g = endTurn(g);
      return g;
    };
    const watched = play();
    const own = stage.run;
    let without: RailGameState;
    try {
      stage.run = () => {};
      without = play();
    } finally {
      stage.run = own;
    }
    expect(watched.regionMarkets).toBeDefined();
    expect(without.regionMarkets).toBeUndefined();
    const { regionMarkets: _, ...rest } = watched;
    expect(rest).toEqual(without);
  });

  it('come back from a save as they were, and open in a save that has none', () => {
    const g = endTurn(opening());
    expect(parseSave(stringifySave(g)).regionMarkets).toEqual(g.regionMarkets);
    const old = structuredClone(g);
    delete old.regionMarkets;
    const back = parseSave(stringifySave(old));
    expect(back.regionMarkets).toBeUndefined();
    expect(marketsNow(back)!.goods.iron.rows.pittsburgh!.price).toBeGreaterThan(0);
    // Looking at the opening ledger does not write it into the game.
    expect(back.regionMarkets).toBeUndefined();
  });
});

describe('the merchants', () => {
  const priceAt = (_: number, stock: number) => Math.min(100, 1000 / Math.max(1, stock));
  it('ship until the gap is the freight', () => {
    const stock = [100, 20];
    const sent = trade(stock, [[0, 5], [5, 0]], priceAt, 20);
    expect(stock[0]! + stock[1]!).toBeCloseTo(120, 2);
    expect(sent[0]![1]).toBeGreaterThan(0);
    expect(sent[1]![0]).toBe(0);
    expect(priceAt(1, stock[1]!) - priceAt(0, stock[0]!)).toBeCloseTo(5, 0);
  });
  it('leave goods at home when the freight eats the gain', () => {
    const stock = [100, 80];
    expect(trade(stock, [[0, 5], [5, 0]], priceAt, 20)[0]![1]).toBe(0);
    expect(stock).toEqual([100, 80]);
  });
});
