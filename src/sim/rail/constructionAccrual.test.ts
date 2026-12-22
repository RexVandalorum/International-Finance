import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { CONTRACTOR_CREDIT, DEFAULT_SPEC, type Project } from './building';
import { daysIn } from './calendar';
import { postedConstruction, postedPaper } from './constructionAccrual';
import { postedLocal } from './localAccrual';
import { absorb } from './merger';
import { snapTills } from './receiverWatch';
import { accrueConstructionDay, buildLines, localMonthlyRates, newRailGame, railStep, receivershipLimit, worldOf, type RailGameState } from './railGame';
import { command, nextDay } from './scheduler';
import { makeSave, parseSave, readSave, stringifySave } from './saveGame';

const fresh = (seed = 271) => newRailGame('trunk-lines-1865', seed);
const clean = (g: unknown) => JSON.parse(JSON.stringify(g));
const until = (g: RailGameState, day: number) => {
  while (g.clock.day < day && !g.finished) g = nextDay(g);
  return g;
};
const close = (g: RailGameState) => nextDay(until(g, daysIn(g.year, g.month)));
const job = (g: RailGameState, railroad: string, extra: Partial<Project> = {}): Project => ({
  id: 'daily-test-' + railroad, railroad, owner: g.companies[railroad]!.controller,
  from: 'toledo', to: 'detroit', miles: 55, cost: 310_000, spent: 0, months: 1,
  stage: 'building', monthsLeft: 0, spec: { ...DEFAULT_SPEC }, ...extra,
});
function founded(extra: Partial<Project> = {}) {
  const g = railStep(fresh(), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 8_000 });
  const id = g.founded[0]!.id;
  g.companies[id]!.treasury = 5_000_000;
  g.projects.push(job(g, id, { cost: 3_100_000, months: 10, ...extra }));
  return { g, id };
}

