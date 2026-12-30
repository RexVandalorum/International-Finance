import { describe, expect, it } from 'vitest';
import { endTurn } from './month';
import { buildLines, newRailGame, type RailGameState } from './railGame';
import { Rng } from '../rng';
import { furnacesNow, regionMarketsMonth } from './regionMarkets';
import { parseSave, stringifySave } from './saveGame';

const months = (s: RailGameState, n: number) => { for (let i = 0; i < n; i++) s = endTurn(s); return s; };
const played = months(newRailGame('trunk-lines-1865', 7), 14);

describe('the markets count what works and builders really did', () => {
  it('give every rival works at work what it turned out last month', () => {
    // One that opened its doors only this month has nothing to show yet.
    const lastMonth = months(played, 5);
    const atWork = new Set((lastMonth.rivalWorks ?? []).filter((r) => r.building <= 0).map((r) => r.id));
    const open = (months(lastMonth, 1).rivalWorks ?? []).filter((r) => r.building <= 0 && !r.local && atWork.has(r.id));
    expect(open.length).toBeGreaterThan(0);
    for (const r of open) expect(r.made, r.name).toBeGreaterThanOrEqual(0);
  });

  it('count a rival colliery by its output, not its plant', () => {
    // Other men's colliery at a region's chief town, as capitalistsMonth would put one up.
    const region = Object.keys(played.regionMarkets!.goods.coal.rows)[0]!;
    const made = (tons?: number) => {
      const s = structuredClone(played);
      if (tons !== undefined) (s.rivalWorks ??= []).push({ id: 999, kind: 'colliery', city: region, name: 'Test Colliery', owner: 'capitalists', size: 3, building: 0, yield: 1, invested: 500_000, founded: [1865, 1], earn: 0, made: tons });
      regionMarketsMonth(s);
      return s.regionMarkets!.goods.coal.rows[region]!.made;
    };
    // A great colliery that sold nothing adds nothing to its region, whatever the size of its plant.
    expect(made(0)).toBeCloseTo(made(), 6);
    expect(made(30_000) - made(0)).toBeGreaterThan(10);
  });

  it('count the iron in the rails laid this month, and start each month afresh', () => {
    const s = structuredClone(played);
    const p = s.projects.find((x) => x.stage === 'building' && !x.held && !x.stalled && x.spent < x.cost);
    expect(p).toBeDefined();
    s.railsLaid = {};
    buildLines(s, new Rng(1), []);
    expect(s.railsLaid![p!.from] ?? 0).toBeGreaterThan(0);
    // A region's center is one of its towns.
    const region = Object.keys(played.regionMarkets!.goods.iron.rows)[0]!;
    const used = (miles: number) => {
      const g = structuredClone(played);
      g.railsLaid = { [region]: miles };
      regionMarketsMonth(g);
      expect(g.railsLaid).toEqual({});
      return g.regionMarkets!.goods.iron.rows[region]!.used;
    };
    expect(used(40)).toBeGreaterThan(used(0));
  });

  it('make no iron from coal a region went without', () => {
    const s = structuredClone(played);
    const id = Object.keys(s.regionMarkets!.goods.coal.rows)[0]!;
    const before = furnacesNow(s)[id]!;
    const row = s.regionMarkets!.goods.coal.rows[id]!;
    // Its buyers got half the coal they wanted.
    row.short = Math.max(1, row.used);
    row.used = row.short;
    expect(furnacesNow(s)[id]).toBeCloseTo(before / 2, 5);
  });

  it('come through a save', () => {
    const back = parseSave(stringifySave(played));
    expect(back.railsLaid).toEqual(played.railsLaid);
    expect(back.rivalWorks?.map((r) => r.made)).toEqual(played.rivalWorks?.map((r) => r.made));
  });
});
