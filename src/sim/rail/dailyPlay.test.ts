import { describe, expect, it } from 'vitest';
import { newRailGame, RAIL_SCENARIOS, type RailGameState } from './railGame';
import type { NewGameOptions } from './player';
import { historyDay } from './historyDays';
import { nextDay } from './scheduler';
import { parseSave, stringifySave } from './saveGame';

const clean = (g: unknown) => JSON.parse(JSON.stringify(g));
const SANDBOXES: [string, NewGameOptions][] = [
  ['made-up roads and dice history', { sandbox: { roads: 6, history: 'random', endYear: null } }],
  ['real history', { sandbox: { history: true, endYear: null } }],
];

/** Play by the day for some months, saving and loading in the middle of each. */
function play(g: RailGameState, months: number): RailGameState {
  const until = g.year * 12 + g.month + months;
  while (!g.finished && g.year * 12 + g.month < until) {
    g = nextDay(g);
    if (g.clock.day > 1 && !g.finished) {
      expect(g.operatingAccrual?.days).toBe(g.clock.day - 1);
      expect(g.constructionAccrual?.days).toBe(g.clock.day - 1);
    }
    if (g.clock.day === 17) {
      expect(g.strategicLedger?.reviews).toBe(2);
      const back = parseSave(stringifySave(g));
      expect(clean(back)).toEqual(clean(g));
      g = back;
    }
  }
  return g;
}

describe('daily time in the whole game', () => {
  for (const s of RAIL_SCENARIOS) {
    it(`runs by the day in ${s.id}`, () => { play(newRailGame(s.id, 11), 4); }, 120_000);
    for (const [what, opts] of SANDBOXES) it(`runs by the day in a sandbox of ${s.id} with ${what}`, () => { play(newRailGame(s.id, 12, opts), 3); }, 120_000);
  }

  it('brings history on its own day in every scenario that tells it, once', () => {
    const cases: [string, number, number, string, NewGameOptions?][] = [
      ['trunk-lines-1865', 1873, 9, 'panic-1873'], ['pacific-race-1864', 1869, 9, 'black-friday'], ['railway-mania-1844', 1847, 10, 'panic-1847'],
      ['ny-central-1853', 1861, 4, 'sumter'], ['indiana-1840', 1857, 8, 'in-panic-1857'], ['ny-central-1853', 1873, 9, 'us-panic-1873', { sandbox: { history: true, endYear: null } }],
    ];
    for (const [scenario, year, month, id, opts] of cases) {
      let g: RailGameState = { ...newRailGame(scenario, 5, opts), year, month };
      const day = historyDay(scenario, id)!;
      while (g.clock.day < day - 1) g = nextDay(g);
      expect(g.events, id).not.toContain(id);
      g = nextDay(g);
      expect(g.events.filter((e) => e === id), id).toHaveLength(1);
      expect(g.news.some((n) => n.kind === 'event' && n.occurred?.day === day), id).toBe(true);
      while (g.month === month) g = nextDay(g);
      expect(g.events.filter((e) => e === id), id).toHaveLength(1);
    }
  }, 120_000);

  it('dates history by its own year and month, never the first', () => {
    for (const s of RAIL_SCENARIOS) for (const id of ['black-friday', 'appomattox', 'deposit-day']) expect(historyDay(s.id, id)).toBeGreaterThan(1);
  });
});
