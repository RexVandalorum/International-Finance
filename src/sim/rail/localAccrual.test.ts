import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { daysIn } from './calendar';
import { PLAYER } from './control';
import { accrueOperatingDay, accumulateLocalDay, localNet, postedLocal } from './localAccrual';
import { leasesMonth } from './leases';
import { absorb } from './merger';
import { receiverForecast, snapTills } from './receiverWatch';
import { firstYearEstimate, localMonthlyRates, newRailGame, operate, railStep, type RailGameState } from './railGame';
import { command, nextDay } from './scheduler';
import { makeSave, parseSave, readSave, SAVE_FORMAT, stringifySave } from './saveGame';

const ROAD = 'ny-central', TARGET = 'hudson-river';
const fresh = (seed = 271) => newRailGame('trunk-lines-1865', seed);
const until = (g: RailGameState, day: number): RailGameState => {
  while (!g.finished && g.clock.day < day) g = nextDay(g);
  return g;
};
const close = (g: RailGameState) => nextDay(until(g, daysIn(g.year, g.month)));
const clean = (g: unknown) => JSON.parse(JSON.stringify(g));
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1);

describe('local operating accrual — Step 3E', () => {
  it('first reconciles the non-posting accumulator against legacy results at frozen inputs', () => {
    const g = fresh();
    g.companies[ROAD]!.controller = PLAYER;
    g.companies[ROAD]!.treasury = -50_000; // exercise the monthly floating-interest basis
    g.difficulty = 'clerk';
    const original = clean(g);
    const rates = localMonthlyRates(g);
    const old = structuredClone(g);
    const rng0 = new Rng(g.rngState);
    operate(old, rng0);
    // Shadow accumulator integrates but does not post. All days have the
    // same explicitly frozen inputs. Then compare with independent monthly
    // results; do not apply the shadow to the live treasury.
    let shadow = structuredClone(g);
    const length = daysIn(g.year, g.month);
    for (let d = 1; d <= length; d++) {
      shadow = { ...shadow, clock: { ...shadow.clock, day: d } };
      const before = clean(shadow);
      const ledger = accumulateLocalDay(shadow, rates);
      expect(clean(shadow)).toEqual(before);
      shadow = { ...shadow, operatingAccrual: ledger };
    }
    for (const [id, c] of Object.entries(old.companies)) {
      const row = shadow.operatingAccrual!.roads[id]!;
      const r = c.results.at(-1)!;
      near(row.revenue, r.revenue.local);
      near(row.runningCost, rates[id]!.runningCost);
      near(row.wear, rates[id]!.wear);
      near(row.posted, localNet(row));
      expect(shadow.companies[id]!.treasury).toBe(g.companies[id]!.treasury);
    }
    expect(clean(g)).toEqual(original);
    // Now use the identical accumulator in the authoritative path. The
    // residual settlement produces the same whole-month accounts and cash.
    let active = structuredClone(g);
    for (let d = 1; d <= length; d++) {
      active = accrueOperatingDay({ ...active, clock: { ...active.clock, day: d } });
    }
    const rng1 = new Rng(g.rngState);
    operate(active, rng1);
    let max = 0;
    for (const [id, c] of Object.entries(old.companies)) {
      const a = active.companies[id]!, b = c.results.at(-1)!, r = a.results.at(-1)!;
      for (const key of ['gross', 'runningCost', 'upkeep', 'expenses', 'interest', 'net', 'tonMiles', 'passengerMiles'] as const) {
        near(r[key], b[key]); max = Math.max(max, Math.abs(r[key] - b[key]));
      }
      near(a.treasury, c.treasury);
      expect(a.topFlows).toEqual(c.topFlows);
      expect(a.through).toEqual(c.through);
      expect(a.handed).toEqual(c.handed);
    }
    expect(active.density).toEqual(old.density);
    expect(rng1.state).toBe(rng0.state);
    expect(active.operatingAccrual).toBeUndefined();
    console.log(`Frozen-input reconciliation: ${Object.keys(old.companies).length} roads; max report difference $${max}`);
  });

  it('posts only fully elapsed days, never mutates an old snapshot, and restarts cleanly on opening', () => {
    let g = fresh();
    const initial = clean(g);
    const treasury = g.companies[ROAD]!.treasury;
    const history = g.companies[ROAD]!.results.length;
    const first = nextDay(g);
    expect(first.clock.day).toBe(2);
    expect(first.operatingAccrual?.days).toBe(1);
    expect(first.companies[ROAD]!.treasury - treasury).toBe(postedLocal(first, ROAD));
    expect(first.companies[ROAD]!.results).toHaveLength(history);
    expect(clean(g)).toEqual(initial);
    // Measure the actual ordinary and weekly ticks without instrumenting
    // the production scheduler or enforcing host-dependent timing limits.
    const times: number[] = [];
    g = first;
    while (g.clock.day < daysIn(g.year, g.month)) {
      const t = performance.now();
      g = nextDay(g);
      times.push(performance.now() - t);
    }
    times.sort((a,b) => a-b);
    console.log(`Live tick p50 ${times[Math.floor(times.length * 0.5)]!.toFixed(2)} ms; p95 ${times[Math.floor(times.length * 0.95)]!.toFixed(2)} ms (excluding month close)`);
    expect(g.operatingAccrual?.days).toBe(30);
    const next = nextDay(g);
    expect(next.clock.day).toBe(1);
    expect(next.operatingAccrual).toBeUndefined();
    expect(next.companies[ROAD]!.results.at(-1)?.month).toBe(1);
    expect(nextDay(next).operatingAccrual?.days).toBe(1);
  });

  it('uses a changed wage policy and a strike only for subsequent intervals', () => {
    let g = fresh();
    g.companies[ROAD]!.controller = PLAYER;
    g = until(g, 10);
    const before = g.operatingAccrual!.roads[ROAD]!;
    const prior = clean(before);
    const rate = localMonthlyRates(g)[ROAD]!;
    const changed = command(g, { type: 'setLabor', railroad: ROAD, policy: { kind: 'hours', value: 2 } });
    expect(changed).not.toBe(g);
    expect(changed.operatingAccrual!.roads[ROAD]).toEqual(prior);
    expect(localMonthlyRates(changed)[ROAD]!.runningCost).toBeGreaterThan(rate.runningCost);
    const struck = structuredClone(changed);
    struck.companies[ROAD]!.strike = 3;
    const afterRate = localMonthlyRates(struck)[ROAD]!;
    expect(afterRate.revenue).toBeCloseTo(localMonthlyRates(changed)[ROAD]!.revenue * 0.35, 6);
    const after = nextDay(struck);
    const row = after.operatingAccrual!.roads[ROAD]!;
    expect(row.revenue).toBeCloseTo(prior.revenue + afterRate.revenue / 31, 6);
    expect(row.runningCost).toBeCloseTo(prior.runningCost + afterRate.runningCost / 31, 6);
    expect(clean(before)).toEqual(prior);
    expect(after.companies[ROAD]!.treasury - struck.companies[ROAD]!.treasury).toBe(row.posted - prior.posted);
  });

  it('leaves lease cash on its monthly schedule and transfers net once', () => {
    const g = fresh();
    const lessor = g.companies[TARGET]!;
    lessor.lease = { to: ROAD, rental: 120_000, year: g.year, month: g.month };
    const before = lessor.treasury;
    let active = g;
    for (let d = 1; d <= 31; d++) active = accrueOperatingDay({ ...active, clock: { ...active.clock, day: d } });
    expect(active.operatingAccrual!.roads[TARGET]!.revenue).toBeGreaterThan(0);
    expect(postedLocal(active, TARGET)).toBe(0);
    expect(active.companies[TARGET]!.treasury).toBe(before);
    operate(active, new Rng(g.rngState));
    const net = active.companies[TARGET]!.results.at(-1)!.net;
    const a = active.companies[ROAD]!.treasury;
    expect(active.companies[TARGET]!.treasury).toBe(before + net);
    leasesMonth(active, []);
    expect(active.companies[TARGET]!.treasury).toBe(before + 10_000);
    expect(active.companies[ROAD]!.treasury).toBe(a + net - 10_000);
  });

  it('transfers a merged road’s previously earned and posted balances with its treasury', () => {
    const g = until(fresh(), 4);
    const a = g.operatingAccrual!.roads[ROAD]!, b = g.operatingAccrual!.roads[TARGET]!;
    const total = g.companies[ROAD]!.treasury + g.companies[TARGET]!.treasury;
    absorb(g, ROAD, TARGET, 'shares', []);
    expect(g.companies[TARGET]).toBeUndefined();
    expect(g.operatingAccrual!.roads[TARGET]).toBeUndefined();
    const row = g.operatingAccrual!.roads[ROAD]!;
    expect(row.revenue).toBe(a.revenue + b.revenue);
    expect(row.posted).toBe(a.posted + b.posted);
    expect(g.companies[ROAD]!.treasury).toBe(total);
    expect(snapTills(g)[ROAD]!.treasury).toBe(total - row.posted);
    expect(() => makeSave(g)).not.toThrow();
    const next = nextDay(g);
    expect(next.operatingAccrual!.roads[ROAD]!.revenue).toBeGreaterThan(row.revenue);
  });

  it('does not count cash already posted a second time in a receiver forecast', () => {
    let g = fresh();
    g.companies[ROAD]!.controller = PLAYER;
    g.companies[ROAD]!.treasury = -500_000;
    const w = { railroad: ROAD, flow: -100_000, turn: g.worthHistory.length };
    const before = receiverForecast(g, w)!;
    g = until(g, 7);
    expect(postedLocal(g, ROAD)).not.toBe(0);
    expect(receiverForecast(g, w)?.debt).toBe(before.debt);
  });

  it('loads and restores the posted ledger at the exact date, but never backfills a v3 month', () => {
    const live = until(fresh(), 21);
    expect(clean(parseSave(stringifySave(live)))).toEqual(clean(live));
    expect(clean(close(parseSave(stringifySave(live))))).toEqual(clean(close(live)));
    const old = fresh();
    old.clock.operations = 'legacy';
    const v3 = until(old, 12);
    delete v3.clock.operations;
    const migrated = readSave({ format: SAVE_FORMAT, version: 3, state: clean(v3) });
    expect(migrated.clock.operations).toBe('legacy');
    expect(migrated.clock.events).toBe('dated');
    expect(nextDay(migrated).operatingAccrual).toBeUndefined();
    const open = close(migrated);
    expect(open.clock.operations).toBeUndefined();
    expect(nextDay(open).operatingAccrual?.days).toBe(1);
    const save = makeSave(live);
    const bad = structuredClone(save);
    bad.state.operatingAccrual!.days--;
    expect(() => readSave(bad)).toThrow();
    const missing = structuredClone(save);
    delete missing.state.operatingAccrual;
    expect(() => readSave(missing)).toThrow();
    const cash = structuredClone(save);
    cash.state.operatingAccrual!.roads[ROAD]!.posted += 1e6;
    expect(() => readSave(cash)).toThrow();
  });

  it('keeps hypothetical full-year estimates separate from the live ledger', () => {
    const g = until(fresh(), 6);
    const before = clean(g);
    expect(firstYearEstimate(g, ROAD)?.gross).toBeGreaterThan(0);
    expect(clean(g)).toEqual(before);
  });

  it('keeps nonpilot games and the original monthly API on their old schedule', () => {
    const other = newRailGame('ny-central-1853', 271);
    expect(nextDay(other).operatingAccrual).toBeUndefined();
    expect(railStep(fresh(), { type: 'endTurn' }).operatingAccrual).toBeUndefined();
  });
});
