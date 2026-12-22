import { describe, expect, it } from 'vitest';
import { financialProblem } from './actionValidation';
import { daysIn } from './calendar';
import { compareDates, dateAt } from './chronology';
import { strategicCount } from './strategicTrades';
import { weekOf } from './exchange';
import { exportFlows, cachedFlowKeys, newRailGame, RAIL_SCENARIOS, worldOf, type RailAction, type RailGameState } from './railGame';
import { closesMonth, command, nextDay, SimulationSession } from './scheduler';
import { parseSave, stringifySave } from './saveGame';
import { PauseGate, SPEEDS, type Speed } from '../../ui/rail/pauseGate';

const json = (g: RailGameState) => JSON.parse(JSON.stringify(g));
const stamp = (g: RailGameState) => [g.year, g.month, g.clock.day];
const period = (g: RailGameState) => g.year * 12 + g.month;
const SEED = 271;

/** Verify the normal scheduler, not an endTurn shortcut. Save validation
 * additionally checks chronology, current ledgers, shares, debt, calendar
 * cursors and report/close structure. */
function assertDay(before: RailGameState, after: RailGameState) {
  expect(after.clock.sequence).toBeGreaterThan(before.clock.sequence);
  if (closesMonth(before)) {
    expect(after.worthHistory.length).toBe(before.worthHistory.length + 1);
    expect(after.monthClose).toBeDefined();
    const close = after.monthClose!;
    expect([close.year, close.month, close.days]).toEqual([before.year, before.month, daysIn(before.year, before.month)]);
    expect(close.cash.closing).toBe(after.cash);
    if (close.cash.opening !== null) {
      expect(close.cash.unitemized).not.toBeNull();
      expect(Math.abs(close.cash.unitemized!)).toBeLessThan(0.01);
      const posted = Object.values(close.cash.lines).reduce((s, a) => s + a, 0);
      expect(Math.abs(close.cash.opening + posted + close.cash.unitemized! - after.cash)).toBeLessThan(0.01);
    }
    for (const r of Object.values(close.roads)) {
      expect(Math.abs(r.localPosted + r.settlement - r.operatingNet)).toBeLessThan(0.005);
    }
    if (!after.finished) {
      expect(period(after)).toBe(period(before) + 1);
      expect(after.clock.day).toBe(1);
    } else expect(after.clock.phase).toBe('monthClosed');
    expect(after.exchange?.week ?? 0).toBe(0);
  } else {
    expect(stamp(after)).toEqual([before.year, before.month, before.clock.day + 1]);
    expect(after.worthHistory.length).toBe(before.worthHistory.length);
    expect(after.exchange?.week ?? 0).toBe(weekOf(after.clock.day));
    expect(after.monthClose).toEqual(before.monthClose);
    // Every scenario and every sandbox runs on daily time.
    expect(after.operatingAccrual?.days).toBe(after.clock.day - 1);
    expect(after.constructionAccrual?.days).toBe(after.clock.day - 1);
    if (after.clock.day >= 8) expect(after.strategicLedger?.reviews).toBe(strategicCount(after.clock.day));
  }
  expect(financialProblem(after)).toBeNull();
  for (const p of after.projects) expect(p.spent).toBeLessThanOrEqual(p.cost + 0.005);
  for (const b of after.built) if (b.openedOn) expect(compareDates(b.openedOn, dateAt(after))).toBeLessThanOrEqual(0);
}

/** Clock speed only gates requests to the same single writer. The cloned
 * close path models transport, not actual wall time; browser tests exercise
 * the real inline worker and the production fallback. */
function replay(initial: RailGameState, speed: Speed) {
  const gate = new PauseGate();
  let publishes = 0;
  const session = new SimulationSession(structuredClone(initial), () => publishes++);
  const start = period(initial);
  const road = Object.keys(initial.companies)[0];
  const orders: Record<number, RailAction[]> = road ? {
    3: [{ type: 'buy', railroad: road, shares: 2 }],
    8: [{ type: 'sell', railroad: road, shares: 1 }, { type: 'buy', railroad: road, shares: 1 }],
    16: [{ type: 'buy', railroad: road, shares: 1 }],
  } : { 3: [{ type: 'found', name: 'Regression Railway', capital: 800000, publicShares: 8000 }] };
  const trace: number[][] = [];
  gate.play(speed);
  while (!session.state.finished && period(session.state) === start) {
    const day = session.state.clock.day;
    if (day === 3 || day === 8 || day === 16) {
      gate.pause();
      expect(gate.canTick).toBe(false);
      for (const action of orders[day] ?? []) session.submit(action);
      expect(session.state.clock.day).toBe(day);
      gate.play(speed);
    }
    if (day === 12 || day === 22) {
      const at = session.state;
      if (speed === 0.5 || speed === 4) session.replace(parseSave(stringifySave(at)));
      expect(stamp(session.state)).toEqual(stamp(at));
    }
    if (day === 15) {
      gate.sync(['picture', 'agent']);
      gate.play(speed);
      expect(gate.canTick).toBe(false);
      gate.resumeAfter(speed);
      gate.sync(['agent']);
      expect(gate.canTick).toBe(false);
      gate.resumeAfter(speed);
      gate.sync([]);
    }
    expect(gate.canTick).toBe(true);
    const before = session.state;
    const n = publishes;
    if (speed === 2 && closesMonth(before)) {
      // Delayed worker-response model; duplicate ticks/replies must not commit.
      let reply: ((next: RailGameState) => void) | undefined;
      session.tick((_s, done) => { reply = done; });
      expect(session.busy).toBe(true);
      session.tick(() => { throw new Error('second flight'); });
      expect(session.state).toBe(before);
      const result = structuredClone(nextDay(structuredClone(before)));
      reply!(result);
      reply!(result);
      expect(session.busy).toBe(false);
    } else session.tick((s, done) => done(nextDay(s)));
    expect(publishes).toBe(n + 1);
    assertDay(before, session.state);
    trace.push(stamp(session.state));
    expect(trace.length).toBeLessThanOrEqual(31);
  }
  expect(trace).toHaveLength(daysIn(initial.year, initial.month) - initial.clock.day + 1);
  expect(json(parseSave(stringifySave(session.state)))).toEqual(json(session.state));
  return { trace, state: json(session.state) };
}

