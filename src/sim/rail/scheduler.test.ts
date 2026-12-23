import { describe, expect, it } from 'vitest';
import { daysIn } from './calendar';
import { command, nextDay, SimulationSession } from './scheduler';
import { newRailGame, railStep, RAIL_SCENARIOS, type RailGameState } from './railGame';
import { makeSave, parseSave, readSave, SAVE_FORMAT, stringifySave } from './saveGame';

const fresh = () => newRailGame('trunk-lines-1865', 271);
const purchase = { type: 'buy', railroad: 'hudson-river', shares: 1 } as const;
const clean = (state: RailGameState) => JSON.parse(JSON.stringify(state));
function until(state: RailGameState, day: number): RailGameState {
  while (!state.finished && state.clock.day < day) state = nextDay(state);
  return state;
}

describe('authoritative simulation calendar', () => {
  it('opens weeks on 8, 15 and 22; closes exactly once in the original settlement order', () => {
    const initial = fresh();
    const saved = clean(initial);
    let state = initial;
    const length = daysIn(state.year, state.month);
    for (let day = 2; day <= length; day++) {
      const before = state;
      state = nextDay(state);
      expect(state.clock.day).toBe(day);
      expect(state.exchange?.week ?? 0).toBe(Math.min(3, Math.floor((day - 1) / 7)));
      expect(state.worthHistory).toEqual(initial.worthHistory);
      expect(state.operatingAccrual?.days).toBe(day - 1);
      // Daily local cash can change; the monthly result is still not published.
      expect(state.companies[purchase.railroad]!.results).toEqual(before.companies[purchase.railroad]!.results);
    }
    expect(clean(initial)).toEqual(saved);
    const closed = nextDay(state);
    expect(closed.clock.day).toBe(1);
    expect(closed.clock.phase).toBe('open');
    expect(closed.exchange?.week).toBe(0);
    expect(closed.worthHistory.length).toBe(initial.worthHistory.length + 1);
    const legacy = railStep(state, { type: 'endTurn' });
    expect(closed).toEqual(legacy);
    expect(nextDay(closed).worthHistory).toEqual(closed.worthHistory);
  });

  it('handles Gregorian boundaries, including leap-year February and December', () => {
    expect(daysIn(1900, 2)).toBe(28);
    expect(daysIn(2000, 2)).toBe(29);
    for (const [year, month, count, nextYear, nextMonth] of [
      [1868, 2, 29, 1868, 3], [1865, 2, 28, 1865, 3], [1865, 4, 30, 1865, 5], [1865, 12, 31, 1866, 1],
    ] as const) {
      const state = until({ ...fresh(), year, month }, count);
      expect(state.clock.day).toBe(count);
      const next = nextDay(state);
      expect([next.year, next.month, next.clock.day]).toEqual([nextYear, nextMonth, 1]);
    }
  });

  it('rejects external calendar shortcuts and preserves the exact state on invalid commands', () => {
    const state = fresh();
    expect(command(state, { type: 'endTurn' })).toBe(state);
    expect(command(state, { type: 'exchangeWeek', week: 3 })).toBe(state);
    expect(command(state, { ...purchase, shares: -1 })).toBe(state);
    const bought = command(until(state, 12), purchase);
    expect(bought.clock.day).toBe(12);
    expect(bought.holdings[purchase.railroad]).toBe(1);
  });

  for (const scenario of RAIL_SCENARIOS) {
    it('replays the same dated commands and save/reload in ' + scenario.id, () => {
      const original = newRailGame(scenario.id, 271);
      const id = Object.keys(original.companies)[0]!;
      let live = original, reloaded = original;
      const length = daysIn(original.year, original.month);
      for (let day = 1; day <= length; day++) {
        if (day === 3 || day === 16) {
          const action = { type: 'buy', railroad: id, shares: 1 } as const;
          live = command(live, action);
          reloaded = command(reloaded, action);
        }
        if (day === 12 || day === 22) reloaded = parseSave(stringifySave(reloaded));
        live = nextDay(live);
        reloaded = nextDay(reloaded);
      }
      expect(clean(reloaded)).toEqual(clean(live));
    });
  }
});

