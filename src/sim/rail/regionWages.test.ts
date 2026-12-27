import { beforeAll, describe, expect, it, vi } from 'vitest';
import { newRailGame, upgradeQuote, worldOf, type RailGameState } from './railGame';
import { endTurn } from './month';
import { CENSUS, CENSUS_YEARS } from './growthData';
import { growthParts } from './growth';
import { dayRate, CRAFTS, totalPayroll, workforce, WORKDAYS } from './labor';
import { estimateYear } from './industry';
import { trackPrice } from './railPrice';
import { regionOf } from './regionMarkets';
import { lineWage, spending, wageAt, wageDraw, wageParts, wagesMonth, wageTarget, WAGE_RANGE } from './regionWages';
import { parseSave, stringifySave } from './saveGame';
import { taxable } from './taxRolls';
import { breathe } from './testYield';
import { roadWage } from './wageBook';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const MAP = 'trunk-lines-1865';
let opened: RailGameState;
beforeAll(() => { opened = endTurn(newRailGame(MAP, 7)); });
const copy = () => structuredClone(opened);
/** A game with one region's wage set, and the rest at the usual. */
function paying(region: string, level: number): RailGameState {
  const s = copy();
  const book = s.wages!;
  for (const [id, r] of Object.entries(book.rows)) r.level = id === region ? level : 1;
  book.mean = 1;
  for (const id of Object.keys(book.roads)) book.roads[id] = 1;
  return s;
}

describe('the regional wages', () => {
  it('keep a wage for each region after the first month, and none on other maps', () => {
    expect(Object.keys(opened.wages!.rows)).toHaveLength(12);
    const other = endTurn(newRailGame(PLAIN, 7));
    expect(other.wages).toBeUndefined();
    expect(other.taxRolls).toBeUndefined();
    expect(wageAt(other, 'calcutta')).toBe(1);
    expect(roadWage(other, Object.keys(other.companies)[0]!)).toBe(1);
  });

  it('climb where a railroad is being built, and settle when the gangs go', () => {
    const s = copy();
    const before = wageParts(s).cleveland!;
    s.projects.push({ id: 'x', railroad: 'erie', from: 'cleveland', to: 'erie-pa', miles: 100, cost: 4_000_000, spent: 0, stage: 'building', monthsLeft: 12 });
    const during = wageParts(s).cleveland!;
    expect(during.building).toBeGreaterThan(before.building);
    expect(wageTarget(during)).toBeGreaterThan(wageTarget(before));
    s.projects.at(-1)!.stalled = true;
    expect(wageParts(s).cleveland!.building).toBe(before.building);
  });

  it('climb faster than they fall', () => {
    const up = paying('chicago', 0.9);
    const down = paying('chicago', 1.1);
    wagesMonth(up);
    wagesMonth(down);
    expect(up.wages!.rows.chicago!.level - 0.9).toBeGreaterThan(1.1 - down.wages!.rows.chicago!.level);
    expect(down.wages!.rows.chicago!.level).toBeLessThan(1.1);
  });

  it('settle back as newcomers come for the pay', () => {
    const s = copy();
    const plain = wageTarget(wageParts(s).pittsburgh!);
    s.wages!.rows.pittsburgh!.came = 0.03;
    expect(wageTarget(wageParts(s).pittsburgh!)).toBeLessThan(plain);
  });

  it('stay in their band however hard they are pushed', () => {
    const s = copy();
    s.economy = 3;
    for (let k = 0; k < 40; k++) s.projects.push({ id: `x${k}`, railroad: 'erie', from: 'chicago', to: 'milwaukee', miles: 100, cost: 40_000_000, spent: 0, stage: 'building', monthsLeft: 1 });
    for (let k = 0; k < 60; k++) wagesMonth(s);
    for (const r of Object.values(s.wages!.rows)) { expect(r.level).toBeLessThanOrEqual(WAGE_RANGE[1]); expect(r.level).toBeGreaterThanOrEqual(WAGE_RANGE[0]); }
  });
});

