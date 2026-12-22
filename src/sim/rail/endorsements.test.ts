import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { convictsMonth, leaseProblem } from './convicts';
import { PLAYER } from './control';
import {
  askProblem, backing, backProblem, disowned, endorsedIssue, endorsement, ENDORSERS, endorsementsMonth, grantEndorsement, isRedeemed, redemptionAt, redemptionMonth, statePrice, verdictOn,
} from './endorsements';
import { control, houseOf } from './parties';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { makeSave, readSave } from './saveGame';
import { bondWorth } from './wrecking';

const ROAD = 'south-north-alabama';
const at = (y: number, m: number) => y * 12 + m - 1;

/** Alabama in the summer of 1868 with a line under way on a road you run, half of it paid for. */
function building(spent = 0.5): RailGameState {
  const g = newRailGame('south-1865', 7, { baron: 'mahone' });
  redemptionMonth(g, []);
  Object.assign(g, { year: 1868, month: 9, cash: 5_000_000 });
  g.companies[ROAD]!.controller = PLAYER;
  g.projects.push({ id: 'pt', railroad: ROAD, from: 'decatur', to: 'birmingham', miles: 80, cost: 2_000_000, spent: 2_000_000 * spent, stage: 'building', monthsLeft: 0 });
  return g;
}
const month = (g: RailGameState) => { const news: RailGameState['news'] = []; endorsementsMonth(g, new Rng(1), news); return news; };
const later = (g: RailGameState, y: number, m: number) => { g.year = y; g.month = m; };

describe('state endorsements', () => {
  it('takes a road\'s request to the house, which votes in two months', () => {
    let g = building();
    expect(askProblem(g, ROAD, 'Alabama')).toBeNull();
    expect(askProblem(g, ROAD, 'Mississippi')).not.toBeNull();
    g = railStep(g, { type: 'askEndorsement', railroad: ROAD, state: 'Alabama' });
    expect(g.endorseAsks?.[`${ROAD}|Alabama`]?.monthsLeft).toBe(2);
    g.endorseAsks![`${ROAD}|Alabama`]!.support = 1;
    month(g);
    month(g);
    expect(endorsement(g, ROAD, 'Alabama')?.status).toBe('open');
  });

  it('sells bonds for each ten miles done, at eight percent on the road', () => {
    const g = building();
    const c = g.companies[ROAD]!;
    grantEndorsement(g, ROAD, 'Alabama', []);
    later(g, 1868, 10);
    const [cash, bonds, interest] = [c.treasury, c.bonds, c.bondInterest];
    month(g);
    const face = 40 * ENDORSERS.Alabama!.perMile;
    expect(endorsedIssue(c, 'Alabama')?.amount).toBe(face);
    expect(c.bonds - bonds).toBe(face);
    expect(c.bondInterest - interest).toBeCloseTo(face * 0.08);
    expect(c.treasury - cash).toBeGreaterThan(face * 0.8);
    // Nothing more until more is laid.
    month(g);
    expect(c.bonds - bonds).toBe(face);
    // They trade on the state's word, whatever the road earns.
    expect(backing(g, ROAD).share).toBeGreaterThan(0);
    expect(bondWorth(g, ROAD)).toBeGreaterThan(0.8);
  });

  it('lets you take a cut and certify miles early, and remembers both', () => {
    let g = building(0);
    grantEndorsement(g, ROAD, 'Alabama', []);
    later(g, 1868, 10);
    month(g);
    g = railStep(g, { type: 'endorseCut', railroad: ROAD, state: 'Alabama', cut: 0.2 });
    const cash = g.cash;
    g = railStep(g, { type: 'certifyAhead', railroad: ROAD, state: 'Alabama' });
    const a = endorsement(g, ROAD, 'Alabama')!;
    expect(a.ahead).toBe(40);
    expect(a.taken).toBeGreaterThan(50_000);
    expect(g.cash).toBeGreaterThan(cash + 50_000);
    expect(g.companies[ROAD]!.looted).toBe(a.taken);
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g)))).endorsements).toEqual(g.endorsements);
  });
});

describe('Redemption and the debt commissions', () => {
  it('turns Alabama over in November 1874, or later if you hold it up', () => {
    const g = building();
    expect(redemptionAt(g, 'Alabama')).toBe(at(1874, 11));
    expect(backProblem(g, 'Alabama')).toBeNull();
    const held = railStep(g, { type: 'backSide', state: 'Alabama', side: 'republicans' });
    expect(redemptionAt(held, 'Alabama')).toBe(at(1875, 11));
    expect(backProblem(held, 'Alabama')).not.toBeNull();
    later(g, 1874, 11);
    redemptionMonth(g, []);
    expect(isRedeemed(g, 'Alabama')).toBe(true);
    expect(control(houseOf(g, 'Alabama')!).party).toMatch(/^(D|C|RD)$/);
  });

  function judged(support: number): RailGameState {
    const g = building();
    grantEndorsement(g, ROAD, 'Alabama', []);
    later(g, 1868, 10);
    month(g);
    later(g, 1874, 11);
    redemptionMonth(g, []);
    expect(endorsement(g, ROAD, 'Alabama')?.status).toBe('closed');
    later(g, 1875, 6);
    month(g);
    g.debtCommissions!.Alabama!.roads[ROAD]!.support = support;
    later(g, 1876, 1);
    month(g);
    expect(g.debtCommissions?.Alabama).toBeUndefined();
    return g;
  }

  it('honors, scales or repudiates by the case made', () => {
    expect([0.3, 0, -0.5].map(verdictOn)).toEqual(['honored', 'scaled', 'repudiated']);
    const face = 40 * ENDORSERS.Alabama!.perMile;
    expect(endorsedIssue(judged(0.9).companies[ROAD], 'Alabama')?.amount).toBe(face);
    expect(endorsedIssue(judged(-0.08).companies[ROAD], 'Alabama')?.amount).toBe(face / 2);
    const bad = judged(-0.9);
    expect(endorsement(bad, ROAD, 'Alabama')?.status).toBe('repudiated');
    expect(disowned(bad, ROAD)).toBeGreaterThan(0);
    expect(bad.companies[ROAD]!.repudiated).toBe(1876);
    expect(statePrice(bad, 'Alabama')).toBeLessThan(0.9);
  });
});

describe('leased convicts', () => {
  it('work your lines for less than free men, and die', () => {
    let g = building(0.2);
    expect(leaseProblem(g, 'Alabama', 300, 'bare')).toBeNull();
    expect(leaseProblem(g, 'Florida', 300, 'bare')).not.toBeNull();
    g = railStep(g, { type: 'leaseConvicts', state: 'Alabama', men: 300, keep: 'bare' });
    const [cash, till] = [g.cash, g.companies[ROAD]!.treasury];
    for (let i = 0; i < 12; i++) {
      g.projects.find((p) => p.id === 'pt')!.spent += 100_000;
      convictsMonth(g, new Rng(i), []);
    }
    const l = g.convicts!.Alabama!;
    expect(l.working).toBe(300);
    expect(g.cash).toBeGreaterThan(cash);
    expect(g.companies[ROAD]!.treasury).toBeGreaterThan(till);
    expect(l.dead).toBeGreaterThan(20);
    makeSave(g);
    g = railStep(g, { type: 'endConvicts', state: 'Alabama' });
    expect(g.convicts).toBeUndefined();
    expect(g.convictDead).toBe(l.dead);
  });
});
