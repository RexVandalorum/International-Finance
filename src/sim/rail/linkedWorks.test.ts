import { describe, expect, it, vi } from 'vitest';
import { FREIGHTS } from './traffic';
import { laneOf } from './carriage';
import { endTurn } from './month';
import { newRailGame, upgradeQuote, worldOf, type RailGameState } from './railGame';
import { PLAYER } from './control';
import { estimateYear, planContext, planWorks, type Works } from './industry';
import { railIndex, renewalPrice, trackPrice } from './railPrice';
import { buildPrice } from './prices';
import { countryIndex, marketsNow, regionNotes } from './regionMarkets';
import { packBook } from './packFigures';
import { parseSave, stringifySave } from './saveGame';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const months = (s: RailGameState, n: number) => { for (let i = 0; i < n; i++) s = endTurn(s); return s; };
const opened = months(newRailGame('trunk-lines-1865', 7), 2);
const copy = () => structuredClone(opened);
const works = (kind: Works['kind'], city: string, id = 1, over: Partial<Works> = {}): Works => ({
  id, kind, city, name: kind, size: 0, building: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: 100_000, founded: [1865, 1], books: [], paid: 0, ...over,
});
/** The stores of coal run down everywhere, and its price with them. */
const famine = (s: RailGameState, k: number) => {
  for (const r of Object.values(s.regionMarkets!.goods.coal.rows)) { r.price *= k; r.stock /= 4; }
  return s;
};

describe('linked works', () => {
  it('pass a coal famine on to iron, and iron to rails and to new track', () => {
    // Before the two games' owners put up works of different kinds.
    const plain = months(copy(), 3);
    const dear = months(famine(copy(), 2.5), 3);
    const iron = (s: RailGameState) => Object.values(s.regionMarkets!.goods.iron.rows).reduce((t, r) => t + r.stock, 0);
    expect(iron(dear)).toBeLessThan(iron(plain));
    expect(countryIndex(dear, 'iron')).toBeGreaterThan(countryIndex(plain, 'iron') * 1.02);
    expect(railIndex(dear)).toBeGreaterThan(railIndex(plain));
    expect(trackPrice(dear) / buildPrice(dear)).toBeGreaterThan(trackPrice(plain) / buildPrice(plain));
    expect(renewalPrice(dear)).toBeGreaterThan(renewalPrice(plain));
  });

  it('mark the furnaces a costly coal market holds back', () => {
    const s = famine(copy(), 2.5);
    expect(Object.values(regionNotes(s, 'iron')).flat().map((n) => n.label)).toContain('Costly coal');
  });

  it('charge more to lay steel when iron is costly', () => {
    const seg = worldOf(opened).network.railroads.get('pennsylvania')!.segments[0]!;
    const costly = copy();
    for (const r of Object.values(costly.regionMarkets!.goods.iron.rows)) r.price *= 1.5;
    const quote = (s: RailGameState) => upgradeQuote({ ...s, year: 1869 }, 'pennsylvania', seg.from, seg.to, 'steel');
    expect(quote(costly)).toBeGreaterThan(quote(opened) * 1.1);
  });

  it('sell at the price of the town the goods go to', () => {
    const plan = planWorks(planContext(opened, worldOf(opened)), works('farm', 'fort-wayne'));
    expect(new Set(plan.markets.map((m) => m.price.toFixed(2))).size).toBeGreaterThan(1);
    const chicago = opened.regionMarkets!.goods.grain;
    const glut = copy();
    for (const r of Object.values(glut.regionMarkets!.goods.grain.rows)) r.price *= 0.6;
    expect(chicago.rows['chicago']!.price).toBeGreaterThan(0);
    expect(planWorks(planContext(glut, worldOf(glut)), works('farm', 'fort-wayne')).revenue).toBeLessThan(plan.revenue * 0.7);
  });

  it('pay more for coal in a famine, whether from the market or from a colliery of yours', () => {
    const list = [works('furnace', 'pittsburgh', 1, { supply: 'own' }), works('colliery', 'johnstown', 2)];
    const cost = (s: RailGameState) => { s.industries = structuredClone(list); return planWorks(planContext(s, worldOf(s)), s.industries![0]!); };
    const plain = cost(copy());
    const dear = cost(famine(copy(), 2));
    expect(plain.suppliers.some((x) => x.works === 2)).toBe(true);
    expect(dear.inputs).toBeGreaterThan(plain.inputs * 1.4);
    // What the furnace pays the colliery is what the colliery books.
    const s = famine(copy(), 2);
    s.industries = structuredClone(list);
    const ctx = planContext(s, worldOf(s));
    const paid = planWorks(ctx, s.industries![0]!).suppliers.filter((x) => x.works === 2).reduce((t, x) => t + x.tons! * x.price!, 0);
    expect(planWorks(ctx, s.industries![1]!).captive.reduce((t, x) => t + x.revenue, 0)).toBeCloseTo(paid, 4);
  });

  it('judge a site by the usual year, not by this month', () => {
    const at = (s: RailGameState) => estimateYear(s, worldOf(s), 'colliery', 'pittsburgh').net;
    expect(at(famine(copy(), 3))).toBe(at(opened));
  });

  it('send iron as its own freight only where there are regional markets', () => {
    const r = opened.companies['pennsylvania']!.results.at(-1)!;
    expect(r.revenue.iron).toBeGreaterThan(0);
    expect(FREIGHTS.reduce((s, f) => s + (r.revenue[f] ?? 0), r.revenue.local)).toBeCloseTo(r.gross, -1);
    const other = months(newRailGame(PLAIN, 7), 1);
    for (const c of Object.values(other.companies)) for (const x of c.results) expect(x.revenue).not.toHaveProperty('iron');
    expect(railIndex(other)).toBe(1);
    expect(trackPrice(other)).toBe(buildPrice(other));
  });

  it('open the grain and coal markets afresh in a save from before', () => {
    const old = copy();
    delete old.regionMarkets!.goods.iron.usual;
    delete old.regionMarkets!.goods.iron.charge;
    old.regionMarkets!.goods.coal.rows['philadelphia']!.price = 0.95;
    expect(marketsNow(old)!.goods.coal.rows['philadelphia']!.price).toBeGreaterThan(2);
    const next = endTurn(old);
    expect(next.regionMarkets!.goods.iron.usual).toBeDefined();
    expect(next.regionMarkets!.goods.coal.rows['philadelphia']!.price).toBeGreaterThan(2);
  });
});