describe('saved calendar', () => {
  it('turns away older and newer saves with a plain message, and drops marks left by the old monthly rules', () => {
    const state = until(fresh(), 9);
    for (const old of [state, { format: SAVE_FORMAT, version: 6, state }]) expect(() => readSave(old)).toThrow('older version');
    expect(() => readSave({ format: SAVE_FORMAT, version: 8, state })).toThrow('newer version');
    expect(() => readSave({ hello: 1 })).toThrow('not an Iron Barons');
    const { operatingAccrual: _o, constructionAccrual: _c, strategicLedger: _s, ...rest } = clean(state);
    const marked = readSave({ format: SAVE_FORMAT, version: 7, state: { ...rest, clock: { day: 9, phase: 'open', sequence: 4, events: 'legacy', legacyMonth: true } } });
    expect(marked.clock).toEqual({ day: 9, phase: 'open', sequence: 4 });
    const end = nextDay(until(marked, 31));
    expect(nextDay(end).operatingAccrual?.days).toBe(1);
  });

  it('rejects a bad date, cursor, phase, sequence or absent v7 clock', () => {
    const state = until(fresh(), 15);
    const save = makeSave(state);
    expect(save.version).toBe(7);
    for (const clock of [
      undefined, { ...state.clock, day: 0 }, { ...state.clock, day: 32 },
      { ...state.clock, day: 8 }, { ...state.clock, sequence: -1 },
      { ...state.clock, sequence: 1.5 }, { ...state.clock, phase: 'monthClosed' },
    ]) {
      expect(() => readSave({ ...save, state: { ...state, clock } })).toThrow();
    }
  });
});

describe('single-writer simulation session', () => {
  it('commits one asynchronous tick, revalidates queued commands in order, and ignores duplicate replies', () => {
    const state = until(fresh(), 31);
    const seen: RailGameState[] = [];
    const refused: string[] = [];
    const session = new SimulationSession(state, s => seen.push(s), undefined, a => refused.push(a.type));
    let reply: ((s: RailGameState) => void) | undefined;
    let calls = 0;
    session.tick((_s, done) => { calls++; reply = done; });
    session.tick(() => { calls++; });
    session.submit(purchase);
    session.submit({ type: 'sell', railroad: purchase.railroad, shares: 1 });
    session.submit({ ...purchase, shares: 0 });
    expect(session.state).toBe(state);
    expect(session.queuedCount).toBe(3);
    const next = nextDay(state);
    reply!(next);
    reply!(next);
    expect(calls).toBe(1);
    expect(seen).toHaveLength(1);
    expect(refused).toEqual(['buy']);
    expect(session.state).toEqual(command(command(next, purchase), { type: 'sell', railroad: purchase.railroad, shares: 1 }));
  });

  it('says so when the books turn a move away, and does not block every move after a fault already there', () => {
    const told: (string | undefined)[] = [];
    const g = fresh();
    const session = new SimulationSession(g, () => {}, undefined, (_a, why) => told.push(why));
    session.submit({ ...purchase, shares: NaN });
    expect(told).toHaveLength(1);
    expect(told[0]).toContain('could not be read');
    expect(session.state).toBe(g);
    const faulty = structuredClone(g);
    faulty.companies['erie']!.stakes = { ...faulty.companies['erie']!.stakes, board: 10.5 };
    session.replace(faulty);
    session.submit(purchase);
    expect(told).toHaveLength(1);
    expect(session.state.holdings[purchase.railroad]).toBe(1);
  });

  it('does not commit an old reply after replace; a failed tick preserves the date and queued moves', () => {
    const original = fresh();
    const replacement = until(fresh(), 12);
    const session = new SimulationSession(original, () => {});
    let reply: ((s: RailGameState) => void) | undefined;
    session.tick((_s, done) => { reply = done; });
    session.submit(purchase);
    expect(session.replace(replacement)).toBe(1);
    reply!(nextDay(original));
    expect(session.state).toBe(replacement);
    session.tick((_s, _done, fail) => {
      session.submit(purchase);
      fail(new Error('worker failed'));
    });
    expect(session.state).toEqual(command(replacement, purchase));
    expect(session.busy).toBe(false);
    session.tick((s, done) => done(nextDay(s)));
    expect(session.state.clock.day).toBe(13);
  });
});
