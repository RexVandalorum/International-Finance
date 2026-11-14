import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { exchangeOf, fundamentals, INSTRUMENTS } from './exchange';
import { cashMonths, executivesMonth, UNREST, type Executive } from './executives';
import { foundingChance } from './promoters';
import { newRailGame, PAR, railStep, worldOf, type RailGameState } from './railGame';
import { LATE_STARTS } from './sandbox';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const start = () => newRailGame(SCENARIO, 3, { baron: 'vanderbilt' });
const mine = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller === PLAYER)!;
const officer = (post: Executive['post'], temper: string, skill = 0.8): Executive => ({ name: 'Mr. Test', post, temper, skill, salary: 0, patience: 3, hired: 0 });
const run = (g: RailGameState, months: number) => {
  let s = g;
  for (let i = 0; i < months && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
};

describe('officers who mind the till', () => {
  it('have the engineer spend by the cash in hand and the state of the road', () => {
    const g = start();
    const id = mine(g);
    const c = g.companies[id]!;
    c.execs = { engineer: officer('engineer', 'sound') };
    c.condition = 0.6;
    c.treasury = cashMonths(c) > 0 ? c.treasury * (12 / Math.max(0.01, cashMonths(c))) : 5_000_000;
    executivesMonth(g, {}, []);
    const flush = c.upkeepLevel!;
    c.treasury = 1_000;
    executivesMonth(g, {}, []);
    const bare = c.upkeepLevel!;
    expect(flush).toBeGreaterThan(0);
    expect(bare).toBeLessThan(flush);
    // A road in first-class order is kept, not gilded.
    c.condition = 0.99;
    c.treasury = 10_000_000;
    executivesMonth(g, {}, []);
    expect(c.upkeepLevel!).toBeLessThan(0);
  });

  it('have the president keep the dividend inside what the till can pay', () => {
    const g = start();
    const id = mine(g);
    const c = g.companies[id]!;
    c.execs = { president: officer('president', 'gouger') };
    c.treasury = 20_000;
    executivesMonth(g, {}, []);
    // Half a year's dividend at the rate never takes more than half the cash.
    expect(((c.parRate ?? 0) * PAR * c.shares) / 2).toBeLessThanOrEqual(c.treasury * 0.5 + 1);
  });

  it('have the superintendent pay up when the men are near striking', () => {
    const g = start();
    const id = mine(g);
    const c = g.companies[id]!;
    c.execs = { superintendent: officer('superintendent', 'fair', 0.7) };
    c.treasury = 5_000_000;
    c.morale = 0.7;
    executivesMonth(g, {}, []);
    const content = c.wageLevel ?? 0;
    c.morale = UNREST - 0.05;
    executivesMonth(g, {}, []);
    expect(c.wageLevel!).toBeGreaterThan(content);
    expect(c.conditions ?? 0).toBeGreaterThanOrEqual(0);
  });
});

describe('an empty map', () => {
  it('opens with no railroads and fills as men found them', () => {
    let g = newRailGame(SCENARIO, 3, { sandbox: { roads: 0 } });
    expect(Object.keys(g.companies)).toHaveLength(0);
    expect(g.news[0]!.text).toMatch(/No railroad yet runs/);
    g = run(g, 60);
    expect(g.founded.length).toBeGreaterThan(1);
    const built = g.founded.filter((r) => (worldOf(g).network.railroads.get(r.id)?.segments.length ?? 0) > 0);
    expect(built.length).toBeGreaterThan(0);
  });

  it('keeps the roads of the baron you play', () => {
    const g = newRailGame(SCENARIO, 3, { baron: 'vanderbilt', sandbox: { roads: 0 } });
    expect(Object.values(g.companies).some((c) => c.controller === PLAYER)).toBe(true);
  });

  it('sees new roads founded seldom on a full map and often on a bare one', () => {
    expect(foundingChance(0)).toBeGreaterThan(0.8);
    expect(foundingChance(20)).toBeLessThan(0.1);
  });
});

describe('a head start', () => {
  it('offers up to twenty years, and play runs on past the scenario', () => {
    expect(LATE_STARTS).toEqual([0, 2, 5, 10, 15, 20]);
    const g = newRailGame(SCENARIO, 3, { sandbox: { roads: 0, startYear: 1885, endYear: 1900 } });
    expect(g.year).toBe(1885);
    expect(g.sandbox?.endYear).toBe(1900);
  });
});

describe('the papers on the Exchange', () => {
  it('print books for the stocks and dealings for all', () => {
    const g = start();
    g.exchange = structuredClone(exchangeOf(g));
    for (const i of INSTRUMENTS) {
      const f = fundamentals(g, i);
      expect(f.volume).toBeGreaterThan(0);
      if (i.kind === 'stock') {
        expect(f.revenue).toBeGreaterThan(0);
        expect(f.cap).toBeGreaterThan(0);
        expect(f.debt).toBeGreaterThanOrEqual(0);
      } else expect(f.eps).toBeUndefined();
    }
    const wu = fundamentals(g, INSTRUMENTS.find((i) => i.id === 'western-union')!);
    expect(wu.pe!).toBeGreaterThan(5);
    expect(wu.pe!).toBeLessThan(25);
  });
});
