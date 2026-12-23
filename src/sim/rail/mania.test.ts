import { describe, expect, it } from 'vitest';
import { eraOf } from './era';
import { CONGRESS, LEGISLATURES } from './politics';
import { cur } from './money';
import { RIVERS } from './rivers';
import { TOWNS } from './towns';
import { getRailScenario, newRailGame, railStep, worldOf } from './railGame';
import { chartersNeeded } from './charters';
import { INSTRUMENTS, listed } from './exchange';

describe('the Railway Mania', () => {
  it('fills the tables with Britain and puts America back after', () => {
    const g = newRailGame('railway-mania-1844', 3);
    expect(eraOf()).toBe('railway-mania-1844');
    expect(cur()).toBe('£');
    expect(CONGRESS).toBe('Parliament');
    expect(Object.keys(LEGISLATURES).sort()).toEqual(['England', 'Parliament', 'Scotland', 'Wales']);
    expect(RIVERS.some((r) => r.name === 'Thames')).toBe(true);
    expect(TOWNS.some((t) => t.name === 'Maidenhead')).toBe(true);
    expect(INSTRUMENTS.filter((i) => listed(g, i)).every((i) => i.scenario === 'railway-mania-1844')).toBe(true);
    getRailScenario('trunk-lines-1865');
    expect(cur()).toBe('$');
    expect(CONGRESS).toBe('Congress');
    expect(RIVERS.some((r) => r.name === 'Thames')).toBe(false);
    expect(TOWNS.some((t) => t.name === 'Maidenhead')).toBe(false);
  });

  it('every city and line on the British map is in England, Wales or Scotland', () => {
    const s = getRailScenario('railway-mania-1844');
    const ids = new Set(s.cities.map((c) => c.id));
    // Edge towns off the map, Dublin and Paris, are the exception.
    for (const c of s.cities.filter((t) => !t.edge)) expect(['England', 'Wales', 'Scotland']).toContain(c.state);
    for (const rr of s.railroads) for (const seg of rr.segments) {
      expect(ids.has(seg.from), `${rr.id} ${seg.from}`).toBe(true);
      expect(ids.has(seg.to), `${rr.id} ${seg.to}`).toBe(true);
    }
    for (const b of s.barons) for (const [road, from, to] of b.aims?.plans ?? []) {
      expect(s.railroads.some((r) => r.id === road), road).toBe(true);
      expect(ids.has(from) && ids.has(to), `${from} ${to}`).toBe(true);
    }
  });

  it('needs an Act for every new line, even inside a country already chartered', () => {
    const g = newRailGame('railway-mania-1844', 3);
    expect(chartersNeeded(g, 'london-birmingham', 'london', 'northampton')).toEqual(['England']);
  });

  it('plays five years without breaking, with the good lines paying', () => {
    let g = newRailGame('railway-mania-1844', 3);
    for (let i = 0; i < 60 && !g.finished; i++) g = railStep(g, { type: 'endTurn' });
    expect(g.year).toBeGreaterThanOrEqual(1848);
    expect(worldOf(g).scenario.id).toBe('railway-mania-1844');
    const paying = Object.values(g.companies).filter((c) => c.dividend > 0).length;
    expect(paying).toBeGreaterThan(Object.keys(g.companies).length / 2);
    for (const c of Object.values(g.companies)) expect(Number.isFinite(c.price)).toBe(true);
  });
});
