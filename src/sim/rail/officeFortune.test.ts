import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailAction, type RailGameState } from './railGame';
import { PLAYER } from './control';
import type { Fact, OfficePage, OfficeView, Part, Period, Step } from './officeBooks';
import { buildReport } from './report';
import { parseSave, stringifySave } from './saveGame';
import { officePage } from './statistician';
import { breathe, playMonths } from './testYield';
import { worthSnap } from './worthBook';
import { DIVIDENDS } from './yearbook';

const WORTH: Step = { k: 'worth' };
const part = (id: string) => ({ k: 'part', id }) as Step;
const flow = (id: string) => ({ k: 'flow', id }) as Step;
const YEAR: Period = { unit: 'year' };
const EVERY: Period[] = [{ unit: 'month' }, { unit: 'quarter' }, YEAR, { unit: 'all' }];
const page = (g: RailGameState, path: Step[], more: Partial<OfficeView> = {}): OfficePage => officePage(g, worldOf(g).network, { period: YEAR, beside: 'before', ...more, path });
const total = (ps: Part[], f: (p: Part) => number | undefined = (p) => p.main) => ps.reduce((s, p) => s + (f(p) ?? 0), 0);

/** Vanderbilt with a finger in everything: works, a line of boats, borrowed money, shorts, bonds, a broker, a company of builders. */
async function busy(months: number): Promise<RailGameState> {
  let g = newRailGame('trunk-lines-1865', 7, { baron: 'vanderbilt' });
  const go = (a: RailAction) => { g = railStep(g, a); };
  go({ type: 'foundWorks', kind: 'rollingmill', city: 'pittsburgh' });
  go({ type: 'foundWorks', kind: 'furnace', city: 'harrisburg', stake: 0.7 });
  go({ type: 'foundLine', kind: 'river', home: 'pittsburgh', calls: ['cincinnati'], cls: 'packet', capital: 400_000 });
  go({ type: 'buy', railroad: 'erie', shares: 3000, margin: true });
  go({ type: 'buy', railroad: 'pennsylvania', shares: 2000 });
  go({ type: 'tradeAsset', id: 'us-520', lots: 100 });
  go({ type: 'tradeAsset', id: 'gold', lots: 5 });
  go({ type: 'tradeBonds', railroad: 'erie', face: 200_000, side: 'buy' });
  go({ type: 'shortRail', railroad: 'baltimore-ohio', shares: 500 });
  go({ type: 'hireBroker', house: 'fisk', amount: 100_000, risk: 2, monthly: 0 });
  go({ type: 'organizeShell', name: 'Hudson Construction' });
  go({ type: 'takeLoan', amount: 100_000 });
  go({ type: 'buyLots', city: 'chicago', amount: 50_000 });
  go({ type: 'buyItem', item: 'mansion' });
  for (let i = 0; i < months; i++) {
    go({ type: 'endTurn' });
    if (i % 5 === 2) go({ type: 'buy', railroad: 'pennsylvania', shares: 200 });
    if (i % 7 === 3) go({ type: 'sell', railroad: 'pennsylvania', shares: 300 });
    if (i % 12 === 11) await breathe();
  }
  return g;
}

/**
 * Open every line of every page of your fortune, for each length of period, and
 * list what is wrong: a page that is not what its line said, or one whose lines
 * do not come to its figure. A dollar or two a month is rounding.
 */
