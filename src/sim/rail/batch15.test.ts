import { describe, expect, it } from 'vitest';
import { chartersNeeded, FEDERAL_DISTRICT } from './charters';
import { PLAYER } from './control';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { buildReport, reportDue } from './report';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { siteProblem, WORK_KINDS, WORKS, workProblem } from './works';
import { eighths } from './money';
import { topicOf } from '../../ui/rail/Ticker';

const start = () => newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
const run = (g: RailGameState, months: number) => { let s = g; for (let i = 0; i < months; i++) s = railStep(s, { type: 'endTurn' }); return s; };

describe('the diary', () => {
  it('writes up your private life most months, and never an evening with yourself', () => {
    const g = run(start(), 24);
    const diary = [g.news, ...g.archive.map((a) => a.items)].flat().filter((n) => n.kind === 'personal');
    expect(diary.length).toBeGreaterThan(6);
    expect(diary.length).toBeLessThan(30);
    expect(diary.some((n) => n.text.includes('the Commodore'))).toBe(false);
    expect(diary.every((n) => !n.text.includes('$'))).toBe(true);
  });
  it('plays whist with the Commodore when you are someone else', () => {
    let g = newRailGame(trunkLines1865.id, 5, { baron: 'garrett' });
    const seen: string[] = [];
    for (let i = 0; i < 120 && !seen.some((t) => t.includes('the Commodore')); i++) {
      g = railStep(g, { type: 'endTurn' });
      seen.push(...g.archive[0]!.items.filter((n) => n.kind === 'personal').map((n) => n.text));
    }
    expect(seen.some((t) => t.includes('the Commodore'))).toBe(true);
  });
});

describe('the report', () => {
  it('falls due monthly, at the quarter or in January', () => {
    const g = start();
    expect(reportDue(g, 'monthly')).toBe(false);
    const feb = run(g, 1);
    expect(reportDue(feb, 'monthly')).toBe(true);
    expect(reportDue(feb, 'quarterly')).toBe(false);
    const apr = run(feb, 2);
    expect(apr.month).toBe(4);
    expect(reportDue(apr, 'quarterly')).toBe(true);
    expect(reportDue(apr, 'yearly')).toBe(false);
    expect(reportDue(run(apr, 9), 'yearly')).toBe(true);
  });
  it('sums each of your roads over the period and your own account', () => {
    const g = run(start(), 6);
    const r = buildReport(g, 3);
    expect(r.months).toBe(3);
    expect(r.from.month).toBe(4);
    expect(r.to.month).toBe(6);
    const mine = Object.keys(g.companies).filter((id) => g.companies[id]!.controller === PLAYER);
    expect(r.roads.map((x) => x.id).sort()).toEqual([...mine].sort());
    const road = r.roads[0]!;
    const c = g.companies[road.id]!;
    expect(road.now.gross).toBe(c.results.slice(-3).reduce((s, x) => s + x.gross, 0));
    expect(road.before!.gross).toBe(c.results.slice(-6, -3).reduce((s, x) => s + x.gross, 0));
    expect(road.priceBefore).toBe(c.priceHistory.at(-4));
    expect(r.worth - r.worthBefore).toBeCloseTo(g.worthHistory.at(-1)! - g.worthHistory.at(-4)!, -2);
    expect(r.diary.every((d) => d.month >= 4 && d.month <= 6)).toBe(true);
  });
});

describe('the tape', () => {
  it('prints prices in eighths', () => {
    expect(eighths(62.625)).toBe('62⅝');
    expect(eighths(100)).toBe('100');
    expect(eighths(0.5)).toBe('½');
    expect(eighths(11.999)).toBe('12');
  });
  it('sorts news by topic and leaves the small things off', () => {
    const g = start();
    const { network } = worldOf(g);
    expect(topicOf({ kind: 'personal', text: 'Saw Edwin Booth play Hamlet.' }, g, network)).toBe('personal');
    expect(topicOf({ kind: 'event', text: 'Panic. Jay Cooke and Company closes its doors.' }, g, network)).toBe('big');
    expect(topicOf({ kind: 'season', text: 'The canal is closed by ice.' }, g, network)).toBeNull();
    expect(topicOf({ kind: 'rivals', text: 'Jay Gould buys into the Wabash.' }, g, network)).toBe('barons');
    expect(topicOf({ kind: 'dividend', text: 'Your Harlem raises its dividend.' }, g, network)).toBe('yours');
  });
});

describe('Washington and the works of the country', () => {
  it('puts the capital on the map in place of Alexandria, under Congress', () => {
    const g = start();
    const { network } = worldOf(g);
    const dc = network.cities.get('alexandria')!;
    expect(dc.name).toBe('Washington, D.C.');
    expect(dc.state).toBe(FEDERAL_DISTRICT);
    expect(g.legislatures[FEDERAL_DISTRICT]).toBeUndefined();
    expect(chartersNeeded(g, 'baltimore-ohio', 'baltimore', 'alexandria')).toEqual([]);
    expect(chartersNeeded(g, 'harlem', 'alexandria', 'richmond-va')).toEqual(['Virginia']);
  });
  it('lets a road build a mine, a mill or tanks only where the country yields them', () => {
    const g = start();
    const { network } = worldOf(g);
    const cities = [...network.cities.values()];
    for (const k of WORK_KINDS) {
      const needs = WORKS[k].needs;
      if (!needs) continue;
      const here = cities.find((c) => c.industry === needs)!;
      const not = cities.find((c) => c.industry !== needs)!;
      expect(here, needs).toBeTruthy();
      expect(siteProblem(here, k)).toBeNull();
      expect(siteProblem(not, k)).toBeTruthy();
    }
    const coal = cities.find((c) => c.industry === 'coal')!;
    const rr = [...network.railroads.values()].find((r) => r.segments.some((s) => s.from === coal.id || s.to === coal.id))!;
    g.companies[rr.id]!.controller = PLAYER;
    g.companies[rr.id]!.treasury = 5_000_000;
    g.holdings[rr.id] = Math.ceil(g.companies[rr.id]!.shares * 0.6);
    g.companies[rr.id]!.stakes = {};
    expect(workProblem(g, rr.id, coal.id, 'colliery')).toBeNull();
    let next = railStep(g, { type: 'orderWork', railroad: rr.id, city: coal.id, kind: 'colliery' });
    expect(next.works?.some((w) => w.kind === 'colliery')).toBe(true);
    next = run(next, WORKS.colliery.months + 1);
    expect(next.facilities?.some((f) => f.kind === 'colliery' && f.city === coal.id)).toBe(true);
  });
});