describe('who pays them', () => {
  it('works make less where pay is high, and cost more to build', () => {
    const net = (level: number) => { const s = paying('pittsburgh', level); return estimateYear(s, worldOf(s), 'colliery', 'pittsburgh'); };
    expect(net(1.1).wages).toBeGreaterThan(net(1).wages * 1.08);
    expect(net(1.1).net).toBeLessThan(net(1).net);
    expect(net(1.1).cost).toBeGreaterThan(net(1).cost);
  });

  it('new track and a second track cost more there', () => {
    const [plain, high] = [paying('chicago', 1), paying('chicago', 1.1)];
    expect(lineWage(high, ['chicago'])).toBeCloseTo(1.1);
    expect(trackPrice(high, 'line', ['chicago']) / trackPrice(plain, 'line', ['chicago'])).toBeCloseTo(1.045, 2);
    expect(trackPrice(high)).toBe(trackPrice(plain));
    const rr = worldOf(high).network.railroads.get('michigan-southern') ?? [...worldOf(high).network.railroads.values()].find((r) => r.segments.some((x) => !x.double && regionOf(high, x.from) === 'chicago' && high.companies[r.id]))!;
    const seg = rr.segments.find((x) => !x.double && regionOf(high, x.from) === 'chicago')!;
    expect(upgradeQuote(high, rr.id, seg.from, seg.to, 'double')).toBeGreaterThan(upgradeQuote(plain, rr.id, seg.from, seg.to, 'double'));
  });

  it('a road pays the going wage along its line, and its rolls agree with its payroll', () => {
    const s = copy();
    const id = 'erie';
    s.wages!.roads[id] = 1.1;
    const k = CRAFTS[0]!;
    expect(dayRate(s, s.companies[id]!, k, 1.1)).toBeCloseTo(dayRate(s, s.companies[id]!, k) * 1.1);
    const men = workforce(s, id);
    expect(men.reduce((t, l) => t + l.monthlyPayroll, 0)).toBeCloseTo(totalPayroll(s, id), 0);
    expect(men.reduce((t, l) => t + l.headcount * l.dailyPay * WORKDAYS, 0) / totalPayroll(s, id)).toBeCloseTo(1, 1);
    const cost = (wage: number) => { const g = copy(); for (const r of Object.keys(g.wages!.roads)) g.wages!.roads[r] = wage; return endTurn(g).companies[id]!.results.at(-1)!; };
    const [low, high] = [cost(1), cost(1.1)];
    expect(high.runningCost / low.runningCost).toBeCloseTo(1.058, 2);
    expect(high.upkeep).toBeGreaterThan(low.upkeep);
    expect(high.gross).toBeCloseTo(low.gross, 0);
  });
});

describe('who follows them', () => {
  it('newcomers go where pay is over the rest of the country, and fewer where it is under', () => {
    const s = paying('chicago', 1.08);
    const { network } = worldOf(s);
    expect(wageDraw(s, 'chicago', network)).toBeGreaterThan(1.2);
    expect(growthParts(s, 'chicago').pay).toBeGreaterThan(0);
    s.wages!.rows.chicago!.level = 0.95;
    expect(growthParts(s, 'chicago').pay).toBeLessThan(0);
  });
  it('people in good pay buy more', () => {
    expect(spending(paying('boston', 1.1), 'boston')).toBeCloseTo(1.04);
    expect(spending(newRailGame(MAP, 7), 'boston')).toBe(1);
  });
});

describe('the states\' tax rolls', () => {
  it('are kept at the end of the first month and count the larger states highest', () => {
    const roll = opened.taxRolls![0]!;
    expect(roll.year).toBe(1865);
    expect(roll.states['New York']).toBeGreaterThan(roll.states['Ohio']!);
    expect(roll.states['New York']).toBeGreaterThan(1e9);
    const s = copy();
    s.cityGrowth!.index['new-york']! *= 1.5;
    expect(taxable(s)['New York']).toBeGreaterThan(taxable(copy())['New York']!);
  });
});

describe('over the years', () => {
  let end: RailGameState;
  beforeAll(async () => {
    end = newRailGame(MAP, 11);
    for (let k = 0; k < 15 * 12; k++) {
      end = endTurn({ ...end, finished: false, continued: true });
      // Fifteen years in one go can hold the worker past the minute vitest waits for it.
      if (k % 12 === 11) await breathe();
    }
  }, 120_000);

  it('wages stay in a sensible band and the rolls are kept year by year', () => {
    for (const h of Object.values(end.wages!.history)) for (const w of h) { expect(w).toBeGreaterThan(0.87); expect(w).toBeLessThan(1.15); }
    expect(end.taxRolls!.length).toBeGreaterThanOrEqual(15);
  });

  it('the towns together keep to the census, and none runs away from it', () => {
    const years = CENSUS_YEARS[MAP]!;
    const at = (row: number[], y: number) => { const i = Math.max(1, years.findIndex((x) => y <= x)); return row[i - 1]! * (row[i]! / row[i - 1]!) ** ((y - years[i - 1]!) / (years[i]! - years[i - 1]!)); };
    let now = 0;
    let record = 0;
    for (const [id, c] of worldOf(end).network.cities) {
      const row = CENSUS[MAP]![id];
      if (!row) continue;
      const grew = end.cityGrowth!.index[id]!;
      const usual = at(row, end.year) / at(row, 1865);
      now += c.population * grew;
      record += c.population * usual;
      if (c.population > 20_000) expect(grew / usual, id).toBeLessThan(2);
    }
    expect(now / record).toBeGreaterThan(0.85);
    expect(now / record).toBeLessThan(1.2);
  });

  it('a save keeps them', () => {
    const back = parseSave(stringifySave(end));
    expect(back.wages).toEqual(end.wages);
    expect(back.taxRolls).toEqual(end.taxRolls);
  });
});
