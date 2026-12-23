import { beforeAll, describe, expect, it } from 'vitest';
import { BOARD, countVotes, inTrust, PLAYER } from './control';
import { cottonMix, cottonMonth, cottonTown } from './cotton';
import { gaugeDayMonth, newRoadGauge, southernPerMile } from './gaugeDay';
import { orderRegauge, regaugeMonth, regaugeProblem } from './gauge';
import { mineralRoadsMonth } from './mineralRoads';
import { assessmentProblem, awaitsMorgan, morganMonth, owedOn, southernSystem, southGoals } from './morgan';
import { NEW_TRADES, newSouthMonth } from './newSouth';
import { newRailGame, putInReceiver, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { findAt } from './resources';
import { makeSave, readSave } from './saveGame';
import { SEASON } from './traffic';
import { buildNetwork } from './network';

const YOURS = 'richmond-danville';
const NEXT = 'charlotte-sc';

let base: RailGameState;
beforeAll(() => {
  base = newRailGame('south-1865', 7, { baron: 'mahone' });
  base.cash = 50_000_000;
});
const at = (year: number, month: number) => Object.assign(structuredClone(base), { year, month });
const reads = (g: RailGameState) => { const s = readSave(makeSave(g)); expect(s).toBeTruthy(); return s; };
const run = (f: (g: RailGameState, n: RailNews[]) => void, g: RailGameState) => { const n: RailNews[] = []; f(g, n); return n; };

describe('the day the South changed its gauge', () => {
  const broad = (g: RailGameState) => [...worldOf(g).network.railroads.values()].filter((r) => r.gauge === 'broad' && r.segments.length).map((r) => r.id);
  const own = (g: RailGameState) => { const id = broad(g)[0]!; g.companies[id]!.controller = PLAYER; g.companies[id]!.treasury = 9_000_000; return id; };

  it('makes the change cheaper once the day is spoken of, and new roads broad until it comes', () => {
    const g = at(1886, 1);
    const id = own(g);
    expect(southernPerMile(g, id)!).toBeLessThan(southernPerMile(at(1884, 1), id)! / 2);
    expect(newRoadGauge(g)).toBe('broad');
    expect(newRoadGauge(at(1887, 1))).toBe('standard');
  });

  it('holds a paid-up road for the day, then moves it with the rest', () => {
    const g = at(1885, 9);
    const id = own(g);
    expect(regaugeProblem(g, id, 'standard')).toBeNull();
    orderRegauge(g, id, 'standard', undefined, []);
    for (let i = 0; i < 9; i++) {
      run(regaugeMonth, g);
      expect(worldOf(g).network.railroads.get(id)!.gauge).toBe('broad');
      if (g.month === 5) g.gaugeDay = { saved: Object.fromEntries(broad(g).filter((x) => x !== id).map((x) => [x, 6])), late: {} };
      const news = run(gaugeDayMonth, g);
      if (g.month === 5) { expect(news.some((n) => n.pop === 'gaugeDay')).toBe(true); break; }
      g.month += 1; if (g.month > 12) { g.month = 1; g.year += 1; }
    }
    expect(g.gaugeDay!.done).toBe(true);
    expect(broad(g)).toEqual([]);
    expect(g.regauges?.length ?? 0).toBe(0);
    reads(g);
  });

  it('cuts off a road of yours that has not paid, until it changes', () => {
    const g = at(1886, 5);
    const id = own(g);
    g.gaugeDay = { saved: Object.fromEntries(broad(g).filter((x) => x !== id).map((x) => [x, 6])), late: {} };
    run(gaugeDayMonth, g);
    expect(broad(g)).toEqual([id]);
    expect(worldOf(g).network.gaugeShut).toBe(true);
    run(gaugeDayMonth, Object.assign(g, { month: 12 }));
    expect(broad(g)).toEqual([id]);
    const later = Object.assign(g, { gauges: { ...g.gauges, [id]: 'standard' as const } });
    expect(broad(later)).toEqual([]);
  });

  it('is shut only in the South, after the day', () => {
    expect(worldOf(at(1870, 1)).network.gaugeShut).toBeFalsy();
    expect(buildNetwork(worldOf(base).scenario).gaugeShut).toBeFalsy();
  });
});

describe('the cotton season', () => {
  it('fills the cars from October to February and leaves the year\'s freight alone', () => {
    worldOf(base);
    expect(SEASON.grain.reduce((a, b) => a + b, 0) / 12).toBeCloseTo(1, 1);
    expect(Math.min(...[9, 10, 11, 0, 1].map((m) => SEASON.grain[m]!))).toBeGreaterThan(Math.max(...[3, 4, 5, 6, 7].map((m) => SEASON.grain[m]!)));
  });

  it('counts a new crop in September and moves the cotton towns\' trade with it', () => {
    const g = at(1875, 8);
    g.cotton = { year: 1874, crop: 1, price: 1.6 };
    const news = run(cottonMonth, g);
    expect(news[0]!.kind).toBe('season');
    expect(g.cotton!.year).toBe(1875);
    const town = worldOf(g).scenario.cities.find(cottonTown)!;
    g.cotton = { year: 1875, crop: 0.8, price: 0.6 };
    expect(cottonMix(g, town)!.merchandise).toBeLessThan(1);
    expect(cottonMix({ ...g, scenarioId: 'trunk-wars-1865' }, town)).toBeUndefined();
    reads(g);
  });
});

describe('the New South', () => {
  it('knows its towns, and brings each trade in its month', () => {
    const { network } = worldOf(base);
    for (const t of NEW_TRADES) expect(network.cities.has(t.city), t.city).toBe(true);
    const g = at(1874, 4);
    const news = run(newSouthMonth, g);
    expect(news.some((n) => n.text.includes('Duke'))).toBe(true);
    expect(findAt(g, 'durham')!.industry).toBe('tobacco');
    expect(findAt(g, 'winston')).toBeUndefined();
    expect(worldOf(g).network.cities.get('durham')!.industry).toBe('tobacco');
    reads(g);
  });

  it('has outsiders finish the roads to Birmingham, but not one of yours', () => {
    const g = at(1871, 6);
    const c = g.companies['south-north-alabama']!;
    c.controller = PLAYER;
    run(mineralRoadsMonth, g);
    expect(g.projects.some((p) => p.railroad === 'south-north-alabama')).toBe(false);
    c.controller = BOARD;
    const news = run(mineralRoadsMonth, g);
    expect(news.some((n) => n.railroad === 'south-north-alabama')).toBe(true);
    const jobs = g.projects.filter((p) => p.railroad === 'south-north-alabama');
    expect(jobs.length).toBe(2);
    expect(c.treasury).toBeGreaterThan(0);
    run(mineralRoadsMonth, g);
    expect(g.projects.filter((p) => p.railroad === 'south-north-alabama').length).toBe(2);
  });
});

describe('Morgan\'s terms', () => {
  /** Two roads in receivership in the summer of 1893, with a block of yours in each, and his plans out. */
  function planned(): RailGameState {
    const g = at(1893, 6);
    g.gauges = Object.fromEntries([...worldOf(g).network.railroads.keys()].map((id) => [id, 'standard' as const]));
    for (const id of [YOURS, NEXT]) {
      g.companies[id]!.controller = BOARD;
      g.holdings[id] = 1_000;
      putInReceiver(g, id, []);
    }
    run(morganMonth, g);
    return g;
  }
  const close = (g: RailGameState) => { Object.assign(g, { year: 1894, month: 1 }); return run(morganMonth, g); };

  it('keeps a road with the court until he has a plan, and only in his years', () => {
    const g = planned();
    expect(awaitsMorgan(g, YOURS)).toBe(true);
    expect(g.morgan!.plans[YOURS]!.assess).toBeGreaterThan(0);
    expect(awaitsMorgan(Object.assign(g, { year: 1880 }), YOURS)).toBe(false);
  });

  it('keeps the shares you pay on and cancels the ones you do not', () => {
    let g = planned();
    const owed = owedOn(g, YOURS)!;
    expect(assessmentProblem(g, YOURS)).toBeNull();
    const cash = g.cash;
    g = railStep(g, { type: 'payAssessment', railroad: YOURS });
    expect(g.cash).toBe(cash - owed.cost);
    expect(assessmentProblem(g, YOURS)).toBe('Your shares are paid up.');
    reads(g);
    close(g);
    expect(g.holdings[YOURS]).toBeGreaterThanOrEqual(1_000);
    expect(g.holdings[NEXT] ?? 0).toBe(0);
    const c = g.companies[YOURS]!;
    expect(c.receivership).toBe(0);
    expect(c.controller).toBe('morgan');
    const held = Object.values(c.stakes).reduce((s, n) => s + n, 0) + (g.holdings[YOURS] ?? 0);
    expect(held).toBeLessThanOrEqual(c.shares);
    reads(g);
  });

  it('takes the vote away for five years', () => {
    const g = planned();
    close(g);
    const c = g.companies[YOURS]!;
    g.holdings[YOURS] = c.shares;
    expect(inTrust(g, c)).toBe(true);
    expect(countVotes(g, YOURS).winner).toBe('management');
    expect(inTrust(Object.assign(g, { year: 1900 }), c)).toBe(false);
  });

  it('makes one Southern Railway of them, and a stake in it survives him', () => {
    let g = planned();
    g = railStep(g, { type: 'payAssessment', railroad: YOURS });
    close(g);
    Object.assign(g, { year: 1894, month: 6 });
    const news = run(morganMonth, g);
    expect(g.morgan!.southern).toBe(YOURS);
    expect(g.companies[NEXT]).toBeUndefined();
    expect(news.some((n) => n.text.includes('Southern Railway'))).toBe(true);
    expect(southGoals(g).find((x) => x.label === 'Survive Morgan')!.value).toMatch(/^Yes, with/);
    reads(g);
  });

  it('counts a line from Virginia by Atlanta to the Gulf only when all of it is yours', () => {
    const g = at(1880, 1);
    expect(southernSystem(g)).toEqual({});
    for (const c of Object.values(g.companies)) c.controller = PLAYER;
    const s = southernSystem(g);
    expect(s.from && s.to).toBeTruthy();
  });
});
