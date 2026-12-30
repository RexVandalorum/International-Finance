import { describe, expect, it } from 'vitest';
import { financialProblem } from './actionValidation';
import { familyName, GERMANY, INTEREST, JAPAN, MANIA } from './era';
import { endTurn } from './month';
import { drawRoads, getRailScenario, newRailGame, type RailGameState } from './railGame';
import { calendarFirst } from './sandbox';
import { madeBarons, madeRoads } from './sandboxSetup';
import { validateGame } from './saveGame';

// Britain, Germany and Japan in the sandbox: their own money and men, on a calendar of your choosing.

const play = (g: RailGameState, months: number) => {
  for (let i = 0; i < months; i++) {
    g = endTurn(g);
    expect(financialProblem(g)).toBeNull();
  }
  expect(() => validateGame(JSON.parse(JSON.stringify(g)))).not.toThrow();
  return g;
};

describe.each([MANIA, INTEREST, GERMANY, JAPAN])('a sandbox on the map of %s', (id) => {
  const scenario = getRailScenario(id);

  it('opens on a moved calendar with newcomers and a few roads, and plays a year', () => {
    const calendar = scenario.startYear + 12;
    let g = newRailGame(id, 7, { name: 'Tester', background: 'speculator', sandbox: { calendar, rivals: scenario.barons.length + 3, starters: 3, interval: 2, roadIds: drawRoads(scenario, Math.min(5, scenario.railroads.length), 3) } });
    expect(g.year).toBe(calendar);
    expect(g.sandbox?.shift).toBe(12);
    expect(g.news[0]!.text).toMatch(/The calendar and the roads are your own/);
    g = play(g, 12);
    expect(g.year).toBe(calendar + 1);
  }, 120000);

  it('opens with roads of chance and history by the dice', () => {
    play(newRailGame(id, 3, { name: 'Tester', background: 'speculator', sandbox: { calendar: scenario.startYear, roadKind: 'random', roads: 6, rivals: 3, starters: 3, history: 'random' } }), 12);
  }, 120000);

  it('makes up men and railways of the country', () => {
    const men = madeBarons(scenario, 6, 11, scenario.startYear);
    expect(new Set(men.map((b) => familyName(b.name))).size).toBe(6);
    expect(men.every((b) => !/the Street/.test(b.blurb ?? ''))).toBe(true);
    expect(madeRoads(scenario, 4, 11).every((r) => / Railway$/.test(r.name))).toBe(true);
  });
});

it('opens Japan no earlier than its first railroad', () => {
  expect(calendarFirst(JAPAN)).toBe(1872);
  expect(newRailGame(JAPAN, 1, { sandbox: { calendar: 1840 } }).year).toBe(1872);
  expect(madeBarons(getRailScenario(JAPAN), 3, 5, 1881).every((b) => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(b.name))).toBe(true);
}, 120000);
