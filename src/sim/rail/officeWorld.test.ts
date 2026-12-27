import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PLAYER } from './control';
import { baronWorth, standings } from './ending';
import { populationNow } from './growth';
import type { Fact, OfficePage, OfficeView, Part, Period, Step, Unit } from './officeBooks';
import { otherRoads, printedResults } from './officeRoads';
import { earningsPerShare, newRailGame, railStep, trailing, worldOf, type RailGameState } from './railGame';
import { marketsNow } from './regionMarkets';
import { parseSave, stringifySave } from './saveGame';
import { officePage } from './statistician';
import { breathe, playMonths } from './testYield';
import { keepWorld } from './worldBook';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const YEAR: Period = { unit: 'year' };
const EVERY: Period[] = [{ unit: 'month' }, { unit: 'quarter' }, YEAR, { unit: 'all' }];
const RIVALS: Step = { k: 'rivals' };
const BARONS: Step = { k: 'barons' };
const MARKETS: Step = { k: 'markets' };
const TOWNS: Step = { k: 'towns' };
const road = (id: string): Step => ({ k: 'road', id });
const page = (g: RailGameState, path: Step[], more: Partial<OfficeView> = {}): OfficePage => officePage(g, worldOf(g).network, { period: YEAR, beside: 'before', ...more, path });
const total = (ps: Part[], f: (p: Part) => number | undefined = (p) => p.main) => ps.reduce((s, p) => s + (f(p) ?? 0), 0);
const fact = (p: OfficePage, label: string): Fact | undefined => p.facts.find((f) => f.label === label);

/** How far two readings of one figure may be apart, by what it is counted in. */
const LEEWAY: Record<Unit, number> = { money: 2, price: 0.02, tons: 5, count: 1, usual: 0.002, share: 0.002 };

/**
 * Open the lines of every page of the world outside, for each length of period,
 * and list what is wrong: a page that is not what its line said, or one whose
 * lines do not come to its figure or to its average. Of the many roads and
 * months the first and the last are gone through.
 */
