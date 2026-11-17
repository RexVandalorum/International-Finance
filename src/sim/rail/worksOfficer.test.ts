import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { worldOf } from './railGame';
import { WORKS } from './works';
import { worksBudget, worksOfficerMonth, worksWanted } from './worksOfficer';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A game where you run a road with a year of results and money in its treasury, its works left to the engineers. */
function yours(budget: number): { g: RailGameState; id: string } {
  let g = run(newRailGame(SCENARIO, 5), 12);
  g = structuredClone(g);
  const rr = worldOf(g).network.scenario.railroads.find((r) => r.segments.length > 2)!;
  const c = g.companies[rr.id]!;
  c.controller = 'player';
  c.treasury = 8_000_000;
  c.worksBudget = budget;
  g.works = (g.works ?? []).filter((w) => w.railroad !== rr.id);
  return { g, id: rr.id };
}

describe('works left to the engineers', () => {
  it('finds works that pay on a road with business', () => {
    const { g, id } = yours(1);
    const wanted = worksWanted(g, id, 0.9);
    expect(wanted.length).toBeGreaterThan(0);
    for (const p of wanted.filter((w) => w.kind !== 'housing')) expect(p.gain * WORKS[p.kind].payback).toBeGreaterThanOrEqual(p.cost * 0.95);
  });

  it('lets a contract within the budget on its own, and counts it against the year', () => {
    const { g, id } = yours(3);
    const s = structuredClone(g);
    const room = worksBudget(s, id).room;
    const cheapest = Math.min(...worksWanted(s, id, 0.5).map((p) => p.cost));
    expect(room).toBeGreaterThanOrEqual(cheapest);
    worksOfficerMonth(s, []);
    const mine = (s.works ?? []).filter((w) => w.railroad === id && w.auto);
    expect(mine).toHaveLength(1);
    expect(mine[0]!.cost).toBeLessThanOrEqual(room);
    expect(worksBudget(s, id).spent).toBe(mine[0]!.cost);
  });

  it('asks before every work when there is no budget, and you can fund it', () => {
    const { g, id } = yours(0);
    const s = structuredClone(g);
    const news: Parameters<typeof worksOfficerMonth>[1] = [];
    worksOfficerMonth(s, news);
    expect((s.works ?? []).filter((w) => w.railroad === id)).toHaveLength(0);
    const ask = s.worksAsks!.find((a) => a.railroad === id)!;
    expect(ask).toBeDefined();
    expect(news.some((n) => n.kind === 'advice' && n.railroad === id && n.tab === 'construction')).toBe(true);
    const funded = railStep(s, { type: 'fundWork', railroad: id, city: ask.city, kind: ask.kind });
    expect(funded.worksAsks!.some((a) => a.railroad === id)).toBe(false);
    expect(funded.works!.some((w) => w.railroad === id && w.city === ask.city && w.kind === ask.kind)).toBe(true);
  });

  it('does not ask again for a year about a work put off', () => {
    const { g, id } = yours(0);
    let s = structuredClone(g);
    worksOfficerMonth(s, []);
    const ask = s.worksAsks!.find((a) => a.railroad === id)!;
    s = railStep(s, { type: 'deferWork', railroad: id, city: ask.city, kind: ask.kind });
    expect(s.worksAsks!.some((a) => a.railroad === id)).toBe(false);
    expect(worksWanted(s, id, 0.5).some((p) => p.city === ask.city && p.kind === ask.kind)).toBe(false);
    // Asked again in a while, but for something else.
    s = run(s, 5);
    expect((s.worksAsks ?? []).some((a) => a.railroad === id && a.city === ask.city && a.kind === ask.kind)).toBe(false);
  });

  it('only funds what was asked for', () => {
    const { g, id } = yours(0);
    const s = railStep(g, { type: 'fundWork', railroad: id, city: worldOf(g).network.railroads.get(id)!.segments[0]!.from, kind: 'yard' });
    expect(s).toBe(g);
  });

  it('leaves rival roads alone', () => {
    const { g, id } = yours(3);
    const s = structuredClone(g);
    worksOfficerMonth(s, []);
    expect((s.works ?? []).filter((w) => w.auto && w.railroad !== id)).toHaveLength(0);
    expect((s.worksAsks ?? []).filter((a) => a.railroad !== id)).toHaveLength(0);
  });
});