describe('the statistician\'s figures', () => {
  let s = newRailGame('trunk-lines-1865', 7);
  s.companies['pennsylvania']!.controller = PLAYER;
  const road = 'pennsylvania';
  for (let i = 0; i < 15; i++) { s = endTurn(s); s.companies[road]!.controller = PLAYER; }
  const book = s.carriage![road]!;

  it('keep every lane of the month, and add up to what the road earned on each freight', () => {
    const last = s.companies[road]!.results.at(-1)!;
    const at = book.months.length - 1;
    expect(book.months[at]).toEqual([last.year, last.month]);
    const by: Record<string, number> = {};
    for (const [k, l] of Object.entries(book.lanes)) by[laneOf(k).freight] = (by[laneOf(k).freight] ?? 0) + l.r[at]!;
    for (const f of FREIGHTS) expect(Math.abs((by[f] ?? 0) - (last.revenue[f] ?? 0))).toBeLessThan(100);
  });

  it('hold every month played, and a line for each year closed', () => {
    expect(book.months).toHaveLength(15);
    for (const l of Object.values(book.lanes)) for (const row of [l.v, l.r, l.c!]) expect(row).toHaveLength(15);
    expect(book.years.map((y) => y.year)).toEqual([1865]);
    const y = book.years[0]!;
    const through = FREIGHTS.reduce((t, f) => t + (y.revenue[f] ?? 0), 0);
    expect(Math.abs(Object.values(y.lanes).reduce((t, [, r]) => t + r, 0) / through - 1)).toBeLessThan(0.001);
    expect(JSON.stringify(packBook(book)).length).toBeLessThan(60_000);
  });

  it('keep no book for roads other men run, and come through a save', () => {
    expect(s.carriage).not.toHaveProperty('erie');
    const back = parseSave(stringifySave(s));
    expect(back.carriage).toEqual(s.carriage);
  });
});
