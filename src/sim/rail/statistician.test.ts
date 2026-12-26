import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { closeCarriageYear, keepCarriage, LANE_MONTHS, laneOf, type CarriageBook } from './carriage';
import { PLAYER } from './control';
import type { CarriedFlow, MonthResult } from './operations';
import { packBook, packFigures, unpackBook, unpackFigures } from './packFigures';
import { parseSave, stringifySave } from './saveGame';
import { OPENING_VIEW, type OfficeView, type Part, type Period } from './officeBooks';
import { officeRoads } from './officeRoads';
import { officePage, periodLabel, splitsOf, stepPeriod } from './statistician';
import { cashMonth, keepYearPage, noteIncome, noteSales } from './yearbook';

const ROAD = 'pennsylvania';
/** Two roads in hand for fourteen months, so there is a year closed and one begun. */
const play = (months: number): RailGameState => {
  let s = newRailGame('trunk-lines-1865', 7);
  const hold = () => { for (const id of [ROAD, 'erie']) { s.companies[id]!.controller = PLAYER; s.companies[id]!.receivership = 0; } };
  hold();
  for (let i = 0; i < months; i++) { s = railStep(s, { type: 'endTurn' }); hold(); }
  return s;
};
const game = play(14);
const { network } = worldOf(game);
const page = (view: Partial<OfficeView>, g = game) => officePage(g, network, { ...ROADS, ...view });
const ROADS: OfficeView = { ...OPENING_VIEW, path: [] };
const road = { k: 'road', id: ROAD } as const;
const gross = { k: 'gross' } as const;
const expenses = { k: 'expenses' } as const;
const sum = (parts: Part[], f: (p: Part) => number | undefined = (p) => p.main) => parts.reduce((s, p) => s + (f(p) ?? 0), 0);

describe('the freight book', () => {
  const book = game.carriage![ROAD]!;
  const last = game.companies[ROAD]!.results.at(-1)!;
  const at = book.months.length - 1;

  it('has what hauling each lane cost, and with the local business it comes to the cost of running the trains', () => {
    const lanes = Object.values(book.lanes).reduce((s, l) => s + l.c![at]!, 0);
    expect(book.local!.c[at]).toBeGreaterThan(0);
    // The road's own line leaves out the wear on the track, which the haul is charged with.
    const all = lanes + book.local!.c[at]!;
    expect(all).toBeGreaterThan(last.runningCost);
    expect(all).toBeLessThan(last.runningCost + last.upkeep);
  });

  it('has the local business by stretch of line, to the dollar', () => {
    const rows = Object.values(book.local!.r);
    expect(rows.length).toBeGreaterThan(3);
    expect(rows.reduce((s, r) => s + r[at]!, 0)).toBe(last.revenue.local);
  });

  it('keeps three years of months and a line for every year', () => {
    const books: Record<string, CarriageBook> = {};
    const results: MonthResult[] = [];
    const flow: CarriedFlow = { from: 'a', to: 'b', freight: 'coal', volume: 10, revenue: 100.4, cost: 60.4 } as CarriedFlow;
    for (let i = 0; i < 40; i++) {
      const [year, month] = [1870 + Math.floor(i / 12), (i % 12) + 1];
      results.push({ year, month, revenue: { grain: 0, livestock: 0, coal: 100, merchandise: 0, passengers: 0, local: 50 }, gross: 150, runningCost: 80, upkeep: 20, expenses: 100, interest: 10, net: 40, tonMiles: 0, passengerMiles: 0 });
      keepCarriage(books, 'x', i < 2 ? [flow, { ...flow, to: 'c' }] : [flow], results, { parts: { 'a>b': 0.5, 'b>c': 0.5 }, cost: 20 });
      if (month === 12) closeCarriageYear(books, year, () => results);
    }
    const x = books.x!;
    expect(x.months).toHaveLength(LANE_MONTHS);
    expect(x.months[0]).toEqual([1870, 5]);
    expect(Object.keys(x.lanes)).toEqual(['a>b>coal']);
    for (const row of [x.lanes['a>b>coal']!.c!, x.local!.c, x.local!.r['a>b']!]) expect(row).toHaveLength(LANE_MONTHS);
    expect(x.years.map((y) => y.year)).toEqual([1870, 1871, 1872]);
    expect(x.years[0]!.lanes['a>c>coal']![0]).toBe(20);
    expect(x.years[1]).toMatchObject({ months: 12, gross: 1800, expenses: 1200, local: { r: { 'a>b': 300, 'b>c': 300 }, c: 240 } });
  });

  it('is written small in a save and read back the same', () => {
    for (const row of [[], [0], [0, 0, 0, 0, 7], [31, 32, 1023, 1024, 5_000_000], [1, 0, 0, 0, 0, 2, 0, 0, 3]]) {
      expect(typeof packFigures(row)).toBe('string');
      expect(unpackFigures(packFigures(row))).toEqual(row);
    }
    expect(packFigures([1, -2])).toEqual([1, -2]);
    expect(packFigures([0.5])).toEqual([0.5]);
    expect(unpackFigures('not a row!')).toBeUndefined();
    expect(unpackBook(JSON.parse(JSON.stringify(packBook(book))))).toEqual(book);
    expect(JSON.stringify(packBook(book)).length).toBeLessThan(JSON.stringify(book).length * 0.7);
    const back = parseSave(stringifySave(game));
    expect(back.carriage).toEqual(game.carriage);
    expect(back.yearbook).toEqual(game.yearbook);
  });

  it('is turned away when it is damaged', () => {
    const save = JSON.parse(stringifySave(game));
    const lane = Object.keys(save.state.carriage[ROAD].lanes)[0]!;
    save.state.carriage[ROAD].lanes[lane][0] = '!!';
    expect(() => parseSave(JSON.stringify(save))).toThrow(/damaged/);
  });
});