describe('Step 3J release gates: normal daily ticks', () => {
  for (const scenario of RAIL_SCENARIOS) {
    it('has equivalent exact-date orders, pauses, transports and saves at ½×/1×/2×/4× in ' + scenario.id, () => {
      const initial = newRailGame(scenario.id, SEED);
      const baseline = replay(initial, 1);
      for (const speed of SPEEDS.filter(s => s !== 1)) expect(replay(initial, speed)).toEqual(baseline);
    }, 120_000);
  }
  it('replays a zero-road sandbox with a founding command; calendar remains open-ended', () => {
    const initial = newRailGame('trunk-lines-1865', SEED, { sandbox: { roads: 0, roadIds: [], cash: 5_000_000, history: 'random', endYear: null } });
    expect(Object.keys(initial.companies)).toHaveLength(0);
    const baseline = replay(initial, 1);
    expect(baseline.state.founded.length).toBeGreaterThan(0);
    expect(baseline.state.sandbox.endYear).toBeNull();
    for (const speed of SPEEDS.filter(s => s !== 1)) expect(replay(initial, speed)).toEqual(baseline);
  }, 120_000);

  it('queues commands during the close, and discards old queued commands on loading', () => {
    let g = newRailGame('trunk-lines-1865', SEED);
    while (!closesMonth(g)) g = nextDay(g);
    const purchase = { type: 'buy', railroad: 'hudson-river', shares: 1 } as const;
    const sale = { type: 'sell', railroad: purchase.railroad, shares: 1 } as const;
    let reply: ((s: RailGameState) => void) | undefined;
    const session = new SimulationSession(g, () => {});
    session.tick((_s, done) => { reply = done; });
    for (let i = 0; i < 32; i++) session.submit(i % 2 ? sale : purchase);
    expect(session.queuedCount).toBe(32);
    const closed = nextDay(g);
    let expected = closed;
    for (let i = 0; i < 32; i++) expected = command(expected, i % 2 ? sale : purchase);
    reply!(closed);
    expect(session.queuedCount).toBe(0);
    expect(json(session.state)).toEqual(json(expected));
    session.replace(g);
    session.tick((_s, done) => { reply = done; });
    session.submit(purchase);
    expect(session.replace(closed)).toBe(1);
    reply!(nextDay(g));
    expect(session.state).toBe(closed);
    expect(session.queuedCount).toBe(0);
  }, 120_000);

  it('reuses the route plan on unchanged track and names, invalidates it on a gauge change', () => {
    const g = newRailGame('trunk-lines-1865', SEED);
    const road = Object.keys(g.companies)[0]!;
    const original = worldOf(g);
    const plan = exportFlows(g)!;
    expect(cachedFlowKeys()).toContain(plan.key);
    expect(exportFlows(g, [plan.key])).toBeUndefined();
    expect(worldOf(g)).toBe(original);
    const renamed = { ...g, renamed: { ...g.renamed, [road]: { name: 'Regression Name', short: 'Regression' } } };
    expect(worldOf(renamed).flows).toBe(original.flows);
    expect(exportFlows(renamed, [plan.key])).toBeUndefined();
    const oldGauge = original.network.railroads.get(road)!.gauge;
    const changed: RailGameState = { ...g, gauges: { ...g.gauges, [road]: oldGauge === 'standard' ? 'broad' : 'standard' } };
    const updated = exportFlows(changed, [plan.key])!;
    expect(updated.key).not.toBe(plan.key);
    expect(worldOf(changed).flows).not.toBe(original.flows);
    expect(exportFlows(changed, [updated.key])).toBeUndefined();
    expect(worldOf(g).flows).toBe(original.flows);
  }, 120_000);
});
