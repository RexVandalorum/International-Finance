import { describe, expect, it } from 'vitest';
import { getRailScenario, newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { usualCoupon } from './creditRule';
import { instrumentsOf } from './exchange';
import { foundingCostAt, kindOpen, WORKS_KINDS } from './industry';
import { NAMED } from './otherFirms';
import { GOODS, interestLevel, offMap, ordinaryPrice, PRICE_CEILING, PRICE_FLOOR, regionOf, trade } from './regionMarkets';
import { marketMapOf } from './scenarios/marketRegions';
import { validateGame } from './saveGame';
import { iceDates, iceNews, openShare, usualOpen } from './winter';
import { improvementsFor, standardPlant } from './worksPlant';

const MANIA = 'railway-mania-1844';
const INTEREST = 'railway-interest-1848';
const GERMANY = 'germany-1844';
const JAPAN = 'japan-1881';
const MAPS = [MANIA, INTEREST, GERMANY, JAPAN];
const opened = Object.fromEntries(MAPS.map((id) => [id, newRailGame(id, 7)]));

describe('regional markets in Britain, Germany and Japan', () => {
  it('name only towns and commodities the map has', () => {
    for (const id of MAPS) {
      const map = marketMapOf(id)!;
      const s = getRailScenario(id);
      const towns = new Set(s.cities.map((c) => c.id));
      const centers = map.centers.map((c) => c.id);
      const named = [...centers, ...Object.keys(map.iron), ...Object.keys(map.pits ?? {}), ...map.fields.flatMap((f) => f.towns), ...map.rivers.flatMap((r) => r.towns)];
      expect(named.filter((t) => !towns.has(t)), id).toEqual([]);
      const joined = [...(map.waters ?? []).flatMap((w) => w.centers), ...(map.coast ?? []), ...Object.keys(map.exports?.ports ?? {}), ...Object.values(map.exchange).map((x) => x.at)];
      expect(joined.filter((c) => !centers.includes(c)), id).toEqual([]);
      expect(Object.keys(map.exchange).filter((c) => !instrumentsOf({ scenarioId: id }).some((x) => x.id === c)), id).toEqual([]);
      expect(map.opens, id).toBe(s.startYear);
      for (const c of centers) expect(regionOf(opened[id]!, c), `${id} ${c}`).toBe(c);
    }
  });

  it('have companies of the country standing in towns it has', () => {
    const names = Object.fromEntries(MAPS.map((id) => [id, new Set(getRailScenario(id).cities.map((c) => c.name))]));
    for (const id of MAPS) expect(NAMED.filter((n) => n.maps?.includes(id) && names[id]!.has(n.town)).length, id).toBeGreaterThan(5);
    // Some towns are only on the longer British map.
    const nowhere = NAMED.filter((n) => n.maps?.some((id) => MAPS.includes(id)) && !n.maps.some((id) => names[id]?.has(n.town)));
    expect(nowhere.map((n) => `${n.name}, ${n.town}`)).toEqual([]);
  });

  it('open with prices that have room to move', () => {
    for (const id of MAPS) for (const good of GOODS) for (const [r, row] of Object.entries(opened[id]!.regionMarkets!.goods[good].rows)) {
      expect(row.fair, `${id} ${good} ${r}`).toBeGreaterThan(PRICE_FLOOR * 1.1);
      expect(row.fair, `${id} ${good} ${r}`).toBeLessThan(PRICE_CEILING * 0.95);
    }
  });

  it('keep every book to the ton, and save', () => {
    for (const id of MAPS) {
      let g: RailGameState = opened[id]!;
      for (let m = 0; m < 15; m++) {
        g = railStep(g, { type: 'endTurn' });
        for (const good of GOODS) for (const [r, x] of Object.entries(g.regionMarkets!.goods[good].rows)) {
          const left = x.opening + x.made + x.inward + x.landed - x.used - x.outward - x.exported;
          expect(Math.abs(left - x.stock), `${id} ${good} ${r} ${g.year}-${g.month}`).toBeLessThan(0.02);
          expect(x.used, `${id} ${good} ${r} ${g.year}-${g.month}`).toBeGreaterThanOrEqual(-0.001);
        }
      }
      expect(() => validateGame(structuredClone(g)), id).not.toThrow();
    }
  }, 120_000);

  it('sell coal for less on the coalfields than in the towns they supply', () => {
    const coal = (id: string, at: string) => opened[id]!.regionMarkets!.goods.coal.rows[at]!.price / ordinaryPrice(opened[id]!, 'coal');
    for (const [id, field, town] of [[INTEREST, 'cardiff', 'london'], [INTEREST, 'newcastle', 'london'], [GERMANY, 'dortmund', 'mannheim'], [JAPAN, 'jp-fukuoka', 'jp-osaka']] as const) {
      expect(coal(id, field), `${field} against ${town}`).toBeLessThan(coal(id, town));
    }
  });

  it('call what crosses the sea foreign, and what the Mississippi takes its own', () => {
    expect(offMap({ scenarioId: INTEREST }, 'grain', 'london').from).toBe('Landed from abroad');
    expect(offMap({ scenarioId: 'gateway-1847' }, 'grain', 'st-louis').toTip).toBe('Down the river to the South');
  });
});

describe('merchants who can call a load back', () => {
  const priceAt = (_: number, stock: number) => 10 / Math.max(0.1, stock);

  it('leave no market poorer than what it sent away would have fetched there', () => {
    // The far market has first call, until the near one turns out to lie between.
    const cost = [[0, 0.5, 2], [0.5, 0, 1.6], [2, 1.6, 0]];
    const stock = [30, 4, 1];
    const sent = trade(stock, cost, priceAt, 1, true);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      expect(sent[i]![j]!).toBeGreaterThanOrEqual(0);
      if (sent[i]![j]! > 0.01) expect(priceAt(j, stock[j]!) - priceAt(i, stock[i]!)).toBeGreaterThan(cost[i]![j]! - 0.05);
    }
    expect(stock.reduce((a, b) => a + b, 0)).toBeCloseTo(35, 1);
  });

  it('do nothing where no bargain is to be had', () => {
    const stock = [10, 10];
    expect(trade(stock, [[0, 1], [1, 0]], priceAt, 1, true)).toEqual([[0, 0], [0, 0]]);
    expect(stock).toEqual([10, 10]);
  });
});