describe('Step 3F daily cash construction', () => {
  it('reconciles frozen-input paid work with the legacy monthly bill, preserves snapshots, and never reissues paper', () => {
    const { g, id } = founded({ cost: 3_100_010, months: 10 });
    const original = clean(g);
    const legacy = structuredClone(g);
    buildLines(legacy, new Rng(legacy.rngState), []);
    let live = g;
    for (let d = 1; d <= 31; d++) live = accrueConstructionDay({ ...live, clock: { ...live.clock, day: d } }).state;
    expect(live.projects[0]!.spent).toBe(legacy.projects[0]!.spent);
    expect(live.companies[id]!.treasury).toBe(legacy.companies[id]!.treasury);
    expect(live.companies[id]!.invested).toBe(legacy.companies[id]!.invested);
    expect(live.companies[id]!.bonds).toBe(g.companies[id]!.bonds);
    expect(live.companies[id]!.shares).toBe(g.companies[id]!.shares);
    expect(postedConstruction(live, id)).toBe(-live.projects[0]!.spent);
    expect(snapTills(live)[id]!.treasury).toBe(g.companies[id]!.treasury);
    expect(clean(g)).toEqual(original);
    const paid = live.projects[0]!.spent;
    buildLines(live, new Rng(live.rngState), []);
    expect(live.projects[0]!.spent).toBe(paid);
    console.log(`Frozen construction bill: ${paid.toLocaleString('en-US')} dollars, discrepancy $0`);
  });

  it('does no work on a held charter, begins prospectively, and pays only the last elapsed day at close', () => {
    const { g, id } = founded({ held: true });
    let live = until(g, 21);
    expect(live.projects[0]!.spent).toBe(0);
    live = command(live, { type: 'startProject', project: live.projects[0]!.id });
    expect(live.projects[0]!.held).toBeUndefined();
    expect(live.projects[0]!.spent).toBe(0);
    live = nextDay(live);
    expect(live.projects[0]!.spent).toBe(10_000);
    const times: number[] = [];
    while (live.clock.day < 31) {
      const at = performance.now();
      live = nextDay(live);
      times.push(performance.now() - at);
    }
    expect(live.projects[0]!.spent).toBe(100_000);
    expect(postedConstruction(live, id)).toBe(-100_000);
    const next = nextDay(live);
    expect(next.projects.find(p => p.railroad === id)?.spent).toBe(110_000);
    expect(next.clock.day).toBe(1);
    expect(next.constructionAccrual).toBeUndefined();
    times.sort((a,b) => a-b);
    console.log(`Active construction tick p50 ${times[Math.floor(times.length * .5)]!.toFixed(2)} ms; p95 ${times[Math.floor(times.length * .95)]!.toFixed(2)} ms (no close)`);
  });

  it('opens paid track on the next visible date, earns no local receipts before opening, and defers through service to next month', () => {
    const { g, id } = founded({ cost: 31_000, spent: 30_000, months: 1 });
    g.projects[0]!.workReview = g.year * 12 + g.month;
    const before = worldOf(g).network.railroads.get(id)!;
    expect(before.segments).toHaveLength(0);
    expect(localMonthlyRates(g)[id]!.revenue).toBe(0);
    const opened = nextDay(g);
    expect(opened.clock.day).toBe(2);
    expect(opened.projects.some(p => p.railroad === id)).toBe(false);
    const line = opened.built.find(b => b.railroad === id)!;
    expect(line.openedOn).toEqual({ year: g.year, month: g.month, day: 1 });
    expect(worldOf(opened).network.railroads.get(id)!.segments).toHaveLength(1);
    expect(opened.operatingAccrual!.roads[id]!.revenue).toBe(0);
    const notices = opened.news.filter(n => n.text.includes('opens its line from Toledo to Detroit'));
    expect(notices).toHaveLength(1);
    expect(notices[0]!.occurred?.day).toBe(1);
    expect(notices[0]!.arrival?.day).toBe(2);
    const restored = parseSave(stringifySave(opened));
    const tomorrow = nextDay(restored);
    expect(tomorrow.operatingAccrual!.roads[id]!.revenue).toBeGreaterThan(0);
    expect(tomorrow.news.filter(n => n.text.includes('opens its line from Toledo to Detroit'))).toHaveLength(1);
    // Month-end full routed results must not charge or credit a whole month
    // of through traffic on the line that just opened. The new local result
    // is nevertheless part of the financial statement.
    const next = close(tomorrow);
    const r = next.companies[id]!.results.at(-1)!;
    expect(r.revenue.local).toBeGreaterThan(0);
    expect(r.tonMiles).toBe(0);
    expect(r.passengerMiles).toBe(0);
    expect(next.companies[id]!.topFlows).toHaveLength(0);
    expect(next.built.filter(b => b.railroad === id)).toHaveLength(1);
    expect(next.archive[0]!.items.filter(n => n.id === notices[0]!.id)).toHaveLength(1);
    expect(nextDay(next).operatingAccrual!.roads[id]!.revenue).toBeGreaterThan(0);
  });

  it('halts work at the credit ceiling, does not accumulate a missed-day bill, and resumes when funded', () => {
    const { g, id } = founded();
    g.companies[id]!.treasury = -Math.ceil(receivershipLimit(g.companies[id]!) * CONTRACTOR_CREDIT) - 50_000;
    const first = nextDay(g);
    expect(first.projects[0]!.stalled).toBe(true);
    expect(first.projects[0]!.spent).toBe(0);
    expect(postedConstruction(first, id)).toBe(0);
    const second = nextDay(first);
    expect(second.projects[0]!.spent).toBe(0);
    expect(second.news.filter(n => n.text.includes('Work stops on the'))).toHaveLength(1);
    const funded = structuredClone(second);
    funded.companies[id]!.treasury = 5_000_000;
    const resume = nextDay(funded);
    expect(resume.projects[0]!.spent).toBe(10_000);
    expect(resume.projects[0]!.stalled).toBe(false);
    expect(resume.news.filter(n => n.text.includes('contractors are back at work'))).toHaveLength(1);
  });

  it('pays every kind of building by the day, in paper as in cash, to the same month total', () => {
    const cases: [string, Partial<Project>][] = [
      ['bonds', { spec: { ...DEFAULT_SPEC, payment: 'bonds' } }],
      ['stock', { spec: { ...DEFAULT_SPEC, payment: 'stock' } }],
      ['second track', { upgrade: 'double' }],
      ['shared terminal', { spec: { ...DEFAULT_SPEC, terminal: 'share' } }],
      ['own company', { spec: { ...DEFAULT_SPEC, contractor: 'shell', markup: '10' } }],
    ];
    for (const [what, extra] of cases) {
      const g = fresh(), id = 'ny-central';
      g.companies[id]!.treasury = 20_000_000;
      g.projects = [job(g, id, { ...extra, cost: 3_100_000, months: 10, workReview: g.year * 12 + g.month })];
      const month = structuredClone(g);
      buildLines(month, new Rng(month.rngState), []);
      let live = g;
      for (let d = 1; d <= 31; d++) live = accrueConstructionDay({ ...live, clock: { ...live.clock, day: d } }).state;
      const a = live.companies[id]!, b = month.companies[id]!, was = g.companies[id]!;
      expect(live.projects[0]!.spent, what).toBe(310_000);
      expect(Math.abs(a.treasury - b.treasury), what).toBeLessThanOrEqual(31);
      expect(Math.abs(a.bonds - b.bonds), what).toBeLessThanOrEqual(31);
      expect(Math.abs(a.shares - b.shares), what).toBeLessThanOrEqual(1);
      expect(postedConstruction(live, id), what).toBe(a.treasury - was.treasury);
      expect(postedPaper(live, id).bonds, what).toBe(a.bonds - was.bonds);
      expect(snapTills(live)[id], what).toEqual({ treasury: was.treasury, bonds: was.bonds });
      buildLines(live, new Rng(live.rngState), []);
      expect(live.projects[0]!.spent, what).toBe(310_000);
      expect(() => makeSave(until(g, 9)), what).not.toThrow();
    }
  });

  it('pays works, crossings and changes of gauge by the day, and puts them in service at the close', () => {
    const g = fresh(), id = 'ny-central';
    const c = g.companies[id]!;
    c.controller = 'player';
    c.treasury = 20_000_000;
    const seg = worldOf(g).network.railroads.get(id)!.segments[0]!;
    g.works = [{ id: 'w-day', railroad: id, city: seg.from, kind: 'station', cost: 31_000, spent: 0 }];
    g.regauges = [{ id: 'g-day', railroad: id, gauge: 'broad', cost: 31_000, spent: 30_000 }];
    g.bridgeWorks = [{ id: 'b-day', railroad: id, from: seg.from, to: seg.to, river: 'Hudson', type: 'iron', cost: 31_000, spent: 30_000, months: 1 }];
    const mid = until(g, 16);
    expect(mid.works![0]!.spent).toBeGreaterThan(0);
    expect(mid.bridgeWorks![0]!.spent).toBe(31_000);
    expect(mid.regauges![0]!.spent).toBe(31_000);
    expect(mid.gauges?.[id]).toBeUndefined();
    expect(clean(parseSave(stringifySave(mid)))).toEqual(clean(mid));
    const next = close(mid);
    expect(next.gauges![id]).toBe('broad');
    expect(next.regauges).toHaveLength(0);
    expect(next.bridgeWorks!.some((w) => w.id === 'b-day')).toBe(false);
  });

  it('leaves work under a receiver standing, and the low-level monthly step without a daily ledger', () => {
    const { g, id } = founded();
    g.companies[id]!.receivership = 3;
    const n = until(g, 7);
    expect(n.projects.find((p) => p.railroad === id)!.spent).toBe(0);
    expect(postedConstruction(n, id)).toBe(0);
    expect(railStep(fresh(), { type: 'endTurn' }).constructionAccrual).toBeUndefined();
  });

  it('reviews the cost-overrun chance once in each month, never on every paid day', () => {
    const { g, id } = founded({ spent: 10_000, spec: { ...DEFAULT_SPEC, contractor: 'bascom' } });
    const first = nextDay(g);
    expect(first.projects[0]!.workReview).toBe(g.year * 12 + g.month);
    const total = first.projects[0]!.cost;
    const later = until(first, 10);
    expect(later.projects[0]!.cost).toBe(total);
    expect(later.projects[0]!.workReview).toBe(first.projects[0]!.workReview);
    expect(later.projects[0]!.spent).toBeGreaterThan(first.projects[0]!.spent);
    expect(postedConstruction(later, id)).toBe(-(later.projects[0]!.spent - g.projects[0]!.spent));
  });

  it('saves the exact paid progress and remainder, and rejects missing or wrong ledgers', () => {
    const { g } = founded({ cost: 3_100_010 });
    const live = until(g, 13);
    expect(clean(parseSave(stringifySave(live)))).toEqual(clean(live));
    expect(clean(close(parseSave(stringifySave(live))))).toEqual(clean(close(live)));
    const bad = structuredClone(makeSave(live));
    bad.state.constructionAccrual!.days--;
    expect(() => readSave(bad)).toThrow();
    const missing = structuredClone(makeSave(live));
    delete missing.state.constructionAccrual;
    expect(() => readSave(missing)).toThrow();
    const fraction = structuredClone(makeSave(live));
    fraction.state.projects[0]!.workCarry = 1;
    expect(() => readSave(fraction)).toThrow();
  });

  it('transfers the construction cash basis on a merger and continues paid work under the new road', () => {
    const g = fresh();
    const buyer = 'ny-central', target = 'hudson-river';
    g.companies[target]!.treasury = 5_000_000;
    g.projects.push(job(g, target, { cost: 3_100_000, months: 10 }));
    const live = until(g, 4);
    const posted = postedConstruction(live, target);
    const total = live.companies[buyer]!.treasury + live.companies[target]!.treasury;
    absorb(live, buyer, target, 'shares', []);
    expect(live.companies[buyer]!.treasury).toBe(total);
    expect(postedConstruction(live, buyer)).toBe(posted);
    expect(live.constructionAccrual!.roads[target]).toBeUndefined();
    expect(snapTills(live)[buyer]!.treasury).toBe(total - posted - postedLocal(live, buyer));
    expect(() => makeSave(live)).not.toThrow();
    const n = nextDay(live);
    expect(n.projects.find(p => p.id === 'daily-test-' + target)!.railroad).toBe(buyer);
    expect(postedConstruction(n, buyer)).toBeLessThan(posted);
  });
});