describe('the yearbook', () => {
  it('has a page for the year closed, with your worth, your cash and the prices', () => {
    const [p] = game.yearbook!.pages;
    expect(game.yearbook!.pages).toHaveLength(1);
    expect(p).toMatchObject({ year: 1865 });
    expect(Object.keys(p!.worth.parts).length).toBeGreaterThan(0);
    expect(p!.prices!.wages).toBeDefined();
    expect(p!.prices!.coal!.pittsburgh ?? Object.values(p!.prices!.coal!)[0]).toBeGreaterThan(0);
  });

  it('names who paid you, and who bought from your works, and writes a year once', () => {
    const s = structuredClone(game);
    noteIncome(s, 'road:erie', 1200);
    noteIncome(s, 'road:erie', 300);
    noteSales(s, 3, { pittsburgh: [10, 500], 'road:erie': [2, 90] });
    noteSales(s, 3, { pittsburgh: [5, 250] });
    expect(cashMonth(s, s).from).toMatchObject({ 'road:erie': 1500 });
    keepYearPage(s, s.year, (id) => id.toUpperCase());
    keepYearPage(s, s.year, (id) => id);
    expect(s.yearbook!.pages).toHaveLength(2);
    expect(s.yearbook!.pages[1]).toMatchObject({ year: s.year, income: { 'road:erie': ['ERIE', 1500] }, sales: { 3: { pittsburgh: [15, 750], 'road:erie': [2, 90] } } });
    expect(s.yearbook!.sales).toBeUndefined();
  });

  it('keeps three years of the cash book', () => {
    const s: Pick<RailGameState, 'cashBook'> = {};
    for (let i = 0; i < 40; i++) cashMonth(s, { year: 1870 + Math.floor(i / 12), month: (i % 12) + 1 });
    expect(s.cashBook).toHaveLength(36);
  });
});

