import { beforeAll, describe, expect, it } from 'vitest';
import { associationMonth, associationOf, caughtOdds, contested } from './association';
import { PLAYER } from './control';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { makeSave, readSave } from './saveGame';

let base: RailGameState;
let mine = '';
/** October 1875 in the South, with the pool just formed and one member's road yours since. */
beforeAll(() => {
  let g = newRailGame('south-1865', 7, { baron: 'mahone' });
  g = railStep(g, { type: 'endTurn' });
  g = structuredClone(g);
  Object.assign(g, { year: 1875, month: 10, cash: 5_000_000 });
  for (const c of Object.values(g.companies)) c.treasury = Math.max(c.treasury, 200_000);
  associationMonth(g, []);
  const p = associationOf(g)!;
  mine = [...p.members].sort((a, b) => contested(g, b, p.members) - contested(g, a, p.members))[0]!;
  g.companies[mine]!.controller = PLAYER;
  base = g;
});
const game = () => structuredClone(base);
const month = (g: RailGameState) => { g.month += 1; if (g.month > 12) { g.month = 1; g.year += 1; } const news: RailNews[] = []; associationMonth(g, news); return news; };
const total = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
const treasuries = (g: RailGameState) => Object.values(g.companies).reduce((s, c) => s + c.treasury, 0);

describe('the Southern rate pool', () => {
  it('divides the traffic into parts that add up to one', () => {
    const p = associationOf(base)!;
    expect(p.members.length).toBeGreaterThanOrEqual(5);
    expect(total(p.assoc.allot)).toBeCloseTo(1);
    for (const m of p.members) expect(p.assoc.deposit[m]).toBeGreaterThanOrEqual(0);
  });

  it('settles between its members without making or losing money', () => {
    const g = game();
    g.companies[mine]!.results.at(-1)!.gross *= 1.5;
    const before = treasuries(g);
    month(g);
    const p = associationOf(g)!;
    expect(treasuries(g)).toBeCloseTo(before, 0);
    // The road that drew more than its part pays.
    expect(p.assoc.last[mine]!.paid).toBeLessThan(0);
  });

  it('gives more in January to a road that carried more', () => {
    const g = game();
    const was = associationOf(g)!.assoc.allot[mine]!;
    g.companies[mine]!.results.at(-1)!.gross *= 1.5;
    for (let i = 0; i < 3; i++) month(g);
    expect(g.month).toBe(1);
    expect(associationOf(g)!.assoc.allot[mine]!).toBeGreaterThan(was);
  });

  it('puts out a road that cuts its open tariff, keeps its deposit and sets the others on it', () => {
    const g = game();
    g.companies[mine]!.rateIndex *= 0.8;
    const news = month(g);
    const p = associationOf(g)!;
    expect(p.members).not.toContain(mine);
    expect(p.assoc.barred[mine]).toBeGreaterThan(g.year * 12 + g.month);
    expect(news.find((n) => n.railroad === mine)?.pop).toBe('expelled');
    expect(total(p.assoc.allot)).toBeCloseTo(1);
  });

  it('leaves no part to a road whose rivals have gone', () => {
    const g = game();
    const p = associationOf(g)!;
    // Put out the largest members one by one, and each road left still carries traffic to divide.
    for (const id of [...p.members].slice(0, 6)) { g.companies[id]!.rateIndex *= 0.8; month(g); }
    const q = associationOf(g);
    for (const m of q?.members ?? []) {
      expect(contested(g, m, q!.members)).toBeGreaterThan(0);
      expect(q!.assoc.allot[m]!).toBeGreaterThan(0);
    }
  });

  it('finds out a road paying secret rebates sooner or later', () => {
    const g = game();
    expect(caughtOdds(g, mine)).toBe(0);
    g.rebates = { deals: [{ id: 1, railroad: mine, city: 'richmond', freight: 'merchandise', cut: 0.3, since: [1875, 10], paid: 0 }], next: 1 };
    expect(caughtOdds(g, mine)).toBeGreaterThan(0.03);
    let n = 0;
    while (associationOf(g)?.members.includes(mine) && n < 100) { month(g); n++; }
    expect(n).toBeLessThan(100);
    expect(associationOf(g)!.assoc.barred[mine]).toBeDefined();
  });

  it('gives the deposits back when a road leaves, and when Congress forbids it', () => {
    const g = game();
    const d = associationOf(g)!.assoc.deposit[mine]!;
    const next = railStep(g, { type: 'leavePool', railroad: mine });
    expect(next.companies[mine]!.treasury - g.companies[mine]!.treasury).toBeCloseTo(d);
    const before = treasuries(g) + total(associationOf(g)!.assoc.deposit);
    Object.assign(g, { year: 1887, month: 1 });
    month(g);
    expect(associationOf(g)).toBeUndefined();
    expect(treasuries(g)).toBeCloseTo(before, 0);
  });

  it('comes through a save', () => {
    const back = readSave(JSON.parse(JSON.stringify(makeSave(base))));
    expect(back!.pools).toEqual(base.pools);
  });
});
