import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, stopOptions, stopProblem, worldOf, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A road of yours with a division that passes a village it does not stop at. */
function yours(): { g: RailGameState; id: string; from: string; to: string; village: string } {
  const g = newRailGame(SCENARIO, 5);
  const { network } = worldOf(g);
  for (const [id, rr] of network.railroads) {
    for (const s of rr.segments) {
      const o = stopOptions(g, id, s.from, s.to)[0];
      if (!o || !g.companies[id]) continue;
      g.companies[id]!.controller = 'player';
      g.companies[id]!.treasury = 5_000_000;
      g.companies[id]!.stakes = {};
      g.holdings[id] = Math.round(g.companies[id]!.shares * 0.6);
      return { g, id, from: s.from, to: s.to, village: o.town.name };
    }
  }
  throw new Error('no village near any line');
}

describe('adding a village stop to a line already built', () => {
  it('prices the depot and feeder and what the village would bring', () => {
    const { g, id, from, to, village } = yours();
    const o = stopOptions(g, id, from, to).find((x) => x.town.name === village)!;
    expect(o.cost).toBeGreaterThan(5_000);
    expect(o.business).toBeGreaterThan(0);
    expect(o.feeder).toBeGreaterThanOrEqual(1);
    expect(stopProblem(g, id, from, to, village)).toBeNull();
  });

  it('builds the depot, then the division stops there', () => {
    const { g: g0, id, from, to, village } = yours();
    const before = g0.companies[id]!.treasury;
    let g = railStep(g0, { type: 'addStop', railroad: id, from, to, village });
    expect(g.projects.some((p) => p.upgrade === 'stop' && p.stop === village)).toBe(true);
    expect(stopProblem(g, id, from, to, village)).toMatch(/being built/);
    g = run(g, 12);
    const seg = worldOf(g).network.railroads.get(id)?.segments.find((s) => (s.from === from && s.to === to) || (s.from === to && s.to === from));
    expect(seg?.stops).toContain(village);
    expect(stopOptions(g, id, from, to).some((o) => o.town.name === village)).toBe(false);
    expect(g.companies[id]!.invested).toBeGreaterThan(0);
    expect(before).toBeGreaterThan(0);
  });

  it('refuses a village that is not near the line', () => {
    const { g, id, from, to } = yours();
    expect(stopProblem(g, id, from, to, 'Nowhere At All')).toMatch(/far/);
  });

  it('puts the stop in order on a line built in this game', () => {
    const { g: g0, from, to, village } = yours();
    let g = railStep(g0, { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 8_000 });
    const id = g.founded[0]!.id;
    const miles = worldOf(g).network.railroads.values().next().value!.segments[0]!.miles;
    g.built.push({ railroad: id, from, to, miles, opened: g.year - 1 });
    expect(stopProblem(g, id, from, to, village)).toBeNull();
    g = railStep(g, { type: 'addStop', railroad: id, from, to, village });
    g = run(g, 12);
    const b = g.built.find((x) => x.railroad === id)!;
    expect(b.stops).toEqual([village]);
    expect(b.via?.length).toBe(1);
  });
});
