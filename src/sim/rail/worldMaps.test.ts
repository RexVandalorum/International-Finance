import { describe, expect, it } from 'vitest';
import { survey, surveyProblem } from './building';
import { officialsOf } from './charters';
import { endTurn } from './month';
import { hasPartyRecord } from './parties';
import { drawRoads, enterScenario, newRailGame, RAIL_SCENARIOS, worldOf } from './railGame';
import { madeRoads } from './sandboxSetup';
import { validateGame } from './saveGame';
import { STATE_FACTS } from './states';
import { WORLD_MAPS, worldWaters } from './worldMaps';

// The maps of the wider world, played in the sandbox alone.

const scenarioOf = (id: string) => RAIL_SCENARIOS.find((s) => s.id === id)!;

describe.each(WORLD_MAPS.map((m) => m.id))('the sandbox map %s', (id) => {
  const src = WORLD_MAPS.find((m) => m.id === id)!;
  const scenario = scenarioOf(id);

  it('is for the sandbox alone, with towns of its own', () => {
    expect(scenario.sandboxOnly).toBe(true);
    expect(new Set(scenario.cities.map((c) => c.id)).size).toBe(scenario.cities.length);
    const others = new Set(RAIL_SCENARIOS.filter((s) => s.id !== id).flatMap((s) => s.cities.map((c) => c.id)));
    expect(scenario.cities.filter((c) => others.has(c.id))).toEqual([]);
    for (const c of scenario.cities) expect(c.population, c.id).toBeGreaterThan(0);
  });

  it('puts every town under a government with a history and officials', () => {
    enterScenario(id);
    for (const s of new Set(scenario.cities.map((c) => c.state))) {
      expect(src.states[s], s).toBeDefined();
      expect(STATE_FACTS[s], s).toBeDefined();
      expect(hasPartyRecord(id, s), s).toBe(true);
      expect(new Set(officialsOf(s).map((o) => o.name)).size, s).toBe(3);
    }
    expect(Object.keys(src.states).filter((s) => !scenario.cities.some((c) => c.state === s))).toEqual([]);
  });

  it('lays no road across the sea, by history or by chance', () => {
    const state = newRailGame(id, 1);
    const { network } = worldOf(state);
    for (const r of [...scenario.railroads, ...madeRoads(scenario, 40, 7)]) {
      expect(r.chartered, r.name).toBeLessThanOrEqual(scenario.startYear);
      for (const s of r.segments) expect(survey(network, s.from, s.to), `${r.name}, ${s.from} to ${s.to}`).not.toBeNull();
    }
    for (const [a, b] of worldWaters(id)!.apart) {
      expect(network.cities.has(a) && network.cities.has(b), `${a} ${b}`).toBe(true);
      expect(survey(network, a, b)).toBeNull();
    }
  });

  it('plays two years with newcomers for rivals', () => {
    let state = newRailGame(id, 5, { sandbox: { rivals: 6, starters: 3, interval: 2, roadIds: drawRoads(scenario, 12, 3), history: true, calendar: scenario.startYear } });
    const roads = Object.keys(state.companies).length;
    expect(roads).toBeGreaterThan(5);
    // Each man at work from the first has a road of history, his own or one handed to him, and it stands once on the map.
    expect(new Set(Object.values(state.companies).map((c) => c.controller).filter((c) => c !== 'board' && c !== 'player')).size).toBe(3);
    expect(worldOf(state).network.railroads.size).toBe(roads);
    expect(state.news[0]!.text).not.toMatch(/The war is ending/);
    for (let i = 0; i < 24; i++) state = endTurn(state);
    expect(state.year).toBe(scenario.startYear + 2);
    expect(() => validateGame(JSON.parse(JSON.stringify(state)))).not.toThrow();
    const paying = Object.values(state.companies).filter((c) => c.receivership === 0);
    expect(paying.length).toBeGreaterThan(roads * 0.6);
  });
});

it('keeps the Channel between Dover and Calais', () => {
  const { network } = worldOf(newRailGame('world-europe', 1));
  const london = network.railroads.get('eu-north-western')!;
  expect(surveyProblem(network, london, [], 'eu-london', 'eu-calais')).toMatch(/^The English Channel lies in the way/);
});
