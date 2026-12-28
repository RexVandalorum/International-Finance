import { describe, expect, it } from 'vitest';
import { daysIn } from './calendar';
import { lastDate } from './chronology';
import { newRailGame, railNetWorth, type RailGameState } from './railGame';
import { buildReport, reportNewsPeriods } from './report';
import { command, nextDay } from './scheduler';
import { makeSave, parseSave, readSave, stringifySave } from './saveGame';
import { worthSnap } from './worthBook';
import { MONTH_STAGES } from './month';
import { absorb } from './merger';

const fresh = () => newRailGame('trunk-lines-1865', 271);
const road = 'hudson-river';
const until = (g: RailGameState, day: number) => { while (!g.finished && g.clock.day < day) g = nextDay(g); return g; };
const close = (g: RailGameState) => nextDay(until(g, daysIn(g.year, g.month)));
const json = (g: unknown) => JSON.parse(JSON.stringify(g));

describe('Step 3H monthly close and report consumers', () => {
  it('publishes one closing record and reconciles actual player and road cash', () => {
    const initial = fresh();
    const g = command(until(initial, 12), { type: 'buy', railroad: road, shares: 10 });
    const last = until(g, daysIn(g.year, g.month));
    expect(last.monthClose).toBeUndefined();
    const next = nextDay(last), book = next.monthClose!;
    expect(book.days).toBe(daysIn(g.year, g.month));
    expect(book.cash.opening).toBe(initial.cash);
    expect(book.cash.closing).toBe(next.cash);
    expect(book.cash.unitemized).toBeCloseTo(0, 2);
    expect(book.cash.opening! + Object.values(book.cash.lines).reduce((s, x) => s + x, 0) + book.cash.unitemized!).toBeCloseTo(book.cash.closing, 6);
    for (const [id, r] of Object.entries(book.roads)) {
      expect(r.operatingNet).toBe(r.localPosted + r.settlement);
      if (next.companies[id]) expect(r.result).toEqual(next.companies[id]!.results.at(-1));
    }
    expect(next.worthHistory.length).toBe(initial.worthHistory.length + 1);
    expect(next.archive.filter(a => a.year === g.year && a.month === g.month)).toHaveLength(1);
    expect(nextDay(next).monthClose).toEqual(book);
  });
  it('does not include a later trade or current prices in any completed report', () => {
    const opened = close(fresh());
    const reports = [1, 3, 12].map(n => json(buildReport(opened, n)));
    const after = command(until(opened, 4), { type: 'buy', railroad: road, shares: 20 });
    expect(after.cash).toBeLessThan(opened.cash);
    expect(after.holdings[road]).toBe(20);
    expect([1, 3, 12].map(n => json(buildReport(after, n)))).toEqual(reports);
    const reloaded = parseSave(stringifySave(after));
    expect([1, 3, 12].map(n => json(buildReport(reloaded, n)))).toEqual(reports);
    const next = close(reloaded);
    expect(buildReport(next, 1).dealings.some(d => d.railroad === road)).toBe(true);
    expect(buildReport(next, 1).cash).toBe(next.cash);
    expect(next.monthClose!.cash.opening).toBe(opened.cash);
  });
  it('assigns received settlement notices to their occurrence period without duplicating the arrival archive', () => {
    let g = command(fresh(), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 8_000 });
    const id = g.founded[0]!.id;
    g.projects.push({ id: 'month-close-build', railroad: id, owner: 'player', from: 'toledo', to: 'detroit', miles: 55, cost: 1, spent: 0, stage: 'building', monthsLeft: 0, months: 1 });
    g.projects.push({ id: 'month-close-track', railroad: 'ny-central', owner: 'player', from: 'albany', to: 'utica', miles: 95, cost: 1000, spent: 0, stage: 'building', monthsLeft: 0, months: 1, upgrade: 'double' });
    g.companies['ny-central']!.controller = 'player';
    const next = close(g);
    const notice = next.news.find(n => n.text.includes('second track opens'))!;
    expect(notice.occurred).toEqual(lastDate(g));
    expect(notice.arrival).toEqual({ year: next.year, month: next.month, day: 1 });
    const prior = reportNewsPeriods(next, 1)[0]!;
    expect(prior.items.filter(n => n.id === notice.id)).toHaveLength(1);
    expect(next.archive[0]!.items.some(n => n.id === notice.id)).toBe(false);
    expect(buildReport(next, 1).roads.find(r => r.id === 'ny-central')?.actions.some(a => a.items.some(n => n.text === notice.text && n.day === lastDate(g).day))).toBe(true);
    const later = close(next);
    expect(reportNewsPeriods(later, 2).flatMap(m => m.items).filter(n => n.id === notice.id)).toHaveLength(1);
    expect(reportNewsPeriods(later, 1).flatMap(m => m.items).some(n => n.id === notice.id)).toBe(false);
  });
  it('keeps the terminal close and its notices when continuing play', () => {
    // A sandbox end date gives a deterministic terminal fixture.
    const terminal = newRailGame('trunk-lines-1865', 271, { sandbox: { startYear: 1865, endYear: 1866, history: true } });
    terminal.year = terminal.sandbox!.endYear!;
    terminal.month = 12;
    const next = close(terminal);
    expect(next.finished).toBe(true);
    expect(next.clock.phase).toBe('monthClosed');
    expect(next.monthClose!.month).toBe(12);
    const newsIds = next.news.map(n => n.id).filter(Boolean);
    expect(newsIds.length).toBeGreaterThan(0);
    const continued = command(next, { type: 'playOn' });
    expect(continued.finished).toBe(false);
    expect(continued.archive[0]!.items.filter(n => newsIds.includes(n.id)).length).toBe(newsIds.length);
    expect(buildReport(continued, 1)).toEqual(buildReport(next, 1));
    expect(() => makeSave(continued)).not.toThrow();
  });
  it('rejects damaged closing records and leaves the last report immutable', () => {
    const next = close(fresh());
    const broken = makeSave(next);
    const wrong = structuredClone(broken);
    wrong.state.monthClose!.cash.closing++;
    expect(() => readSave(wrong)).toThrow();
    const absent = structuredClone(broken);
    absent.state.monthClose!.reports = null;
    expect(() => readSave(absent)).toThrow();
    const badRoad = structuredClone(broken);
    badRoad.state.monthClose!.roads[road]!.settlement++;
    expect(() => readSave(badRoad)).toThrow();
    const wrongMonth = structuredClone(broken);
    wrongMonth.state.monthClose!.month++;
    expect(() => readSave(wrongMonth)).toThrow();
  });
  it('values a holding at the same mark as net worth, rather than its own trade impact', () => {
    const g = command(fresh(), { type: 'buy', railroad: road, shares: 3000 });
    const snap = worthSnap(g);
    expect(Object.values(snap.parts).reduce((s, x) => s + x, 0)).toBeCloseTo(railNetWorth(g), 6);
    expect(snap.parts.shares).toBeLessThan(g.holdings[road]! * g.companies[road]!.price);
  });
  it('reconciles a road that absorbed another earlier in the closing month', () => {
    // A state bill (stateBills runs before operate) can merge roads on the last day, moving the target's posted local cash to the buyer.
    const last = until(fresh(), daysIn(1865, 1));
    const [buyer, target] = ['ny-central', 'hudson-river'];
    expect(last.operatingAccrual!.roads[target]!.posted).not.toBe(0);
    const stage = MONTH_STAGES.find(s => s.name === 'stateBills')!;
    const run = stage.run;
    stage.run = (m) => { run(m); if (m.next.companies[target]) absorb(m.next, buyer, target, { cash: 0, bonds: 0, stock: 1 }, m.news); };
    try {
      const next = nextDay(last);
      expect(next.companies[target]).toBeUndefined();
      const row = next.monthClose!.roads[buyer]!;
      expect(row.operatingNet).toBe(row.localPosted + row.settlement);
      // The buyer's close carries the target's posted days too (plus the closing day's).
      expect(row.localPosted).toBeGreaterThan(last.operatingAccrual!.roads[buyer]!.posted + last.operatingAccrual!.roads[target]!.posted);
    } finally { stage.run = run; }
  });
});