async function walk(g: RailGameState, roots: Step[][]): Promise<{ wrong: string[]; kinds: Set<string> }> {
  const wrong: string[] = [];
  const kinds = new Set<string>();
  const seen = new Set<string>();
  let pages = 0;
  const queue: { v: OfficeView; said?: number }[] = roots.flatMap((path) => EVERY.map((period) => ({ v: { path, period, beside: 'before' as const } })));
  for (let q = queue.pop(); q; q = queue.pop()) {
    const { v, said } = q;
    const id = JSON.stringify([v.path, v.period]);
    const first = page(g, v.path, v);
    const unit = first.unit ?? 'money';
    // The accounts are rounded one by one, a dollar or two a month.
    const slack = LEEWAY[unit] + (unit === 'money' ? 2.5 * Math.max(1, first.months) * (v.period.unit === 'all' ? 12 : 1) : 0);
    if (said !== undefined && Math.abs(first.main - said) > slack) wrong.push(`${id} is ${first.main}, and its line said ${said}`);
    // A road in the wrong hands opens where it belongs.
    if (JSON.stringify(first.view.path.at(-1)) !== JSON.stringify(v.path.at(-1))) wrong.push(`${id} does not open`);
    if (seen.has(id)) continue;
    seen.add(id);
    kinds.add(v.path.map((s) => s.k).join(' '));
    if (++pages % 100 === 0) await breathe();
    for (const split of first.splits) {
      const p = page(g, v.path, { ...v, split });
      const name = `${id} by ${split}`;
      const figures = [p.main, p.beside, ...p.parts.flatMap((x) => [x.main, x.beside, ...Object.values(x.more ?? {})]), ...p.trend.map((t) => t.value), ...p.facts.map((f) => (typeof f.value === 'number' ? f.value : 0))];
      if (!figures.every((x) => x === undefined || Number.isFinite(x))) wrong.push(`${name} has a hole`);
      if ([p.title, p.period, ...p.parts.map((x) => x.label), ...p.facts.map((f) => f.sub ?? f.label)].some((x) => !x || /undefined|NaN|\[object/.test(x))) wrong.push(`${name} has a line without a name`);
      if (new Set(p.parts.map((x) => x.key)).size !== p.parts.length) wrong.push(`${name} has a line twice`);
      const comes = p.average ? total(p.parts) / p.parts.length : total(p.parts);
      if (!p.apart && split !== 'craft' && Math.abs(comes - p.main) > slack * (split === 'account' ? 5 : 2)) wrong.push(`${name} is ${p.main}, and its lines come to ${comes}`);
      const deep = v.path.some((s) => s.k === 'road') || (split === 'road' && v.period.unit !== 'year') || split === 'town';
      for (const x of (deep || p.parts[0]?.period) && p.parts.length > 3 ? [p.parts[0]!, p.parts.at(-1)!] : p.parts) {
        if (x.step) queue.push({ v: { ...p.view, path: [...p.view.path, x.step] }, ...(p.bare || p.partMeasure === 'People a year' ? {} : { said: x.out ? -x.main : x.main }) });
        else if (x.period && !deep) queue.push({ v: { ...v, period: x.period }, said: x.main });
        else if (x.view && x.view.path[0]!.k !== 'worth') queue.push({ v: { ...v, ...x.view } });
      }
    }
    for (const f of first.facts) if (f.to) queue.push({ v: f.to, ...(typeof f.value === 'number' ? { said: f.value } : {}) });
    for (const p of [first.earlier, first.later]) if (p && v.path.length < 2) queue.push({ v: { ...v, period: p } });
  }
  return { wrong, kinds };
}

describe('the world outside in the Statistician’s Office', () => {
  let g: RailGameState;
  let start: RailGameState;
  beforeAll(async () => {
    start = newRailGame('trunk-lines-1865', 7, { baron: 'vanderbilt' });
    g = await playMonths(start, 26);
  }, 120_000);

  it('agrees with itself on every page of the roads and the barons', async () => {
    const { wrong, kinds } = await walk(g, [[RIVALS], [BARONS]]);
    expect(wrong.slice(0, 10)).toEqual([]);
    for (const k of ['rivals', 'rivals run', 'rivals run road', 'rivals run road gross freight', 'rivals road expenses dept cost', 'barons baron', 'barons baron stake']) expect(kinds, k).toContain(k);
  }, 60_000);

  it('agrees with itself on every page of the markets and the towns', async () => {
    const { wrong, kinds } = await walk(g, [[MARKETS], [TOWNS]]);
    expect(wrong.slice(0, 10)).toEqual([]);
    for (const k of ['markets good', 'markets good region', 'markets good store', 'markets good region store', 'towns state town', 'towns town']) expect(kinds, k).toContain(k);
  }, 60_000);

  it('has everybody else’s roads by whoever runs them, and nothing of yours', () => {
    const p = page(g, [RIVALS]);
    expect(p.split).toBe('run');
    expect(p.main).toBeCloseTo(otherRoads(g).reduce((s, id) => s + trailing(g.companies[id]!.results).net, 0), 0);
    const roads = page(g, [RIVALS], { split: 'road' }).parts.map((x) => x.key);
    expect(roads).not.toContain('hudson-river');
    expect(roads).toContain('erie');
    expect(page(g, [RIVALS, { k: 'run', id: 'drew' }]).parts.map((x) => x.key)).toContain('erie');
    // What a road paid to haul its traffic, and its lanes, are in its own books and not in the printed ones.
    const gross = page(g, [RIVALS, road('erie'), { k: 'gross' }]);
    expect(gross.traffic).toBe(false);
    expect(gross.splits).toEqual(['goods', 'time']);
    expect(page(g, [RIVALS, road('erie'), { k: 'gross' }, { k: 'from', id: 'new-york' }]).view.path).toHaveLength(3);
  });

  it('opens a road you have taken over in your own books', () => {
    const mine = structuredClone(g);
    mine.companies.erie!.controller = PLAYER;
    expect(page(mine, [RIVALS, road('erie')]).view.path).toEqual([road('erie')]);
    // And one in another pair of hands by now is found all the same.
    expect(page(g, [RIVALS, { k: 'run', id: 'garrett' }, road('erie')]).view.path).toEqual([RIVALS, road('erie')]);
  });

  it('sets one road beside any other, and all of yours beside a rival’s', () => {
    const p = page(g, [RIVALS, road('erie')], { beside: { road: 'hudson-river' } });
    expect(p.beside).toBeCloseTo(page(g, [road('hudson-river')]).main, 0);
    expect(p.parts.find((x) => x.key === 'gross')!.beside).toBeCloseTo(trailing(g.companies['hudson-river']!.results).gross, 0);
    expect(fact(p, 'Working expenses')?.sub).toMatch(/^Hudson River \d+%$/);
    expect(page(g, [road('hudson-river')], { beside: { road: 'erie' } }).beside).toBeCloseTo(p.main, 0);
    const yours = page(g, [], { beside: { run: 'drew' } });
    expect(yours.beside).toBeCloseTo(page(g, [RIVALS, { k: 'run', id: 'drew' }]).main, 0);
    expect(yours.besideLabel).toBe('Daniel Drew');
  });

  it('prints a doctored account as the road prints it, and your own as it is', () => {
    const cooked = structuredClone(g);
    const c = cooked.companies.pennsylvania!;
    c.cooked = 4;
    const p = page(cooked, [RIVALS, road('pennsylvania')]);
    // The same as the Exchange is told.
    expect(p.main).toBeCloseTo(earningsPerShare(c) * c.shares, 0);
    expect(p.main).toBeGreaterThan(page(g, [RIVALS, road('pennsylvania')]).main * 1.3);
    expect(Math.abs(total(p.parts) - p.main)).toBeLessThan(30);
    expect(p.parts.find((x) => x.key === 'gross')!.main).toBeCloseTo(trailing(c.results).gross, 0);
    const spent = page(cooked, [RIVALS, road('pennsylvania'), { k: 'expenses' }]);
    expect(Math.abs(total(spent.parts) - spent.main)).toBeLessThan(30);
    c.controller = PLAYER;
    expect(printedResults(cooked, 'pennsylvania')).toBe(c.results);
  });

  it('ranks the barons with you among them, and says what each fortune is in', () => {
    const p = page(g, [BARONS]);
    expect(p.main).toBeCloseTo(standings(g).reduce((s, x) => s + x.worth, 0), 0);
    expect(p.parts.map((x) => x.label)).toContain('You');
    const drew = page(g, [BARONS, { k: 'baron', id: 'drew' }]);
    expect(drew.main).toBe(baronWorth(g, 'drew'));
    expect(Math.abs(total(drew.parts) - drew.main)).toBeLessThan(2);
    const you = page(g, [BARONS, { k: 'baron', id: 'drew' }], { beside: { baron: PLAYER } });
    expect(Math.abs(total(you.parts, (x) => x.beside) - page(g, [{ k: 'worth' }]).main)).toBeLessThan(2);
  });

  it('keeps the barons’ fortunes and the towns’ people small, for good, and through a save', async () => {
    const book = g.worldBook!;
    expect(book.barons.when.length).toBe(27);
    expect(book.towns.when).toHaveLength(3);
    const chicago = worldOf(g).network.cities.get('chicago')!;
    expect(page(g, [TOWNS, { k: 'town', id: 'chicago' }]).main).toBe(populationNow(g, chicago));
    expect(page(g, [TOWNS, { k: 'town', id: 'chicago' }], { period: { unit: 'one', year: 1865 } }).main).toBe(book.towns.rows.chicago![1]! * 100);
    const read = parseSave(stringifySave(g));
    expect(read.worldBook).toEqual(book);
    expect(JSON.stringify(book).length).toBeLessThan(12_000);
    // Months give way after three years, and every December stays.
    const long = structuredClone(g);
    for (let i = book.barons.when.at(-1)! + 1; i < book.barons.when[0]! + 100; i++) keepWorld(long, i);
    const when = long.worldBook!.barons.when;
    expect(when.filter((w) => w % 12 !== 11 && w <= when.at(-1)! - 36)).toEqual([]);
    expect(when.filter((w) => w % 12 === 11).length).toBe(9);
    for (const row of [...Object.values(long.worldBook!.barons.rows), ...Object.values(long.worldBook!.towns.rows)]) expect([when.length, long.worldBook!.towns.when.length]).toContain(row.length);
    // A row that has lost a month is a damaged save.
    const torn = structuredClone(g);
    torn.worldBook!.barons.rows.drew!.pop();
    expect(() => parseSave(stringifySave(torn))).toThrow(/damaged/);
  });

  it('shows an older game what it has, and begins its books at the next close', () => {
    const old = structuredClone(g);
    delete old.worldBook;
    for (const path of [[BARONS], [BARONS, { k: 'baron', id: 'drew' }], [TOWNS], [TOWNS, { k: 'town', id: 'erie' }]] as Step[][]) {
      for (const period of EVERY) {
        const p = page(old, path, { period });
        expect(p.main).toBeGreaterThan(0);
        expect(p.beside).toBeUndefined();
      }
    }
    expect(railStep(old, { type: 'endTurn' }).worldBook!.barons.when).toHaveLength(1);
  });

  it('has the first day of a game, before any road has printed anything', () => {
    expect(page(start, [BARONS]).main).toBeGreaterThan(0);
    expect(page(start, [TOWNS]).main).toBeGreaterThan(0);
    expect(page(start, [MARKETS]).parts.map((x) => x.key)).toEqual(['grain', 'coal', 'iron']);
    expect(Number.isFinite(page(start, [RIVALS]).main)).toBe(true);
  });

  it('has markets only where the map has regions', () => {
    const plain = newRailGame(PLAIN, 7);
    expect(marketsNow(plain)).toBeUndefined();
    expect(page(plain, [MARKETS]).view.path).toEqual([RIVALS]);
  });

  it('changes nothing in the game', () => {
    const before = JSON.stringify(g);
    for (const path of [[RIVALS], [BARONS], [MARKETS], [TOWNS]]) page(g, path);
    expect(JSON.stringify(g)).toBe(before);
  });
});