async function walk(g: RailGameState, periods: Period[] = EVERY): Promise<{ wrong: string[]; pages: number; kinds: Set<string> }> {
  const wrong: string[] = [];
  const seen = new Set<string>();
  const kinds = new Set<string>();
  let pages = 0;
  const slack = (p: OfficePage) => 2 + 2 * Math.max(1, p.months) * (p.road && p.view.period.unit === 'all' ? 12 : 1);
  const queue: { v: OfficeView; said?: number }[] = periods.map((period) => ({ v: { path: [WORTH], period, beside: 'before' } }));
  for (let q = queue.pop(); q; q = queue.pop()) {
    const { v, said } = q;
    const id = JSON.stringify([v.path, v.period]);
    const first = page(g, v.path, v);
    if (said !== undefined && Math.abs(first.main - said) > slack(first)) wrong.push(`${id} is ${first.main}, and its line said ${said}`);
    if (first.view.path.length !== v.path.length) wrong.push(`${id} does not open`);
    if (seen.has(id)) continue;
    seen.add(id);
    kinds.add(v.path.map((s) => s.k).join(' '));
    if (++pages % 200 === 0) await breathe();
    for (const split of first.splits) {
      const p = page(g, v.path, { ...v, split });
      const name = `${id} by ${split}`;
      if (![p.main, ...p.parts.map((x) => x.main)].every(Number.isFinite)) wrong.push(`${name} has a hole`);
      if (p.parts.some((x) => !x.label || /undefined|NaN|\[object/.test(x.label))) wrong.push(`${name} has a line without a name`);
      if (new Set(p.parts.map((x) => x.key)).size !== p.parts.length) wrong.push(`${name} has a line twice`);
      // The buyers' tons are priced to the dollar each, and the road's accounts are rounded one by one.
      const loose = split === 'buyer' ? 20 : split === 'account' ? 5 : 1;
      if (!p.apart && split !== 'craft' && Math.abs(total(p.parts) - p.main) > slack(p) * loose) wrong.push(`${name} is ${p.main}, and its lines come to ${total(p.parts)}`);
      const unnamed = p.parts.find((x) => x.label === 'Not itemized');
      if (unnamed) wrong.push(`${name} has ${unnamed.main} without a name`);
      // A road's own pages are walked in statistician.test.ts, so only its first and last lines here.
      for (const x of first.road && p.parts.length > 2 ? [p.parts[0]!, p.parts.at(-1)!] : p.parts) {
        const says = x.out ? -x.main : x.main;
        if (x.step && v.path.length < 6) queue.push({ v: { ...v, path: [...p.view.path, x.step] }, said: says });
        else if (x.period && !first.road) queue.push({ v: { ...v, period: x.period }, said: says });
      }
    }
    for (const d of first.doors) queue.push({ v: { ...d.to, beside: 'before' } });
    for (const f of first.facts) if (f.to) {
      const to = page(g, f.to.path, f.to);
      if (typeof f.value === 'number' && Math.abs(Math.abs(to.main) - Math.abs(f.value)) > 2) wrong.push(`${id} says ${f.label} ${f.value}, which opens ${to.main}`);
    }
  }
  return { wrong, pages, kinds };
}

const rich = await busy(14);
const fact = (p: OfficePage, label: string): Fact | undefined => p.facts.find((f) => f.label === label);

describe('your fortune in the Statistician’s Office', () => {
  it('adds up on every page a man with a finger in everything can open', async () => {
    const { wrong, pages, kinds } = await walk(rich);
    expect(wrong).toEqual([]);
    expect(pages).toBeGreaterThan(800);
    for (const k of ['worth part item', 'worth part item firm entry', 'worth part flow payer', 'worth gain flow', 'worth part item road gross']) expect([...kinds].some((x) => x.startsWith(k)), k).toBe(true);
  }, 240_000);

  it('opens on the net worth of the top bar, as it stands today', () => {
    const p = page(rich, [WORTH]);
    expect(p.main).toBeCloseTo(total(Object.values(worthSnap(rich).parts).map((main) => ({ main }) as Part)), 0);
    expect(page(rich, [WORTH, part('cash')]).main).toBeCloseTo(rich.cash, 0);
    expect(p.asOf).toBe('today');
    expect(fact(p, 'What you owe')!.value).toBeGreaterThanOrEqual(100_000);
  });

  it('goes from your net worth down to what one lane of freight brought in', () => {
    let p = page(rich, [WORTH, part('shares'), { k: 'item', id: 'hudson-river' }]);
    const door = p.doors.find((d) => d.label === 'Open its books')!;
    p = page(rich, door.to.path, door.to);
    expect(p.crumbs.map((c) => c.label)).toEqual(['Net worth', 'Shares at the market', 'Hudson River', 'Its books']);
    p = page(rich, [...door.to.path, { k: 'gross' }], { ...door.to, split: 'lane' });
    const lane = p.parts.find((x) => x.step?.k === 'lane')!;
    const at = page(rich, [...door.to.path, { k: 'gross' }, lane.step!], door.to);
    expect(at.main).toBeCloseTo(lane.main, 0);
    expect(at.crumbs).toHaveLength(6);
  });

  it('says what the report says, line by line', () => {
    for (const [unit, months] of [['month', 1], ['quarter', 3], ['year', 12]] as const) {
      const r = buildReport(rich, months);
      const p = page(rich, [WORTH], { period: { unit } });
      expect(p.main).toBeCloseTo(r.worth, 0);
      expect(p.beside).toBeCloseTo(r.worthBefore, 0);
      for (const l of r.worthLines) {
        const x = page(rich, [WORTH, part(l.id)], { period: { unit } });
        // What you owe is told as the sum owed.
        const sign = ['marginLoan', 'personalLoan', 'backers'].includes(l.id) ? -1 : 1;
        expect([l.id, Math.round(x.main * sign), Math.round((x.beside ?? 0) * sign)]).toEqual([l.id, Math.round(l.now), Math.round(l.before)]);
        if (l.id !== 'cash' || !l.changes) continue;
        for (const c of l.changes) expect(Math.abs(page(rich, [WORTH, part('cash'), flow(c.label)], { period: { unit } }).main), c.label).toBeCloseTo(Math.abs(c.amount), 0);
      }
    }
  });

  it('only reads', () => {
    const before = stringifySave(rich);
    for (const period of EVERY) for (const split of page(rich, [WORTH], { period }).splits) page(rich, [WORTH], { period, split });
    page(rich, [WORTH, part('works')], { split: 'moved' });
    expect(stringifySave(rich)).toBe(before);
  });

  it('says the same after a save and a load', () => {
    const back = parseSave(stringifySave(rich));
    for (const period of EVERY) expect(page(back, [WORTH], { period, split: 'moved' })).toEqual(page(rich, [WORTH], { period, split: 'moved' }));
  });

  it('reads the books of a game begun before the Office opened', async () => {
    // No yearbook at all, and nobody’s name beside what was paid.
    const old = structuredClone(rich);
    delete old.yearbook;
    for (const m of old.cashBook ?? []) delete m.from;
    for (const w of old.worthBook ?? []) for (const id of ['broker', 'shell'] as const) delete w.items[id];
    const back = parseSave(stringifySave(old));
    expect((await walk(back)).wrong).toEqual([]);
    const account = page(back, [WORTH, part('broker')]);
    expect(account.beside).toBeGreaterThan(0);
    expect(account.parts.map((p) => p.beside)).toEqual(account.parts.map(() => undefined));
    // A yearbook as the last version wrote it: things without a key, all the Exchange’s paper as one, and no opening day.
    const last = structuredClone(rich);
    const book = last.yearbook!;
    delete book.start;
    for (const y of book.pages) {
      y.worth.items = Object.fromEntries(Object.entries(y.worth.items).map(([k, rows]) => [k, Object.values(rows!)]));
      y.income = { ...Object.fromEntries(Object.entries(y.income).filter(([k]) => /^(road|bond|company|line):/.test(k))), assets: ['Paper on the Exchange', 900] };
    }
    const again = parseSave(stringifySave(last));
    expect(again.yearbook).toEqual(book);
    expect((await walk(again, [YEAR, { unit: 'all' }])).wrong).toEqual([]);
  }, 240_000);

  it('books a dividend you voted yourself as a dividend', () => {
    const at = structuredClone(rich);
    const c = at.companies['hudson-river']!;
    c.treasury = 5_000_000;
    c.meetingMonth = at.month;
    at.holdings['hudson-river'] = Math.ceil(c.shares * 0.6);
    const g = railStep(at, { type: 'callVote', railroad: 'hudson-river' });
    const line = (s: RailGameState) => s.cashBook!.at(-1)!.lines[DIVIDENDS] ?? 0;
    const next = railStep(g, { type: 'boardMotion', railroad: 'hudson-river', motion: 'dividend' });
    expect(next.cash).toBeGreaterThan(g.cash);
    expect(line(next) - line(g)).toBeCloseTo(next.cash - g.cash, 0);
    expect(next.cashBook!.at(-1)!.from!['road:hudson-river']).toBeCloseTo(next.cash - g.cash, 0);
  });
});

describe('fortunes in other countries', () => {
  it('adds up when the game is over, with a page for every year of it', async () => {
    const g = await playMonths(newRailGame('railway-mania-1844', 3), 80);
    expect(g.finished).toBeTruthy();
    expect((await walk(g)).wrong).toEqual([]);
    const years = page(g, [WORTH], { period: { unit: 'all' }, split: 'time' }).parts;
    expect(years.map((y) => y.label)).toEqual(['1844', '1845', '1846', '1847', '1848']);
    expect(years.at(-1)!.main).toBeCloseTo(g.worthHistory.at(-1)!, 0);
    // Each year begins where the last one ended.
    for (let i = 1; i < years.length; i++) expect(years[i]!.beside).toBeCloseTo(years[i - 1]!.main, 0);
  }, 120_000);

  it('opens your books on the day you come, not on the years played before it', () => {
    let g = newRailGame('trunk-lines-1865', 7, { name: 'A. Tester', sandbox: { startYear: 1867 } });
    expect([g.year, g.yearbook, g.cashBook]).toEqual([1867, undefined, undefined]);
    g = railStep(g, { type: 'endTurn' });
    const p = page(g, [WORTH], { period: { unit: 'all' }, split: 'moved' });
    expect(p.parts[0]!.main).toBeCloseTo(g.worthHistory[0]!, 0);
    expect(total(p.parts)).toBeCloseTo(p.main, 0);
  }, 60_000);

  for (const id of ['railway-mania-1844', 'germany-1844', 'japan-1881', 'south-1865']) {
    it(`adds up in ${id}`, async () => {
      let g = newRailGame(id, 3);
      const [road] = Object.entries(g.companies).find(([, c]) => c.controller !== PLAYER)!;
      g = railStep(g, { type: 'buy', railroad: road, shares: 100 });
      g = await playMonths(g, 4);
      const { wrong, pages } = await walk(g, [{ unit: 'month' }, YEAR]);
      expect(wrong).toEqual([]);
      expect(pages).toBeGreaterThan(10);
      expect(page(g, [WORTH]).crumbs[0]!.label).toBe('Net worth');
    }, 120_000);
  }
});
