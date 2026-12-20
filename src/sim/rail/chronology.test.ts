import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { daysIn } from './calendar';
import { datedNews, newsIdentity } from './chronology';
import { PLAYER } from './control';
import { assessWageStrike, reviewWageStrikes } from './events';
import { exchangeOf, shocksDue } from './exchange';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { command, nextDay } from './scheduler';
import { makeSave, readSave, parseSave, stringifySave, SAVE_FORMAT } from './saveGame';

const fresh = () => newRailGame('trunk-lines-1865', 271);
const until = (g: RailGameState, day: number): RailGameState => {
  while (!g.finished && g.clock.day < day) g = nextDay(g);
  return g;
};
const close = (g: RailGameState) => nextDay(until(g, daysIn(g.year, g.month)));
const shock = (g: RailGameState) => g.news.filter(n => n.text.includes('Black Friday.') || n.text.includes('Gold is run up to 162'));

describe('Step 3D dated event pilot', () => {
  it('commits the two Black Friday effects and notices on the 24th, exactly once through save and close', () => {
    const g = until({ ...fresh(), year: 1869, month: 9 }, 23);
    expect(shock(g)).toHaveLength(0);
    expect(g.events).not.toContain('black-friday');
    expect(shocksDue(g)).toHaveLength(1);
    const gold = exchangeOf(g).prices.gold!;
    const next = nextDay(parseSave(stringifySave(g)));
    expect(next.market).toBeCloseTo(g.market * 0.85);
    expect(exchangeOf(next).prices.gold).toBeCloseTo(gold * 1.2, 0);
    expect(shock(next)).toHaveLength(2);
    for (const n of shock(next)) {
      expect(n.day).toBe(24);
      expect(n.occurred).toEqual({ year: 1869, month: 9, day: 24 });
      expect(n.arrival).toEqual(n.occurred);
      expect(n.id).toBeTruthy();
    }
    expect(next.events.filter(x => x === 'black-friday')).toHaveLength(1);
    expect(shocksDue(next)).toHaveLength(0);
    const restored = parseSave(stringifySave(next));
    expect(close(restored)).toEqual(close(next));
    const closed = close(restored);
    expect(shock(closed)).toHaveLength(0);
    expect(closed.archive[0]!.items.filter(n => n.id && shock(next).some(x => x.id === n.id))).toHaveLength(2);
    expect(closed.events.filter(x => x === 'exchange-shock:gold:1869-9')).toHaveLength(1);
  });

  it('never exposes month-close completion before the track opens; notices arrive on day one', () => {
    let g = railStep(fresh(), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 8_000 });
    const id = g.founded[0]!.id;
    g.projects.push({ id: 'test-completion', railroad: id, owner: PLAYER, from: 'toledo', to: 'detroit', miles: 55,
      cost: 1, spent: 0, stage: 'building', monthsLeft: 0, months: 1 });
    g.clock.construction = 'legacy'; // exercise the retained monthly opening path
    g = until(g, 31);
    expect(g.built.some(x => x.railroad === id)).toBe(false);
    expect(g.news.some(n => n.text.includes('opens its line from Toledo to Detroit'))).toBe(false);
    const next = nextDay(g);
    expect(next.built.some(x => x.railroad === id)).toBe(true);
    const n = next.news.find(n => n.text.includes('opens its line from Toledo to Detroit'))!;
    expect(n).toBeDefined();
    expect(n.occurred).toEqual({ year: g.year, month: 1, day: 31 });
    expect(n.arrival).toEqual({ year: g.year, month: 2, day: 1 });
    expect(next.news.every(n => n.day === 1 && n.id)).toBe(true);
    expect(() => makeSave(next)).not.toThrow();
  });

  it('keeps an imported v2 month on its original schedule before turning on dated events', () => {
    const old = until({ ...fresh(), year: 1869, month: 9, clock: { ...fresh().clock, events: 'legacy' } }, 23);
    const { events: _mode, strikeReviewed: _review, ...clock } = old.clock;
    const migrated = readSave({ format: SAVE_FORMAT, version: 2, state: { ...old, clock } });
    expect(migrated.clock.events).toBe('legacy');
    expect(migrated.clock.day).toBe(23);
    const next = nextDay(migrated);
    expect(shock(next)).toHaveLength(0);
    const opened = close(next);
    expect(opened.clock.events).toBe('dated');
    expect(shock(opened)).toHaveLength(2);
    expect(shock(opened).every(n => n.day === 1)).toBe(true);
  });

  it('preserves the original strike probability across seeds without rerolling each day', () => {
    const g = fresh(), id = 'hudson-river', c = g.companies[id]!;
    c.controller = PLAYER; c.wages = 'cut'; c.wageLevel = -0.2; g.economy = 0.9;
    g.clock = { ...g.clock, day: 15, events: 'dated' };
    const samples = 4096;
    let legacy = 0, dated = 0;
    for (let seed = 1; seed <= samples; seed++) {
      c.strike = 0; g.seed = seed;
      const notices: RailNews[] = [];
      assessWageStrike(g, id, new Rng(seed), notices);
      if (c.strike) legacy++;
      c.strike = 0; delete g.clock.strikeReviewed;
      reviewWageStrikes(g, notices);
      if (c.strike) dated++;
      const previous = c.strike, length = notices.length;
      reviewWageStrikes(g, notices);
      expect(c.strike).toBe(previous);
      expect(notices).toHaveLength(length);
    }
    console.log(`Wage strike distribution: legacy ${legacy}/${samples}; dated ${dated}/${samples}`);
    expect(legacy / samples).toBeGreaterThan(0.01);
    expect(dated / samples).toBeGreaterThan(0.01);
    expect(Math.abs(dated - legacy) / samples).toBeLessThan(0.015);
  });

  it('keeps identical notices distinct, rejects duplicate IDs and impossible dates, and blocks external scheduled actions', () => {
    const g = fresh(), at = { year: g.year, month: g.month, day: 1 };
    const list = datedNews([{ kind: 'event', text: 'Identical.' }, { kind: 'event', text: 'Identical.' }], at, at, 'test');
    expect(newsIdentity(list, list[0]!, 1)).not.toBe(newsIdentity(list, list[1]!, 1));
    expect(() => makeSave({ ...g, news: [list[0]!, list[0]!] })).toThrow();
    expect(() => makeSave({ ...g, news: [{ ...list[0]!, occurred: { ...at, day: 2 } }] })).toThrow();
    expect(() => makeSave({ ...g, news: [{ ...list[0]!, day: 2, arrival: { ...at, day: 2 } }] })).toThrow();
    expect(command(g, { type: 'datedEvents' })).toBe(g);
  });
});