describe('money and plant at home and abroad', () => {
  it('asks what each country\'s lenders asked', () => {
    const at = (scenarioId: string, year: number) => interestLevel({ scenarioId, year, month: 1 });
    expect(at('trunk-lines-1865', 1880)).toBe(1);
    expect(at(INTEREST, 1897)).toBeLessThan(0.5);
    expect(at(JAPAN, 1881)).toBeGreaterThan(1.3);
    expect(usualCoupon(at(INTEREST, 1890))).toBeLessThan(0.04);
    expect(usualCoupon(at(JAPAN, 1881))).toBeGreaterThan(usualCoupon(1));
    // Opening bonds of the roads you found follow the country too.
    expect(usualCoupon(at(GERMANY, 1844))).toBeLessThan(usualCoupon(1));
  });

  it('has improvements for every trade, by the country\'s own dates', () => {
    for (const id of MAPS) for (const k of WORKS_KINDS) if (kindOpen(k, id, 1890)) expect(improvementsFor(k, id).length, `${id} ${k}`).toBeGreaterThanOrEqual(1);
    const bessemer = (id: string) => improvementsFor('rollingmill', id).find((i) => i.id === 'bessemer')!.from[0];
    expect(bessemer(INTEREST)).toBeLessThan(bessemer('trunk-lines-1865'));
    expect(bessemer(JAPAN)).toBeGreaterThan(bessemer(GERMANY));
  });

  it('founds new works with what the whole trade has by then, and counts it in the price', () => {
    expect(standardPlant('furnace', 'trunk-lines-1865', 1890, 1)).toEqual([]);
    expect(standardPlant('furnace', INTEREST, 1849, 1)).toEqual([]);
    const late = standardPlant('furnace', INTEREST, 1905, 1);
    expect(late.length).toBeGreaterThan(0);
    const g = { ...opened[INTEREST]!, year: 1905 };
    const { network } = worldOf(g);
    expect(foundingCostAt(g, network, 'furnace', 'middlesbrough', late)).toBeGreaterThan(foundingCostAt(g, network, 'furnace', 'middlesbrough', []));
  });
});

describe('winter abroad', () => {
  it('never stops the boats in Britain, Japan or the South', () => {
    for (const id of [INTEREST, JAPAN, 'south-1865']) for (let month = 1; month <= 12; month++) {
      expect(usualOpen(id, month), id).toBe(1);
      expect(openShare({ scenarioId: id, seed: 3, year: 1880, month })).toBe(1);
      expect(iceNews({ scenarioId: id, seed: 3, year: 1880, month })).toBeNull();
    }
  });

  it('stops the barges on the German rivers for longer in a hard one', () => {
    const base = { scenarioId: GERMANY, seed: 3, year: 1880, month: 1 };
    const winters = Array.from({ length: 40 }, (_, i) => iceDates(base, 1850 + i)).sort((a, b) => a.severity - b.severity);
    expect(winters.at(-1)!.open - winters.at(-1)!.close).toBeGreaterThan(winters[0]!.open - winters[0]!.close);
    const shut = (year: number) => [12, 1, 2, 3].reduce((n, month) => n + 1 - openShare({ ...base, year: month === 12 ? year : year + 1, month }), 0);
    for (let y = 1850; y < 1890; y++) {
      const d = iceDates(base, y);
      expect(shut(y), `${y}`).toBeCloseTo(d.open + 12 - d.close, 1);
      const told = [12, 1, 2, 3].map((month) => iceNews({ ...base, year: month === 12 ? y : y + 1, month })).filter(Boolean).join(' ');
      expect(told, `${y}`).toContain('Elbe');
      expect(told).not.toMatch(/[:;]|Erie|Hudson/);
    }
  });
});
