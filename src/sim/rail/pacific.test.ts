import { describe, expect, it } from 'vitest';
import { eraOf } from './era';
import { LEGISLATURES } from './politics';
import { RIVERS } from './rivers';
import { TOWNS } from './towns';
import { getRailScenario, newRailGame, railStep, worldOf } from './railGame';
import { raceEntrants, raceSummary } from './race';

const ID = 'pacific-race-1864';

describe('the race to the Pacific', () => {
  it('fills the tables with the West and puts the East back after', () => {
    newRailGame(ID, 3);
    expect(eraOf()).toBe(ID);
    expect(LEGISLATURES['Nebraska']).toBeDefined();
    expect(LEGISLATURES['California']).toBeDefined();
    expect(RIVERS.some((r) => r.name === 'Missouri River')).toBe(true);
    expect(TOWNS.some((t) => t.name === 'Grand Island')).toBe(true);
    getRailScenario('trunk-lines-1865');
    expect(LEGISLATURES['Nebraska']).toBeUndefined();
    expect(RIVERS.some((r) => r.name === 'Missouri River')).toBe(false);
  });

  it('every line and plan runs between cities on the map', () => {
    const s = getRailScenario(ID);
    const ids = new Set(s.cities.map((c) => c.id));
    expect(ids.size).toBe(s.cities.length);
    for (const rr of s.railroads) for (const seg of rr.segments) {
      expect(ids.has(seg.from), `${rr.id} ${seg.from}`).toBe(true);
      expect(ids.has(seg.to), `${rr.id} ${seg.to}`).toBe(true);
    }
    for (const b of s.barons) for (const [road, from, to] of b.aims?.plans ?? []) {
      expect(s.railroads.some((r) => r.id === road), road).toBe(true);
      expect(ids.has(from) && ids.has(to), `${from} ${to}`).toBe(true);
    }
    for (const p of s.race!.ports) expect(ids.has(p), p).toBe(true);
    for (const r of s.race!.westernRoads) expect(s.railroads.some((x) => x.id === r), r).toBe(true);
  });

  it('starts with the race open: eastern lines entered and nobody across', () => {
    const g = newRailGame(ID, 3);
    const entrants = raceEntrants(g);
    expect(entrants.length).toBeGreaterThan(3);
    expect(entrants.every((e) => !e.at)).toBe(true);
  });

  it('pays the western roads as they build, and the race is won and the continent spanned', () => {
    let g = newRailGame(ID, 3);
    let paid = 0;
    for (let i = 0; i < 12 * 8 && !g.finished; i++) {
      g = railStep(g, { type: 'endTurn' });
      paid = Math.max(paid, g.race?.owed?.['union-pacific'] ?? 0);
    }
    expect(worldOf(g).scenario.id).toBe(ID);
    expect(paid).toBeGreaterThan(1_000_000);
    expect(g.race?.winner).toBeDefined();
    expect(g.race?.spanned).toBeDefined();
    expect(raceSummary(g)?.value).toMatch(/^Won by the /);
    for (const c of Object.values(g.companies)) expect(Number.isFinite(c.price)).toBe(true);
  }, 120_000);
});
