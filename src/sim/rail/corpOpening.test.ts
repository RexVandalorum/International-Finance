import { describe, expect, it } from 'vitest';
import { CORP_POSTS, corpOfficeCost, corpOpen, officersOf, staffed } from './corpOfficers';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { vesselCost } from './shipping';

const SCENARIO = 'trunk-lines-1865';

function slate(g: RailGameState, kind: 'works' | 'line', id: number): RailGameState {
  for (const post of CORP_POSTS) g = railStep(g, { type: 'hireCorpOfficer', kind, id, post, candidate: 0 });
  return g;
}

describe('officers of a new company', () => {
  it('draw no pay while a works is building, and are paid once it opens', () => {
    let g = structuredClone(newRailGame(SCENARIO, 4));
    g.cash = 5_000_000;
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    const id = g.industries![0]!.id;
    let bare = g;
    g = slate(g, 'works', id);
    expect(Object.keys(officersOf(g, 'works', id) ?? {})).toHaveLength(CORP_POSTS.length);
    expect(corpOpen(g.industries![0]!)).toBe(false);
    expect(corpOfficeCost(staffed(g, g.industries![0]!), 0)).toBe(0);
    // Month for month, cash runs the same as a works with no officers at all.
    while (g.industries![0]!.building > 0) {
      g = railStep(g, { type: 'endTurn' });
      bare = railStep(bare, { type: 'endTurn' });
      expect(g.cash).toBeCloseTo(bare.cash, 0);
    }
    g = railStep(g, { type: 'endTurn' });
    const w = g.industries![0]!;
    expect(corpOpen(w)).toBe(true);
    expect(w.books.at(-1)!.office).toBeGreaterThan(0);
  });

  it('draw no pay while a line has no boat afloat, and are paid once one is launched', () => {
    let g = { ...structuredClone(newRailGame(SCENARIO, 3)), cash: 1_000_000 };
    g = railStep(g, { type: 'foundLine', kind: 'river', home: 'pittsburgh', calls: ['cincinnati'], cls: 'packet', capital: vesselCost(g, 'packet') + 100_000 });
    const id = g.shippingLines![0]!.id;
    g = slate(g, 'line', id);
    expect(corpOpen(g.shippingLines![0]!)).toBe(false);
    while (g.shippingLines![0]!.fleet.every((v) => v.building)) {
      const before = g.shippingLines![0]!.treasury;
      g = railStep(g, { type: 'endTurn' });
      const l = g.shippingLines![0]!;
      if (l.fleet.some((v) => !v.building)) break;
      expect(l.books.at(-1)?.office ?? 0).toBe(0);
      expect(l.treasury).toBe(before);
    }
    g = railStep(g, { type: 'endTurn' });
    const l = g.shippingLines![0]!;
    expect(corpOpen(l)).toBe(true);
    expect(l.books.at(-1)!.office).toBeGreaterThan(0);
  });
});