describe('the Office', () => {
  const periods: Period[] = [{ unit: 'month' }, { unit: 'quarter' }, { unit: 'year' }, { unit: 'all' }, { unit: 'one', year: 1865 }];

  it('adds up on every page, and a part opened says again what its line said', () => {
    // A dollar or so a month is rounding: the accounts round a sum and its parts each by itself.
    const near = (a: number, b: number, months: number) => Math.abs(a - b) <= 2 + 2 * months;
    const wrong: string[] = [];
    let pages = 0;
    const walk = (v: OfficeView, want?: number) => {
      for (const split of splitsOf(game, v)) {
        const p = officePage(game, network, { ...v, split });
        const months = p.months * (v.period.unit === 'all' ? 12 : 1);
        const name = `${JSON.stringify(v)} by ${split}`;
        pages++;
        if (want !== undefined && !near(p.main, want, months)) wrong.push(`${name} opened ${p.main}, its line said ${want}`);
        if (!near(sum(p.parts), p.main, months)) wrong.push(`${name} is ${p.main}, its parts ${sum(p.parts)}`);
        if (p.cost !== undefined && p.parts.length && p.parts.every((x) => x.cost !== undefined) && !near(sum(p.parts, (x) => x.cost), p.cost, months)) wrong.push(`${name} costs ${p.cost}, its parts ${sum(p.parts, (x) => x.cost)}`);
        if (p.beside !== undefined && p.parts.length && p.parts.every((x) => x.beside !== undefined) && !near(sum(p.parts, (x) => x.beside), p.beside, 12)) wrong.push(`${name} was ${p.beside}, its parts ${sum(p.parts, (x) => x.beside)}`);
        // The first, the last and one in the middle stand for the rest.
        const some = p.parts.length > 3 && split !== 'account' ? [p.parts[0]!, p.parts[p.parts.length >> 1]!, p.parts.at(-1)!] : p.parts;
        for (const x of some) {
          expect(Number.isFinite(x.main)).toBe(true);
          if (x.step && v.path.length < 4) walk({ ...v, path: [...p.view.path, x.step] }, x.out ? -x.main : x.main);
          else if (x.period && v.path.length > 2) walk({ ...v, period: x.period }, x.main);
        }
      }
    };
    for (const period of periods) walk({ ...ROADS, period });
    expect(pages).toBeGreaterThan(300);
    expect(wrong).toEqual([]);
  });

  it('goes from both roads down to one lane in one month', () => {
    expect(officeRoads(game).sort()).toEqual(['erie', ROAD]);
    expect(page({}).split).toBe('road');
    expect(page({ path: [road] }).parts.map((p) => p.key)).toEqual(['gross', 'expenses', 'interest']);
    const lanes = page({ path: [road, gross], split: 'lane' });
    const lane = lanes.parts.find((p) => !p.rest)!;
    const one = page({ path: [road, gross, lane.step!], period: { unit: 'month' } });
    expect(one.splits).toEqual([]);
    expect(one.crumbs.map((c) => c.label)).toEqual(['Your roads', 'Pennsylvania', 'Gross earnings', lane.label]);
    const book = game.carriage![ROAD]!;
    expect(one.main).toBe(book.lanes[lane.key]!.r.at(-1));
    expect(one.cost).toBe(book.lanes[lane.key]!.c!.at(-1));
    expect(one.cleared).toBeCloseTo(one.main - one.cost!, 6);
    expect(one.trend).toHaveLength(14);
  });

  it('finds the lanes that cost more to haul than they pay', () => {
    const p = page({ path: [{ k: 'road', id: 'erie' }, gross], split: 'lane' });
    const bad = p.parts.filter((x) => laneOf(x.key).from && x.cleared !== undefined && x.cleared < 0);
    expect(p.losing!.lanes).toBeGreaterThan(20);
    expect(p.losing!.lanes).toBe(bad.length);
    expect(p.losing!.lost).toBeCloseTo(-sum(bad, (x) => x.cleared), 0);
  });

  it('sets a page beside the period before, a year before, or another road', () => {
    const month = page({ path: [road, gross], period: { unit: 'month' } });
    expect(month.beside).toBe(game.companies[ROAD]!.results.at(-2)!.gross);
    const year = page({ path: [road, gross], period: { unit: 'month' }, beside: 'lastYear' });
    expect(year.beside).toBe(game.companies[ROAD]!.results.at(-13)!.gross);
    const other = page({ path: [road, gross], period: { unit: 'month' }, beside: { road: 'erie' } });
    expect(other).toMatchObject({ besideLabel: 'Erie', beside: game.companies.erie!.results.at(-1)!.gross });
    // Your roads together have no other road to stand beside, so they go back to the time before.
    expect(page({ beside: { road: 'erie' } }).view.beside).toBe('before');
    expect(page({ path: [road, gross], beside: 'none' }).beside).toBeUndefined();
  });

  it('steps from one period to the next and stops where the books do', () => {
    const now: Period = { unit: 'month' };
    const before = stepPeriod(game, [ROAD], now, -1)!;
    expect(periodLabel(game, [ROAD], now)).toBe('February 1866');
    expect(periodLabel(game, [ROAD], before)).toBe('January 1866');
    expect(stepPeriod(game, [ROAD], now, 1)).toBeUndefined();
    let p: Period | undefined = now;
    let n = 0;
    while ((p = stepPeriod(game, [ROAD], p, -1)) && n < 100) n++;
    expect(n).toBe(game.companies[ROAD]!.results.length - 1);
  });

  it('shows no hauling costs for the months before they were kept, and says from when they were', () => {
    // A game saved before the Office: the lanes were there, their costs and the stretches were not.
    const old = structuredClone(game);
    for (const b of Object.values(old.carriage!)) {
      delete b.since;
      delete b.local;
      for (const l of Object.values(b.lanes)) delete l.c;
      for (const y of b.years) { delete y.local; delete y.expenses; for (const l of Object.values(y.lanes)) l.length = 2; }
    }
    delete old.yearbook;
    let s = parseSave(stringifySave(old));
    const none = page({ path: [road, gross] }, s);
    expect(none.cost).toBeUndefined();
    expect(none.costsFrom).toBeUndefined();
    expect(splitsOf(s, { path: [road, gross, { k: 'local' }], period: { unit: 'year' } })).not.toContain('stretch');
    s = railStep(s, { type: 'endTurn' });
    s.companies[ROAD]!.controller = PLAYER;
    expect(page({ path: [road, gross], period: { unit: 'month' } }, s).cost).toBeGreaterThan(0);
    const mixed = page({ path: [road, gross] }, s);
    expect(mixed.cost).toBeUndefined();
    expect(mixed.costsFrom).toBe('March 1866');
    expect(Math.abs(sum(mixed.parts) - mixed.main)).toBeLessThan(30);
    expect(parseSave(stringifySave(s)).carriage).toEqual(s.carriage);
  });

  it('changes nothing in the game, and has nothing to show a baron without a road', () => {
    const before = structuredClone(game);
    page({ path: [road, expenses], split: 'traffic' });
    expect(game).toEqual(before);
    const none = structuredClone(game);
    for (const c of Object.values(none.companies)) if (c.controller === PLAYER) c.controller = null as never;
    expect(officeRoads(none)).toEqual([]);
    expect(page({}, none)).toMatchObject({ main: 0, parts: [] });
  });
});
