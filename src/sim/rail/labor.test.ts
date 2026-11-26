import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { moraleTarget, wagePressure, workforceCost } from './executives';
import {
  benefitsCost, departmentPayroll, laborClaimFactor, laborWreckFactor, organizedShare, scheduleBroken, totalPayroll, turnover, unionStrikeFactor, workforce,
} from './labor';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { railwayMania1844 } from './scenarios/railwayMania1844';

const ROAD = 'ny-central';
const mine = (scenario = trunkLines1865.id, road = ROAD): RailGameState => {
  let g = structuredClone(newRailGame(scenario, 5, { name: 'Josiah Harkness' }));
  g.companies[road]!.controller = PLAYER;
  g.companies[road]!.execs = {};
  g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('the men by trade', () => {
  it('splits the payroll among the trades so it sums to the wage share of the costs', () => {
    const g = mine();
    const lines = workforce(g, ROAD);
    const r = g.companies[ROAD]!.results.at(-1)!;
    const sum = lines.reduce((s, l) => s + l.monthlyPayroll, 0);
    expect(sum).toBeCloseTo(totalPayroll(g, ROAD), 0);
    expect(sum).toBeGreaterThan(0.3 * r.runningCost);
    const dept = departmentPayroll(g, ROAD);
    expect(Object.values(dept).reduce((s, x) => s + x, 0)).toBeCloseTo(sum, 0);
    // Engineers are the best paid and the track gangs the worst; a foreman has a gang under him.
    const by = Object.fromEntries(lines.map((l) => [l.id, l]));
    expect(by.engineers!.dailyPay).toBeGreaterThan(by.trackmen!.dailyPay);
    expect(by.trackmen!.headcount).toBeGreaterThan(by.foremen!.headcount * 4);
    for (const l of lines) expect(Math.abs(l.headcount * l.dailyPay * 26 - l.monthlyPayroll)).toBeLessThan(l.dailyPay * 26);
  });

  it('names the trades as an English line did, and has no telegraph clerks in 1844', () => {
    const g = mine(railwayMania1844.id, railwayMania1844.railroads[0]!.id);
    const labels = workforce(g, railwayMania1844.railroads[0]!.id).map((l) => l.label);
    expect(labels).toContain('Platelayers');
    expect(labels).toContain('Engine drivers');
    expect(labels).not.toContain('Telegraph clerks');
  });
});

describe('the terms the men work on', () => {
  it('a long day is cheaper and wrecks more; a ten-hour day the reverse', () => {
    const g = mine();
    const c = g.companies[ROAD]!;
    const base = { cost: workforceCost(c), wreck: laborWreckFactor(c), morale: moraleTarget(c, g.year, g.scenarioId) };
    const long = railStep(g, { type: 'setLabor', railroad: ROAD, policy: { kind: 'hours', value: 0 } }).companies[ROAD]!;
    expect(workforceCost(long)).toBeLessThan(base.cost);
    expect(laborWreckFactor(long)).toBeGreaterThan(base.wreck);
    expect(moraleTarget(long, g.year, g.scenarioId)).toBeLessThan(base.morale);
    const short = railStep(g, { type: 'setLabor', railroad: ROAD, policy: { kind: 'hours', value: 2 } }).companies[ROAD]!;
    expect(workforceCost(short)).toBeGreaterThan(base.cost);
    expect(laborWreckFactor(short)).toBeLessThan(base.wreck);
  });

  it('offers benefits only from the year a road could, and charges them on the payroll', () => {
    const g = mine();
    expect(railStep(g, { type: 'setLabor', railroad: ROAD, policy: { kind: 'benefit', benefit: 'pension', on: true } })).toBe(g);
    const next = railStep(g, { type: 'setLabor', railroad: ROAD, policy: { kind: 'benefit', benefit: 'hospital', on: true } });
    expect(next.companies[ROAD]!.benefits).toEqual(['hospital']);
    expect(benefitsCost(next, ROAD)).toBeGreaterThan(0);
    expect(laborClaimFactor(next.companies[ROAD]!)).toBeLessThan(1);
    expect(moraleTarget(next.companies[ROAD]!, g.year, g.scenarioId)).toBeGreaterThan(moraleTarget(g.companies[ROAD]!, g.year, g.scenarioId));
    // The benefit is paid from the treasury each month.
    const a = railStep(g, { type: 'endTurn' });
    const b = railStep(next, { type: 'endTurn' });
    expect(b.companies[ROAD]!.treasury).toBeLessThan(a.companies[ROAD]!.treasury);
  });

  it('feels a cut in one trade\'s pay as a cut, and names that trade', () => {
    const g = mine();
    const c = g.companies[ROAD]!;
    expect(wagePressure(c)).toBe(0);
    const cut = railStep(g, { type: 'setLabor', railroad: ROAD, policy: { kind: 'payScale', group: 'track', value: -0.15 } }).companies[ROAD]!;
    expect(wagePressure(cut)).toBeGreaterThan(0);
    expect(railStep(g, { type: 'setLabor', railroad: ROAD, policy: { kind: 'payScale', group: 'track', value: -0.3 } })).toBe(g);
  });

  it('grows the brotherhoods with the years, and punishes a broken schedule', () => {
    const g = mine();
    const early = organizedShare({ year: 1865, scenarioId: g.scenarioId });
    const late = organizedShare({ year: 1895, scenarioId: g.scenarioId });
    expect(early).toBeGreaterThan(0);
    expect(late).toBeGreaterThan(early);
    expect(organizedShare({ year: 1845, scenarioId: railwayMania1844.id })).toBe(0);
    const c = structuredClone(g.companies[ROAD]!);
    const y = { year: 1890, scenarioId: g.scenarioId };
    c.unions = 'recognize';
    const kept = unionStrikeFactor(c, y);
    expect(kept).toBeLessThan(1);
    c.payScale = { enginemen: -0.1 };
    expect(scheduleBroken(c)).toBe(true);
    expect(unionStrikeFactor(c, y)).toBeGreaterThan(1.5);
    c.unions = 'blacklist';
    delete c.payScale;
    expect(unionStrikeFactor(c, y)).toBeLessThan(1);
    expect(moraleTarget(c, 1890, g.scenarioId)).toBeLessThan(moraleTarget({ ...c, unions: 'tolerate' }, 1890, g.scenarioId));
  });

  it('loses more men when they are bitter', () => {
    const g = mine();
    const c = structuredClone(g.companies[ROAD]!);
    c.morale = 0.8;
    const content = turnover(c);
    c.morale = 0.2;
    expect(turnover(c)).toBeGreaterThan(content);
  });
});
