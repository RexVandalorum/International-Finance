import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { leverValueOk, payoutChoices } from './executives';
import { splitShares } from './board';
import { newRailGame, parOf, PAR, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const ROAD = 'virginia-central';
const mine = (): RailGameState => {
  const g = structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
  g.companies[ROAD]!.controller = PLAYER;
  g.companies[ROAD]!.execs = {};
  return g;
};

describe('dividends after splits', () => {
  it('can pay out earnings far above twelve per cent on a split-down par', () => {
    const g = mine();
    splitShares(g, ROAD, 3);
    splitShares(g, ROAD, 2);
    const par = parOf(g.companies[ROAD]!);
    expect(par).toBeCloseTo(PAR / 6);
    // A road earning $20 a share on a $16.67 par must be offered more than $2.
    const offered = payoutChoices(par, 20, 0.12);
    const top = Math.max(...offered) * par;
    expect(top).toBeGreaterThanOrEqual(20);
    expect(leverValueOk('payout', 1.25)).toBe(true);
    const next = railStep(g, { type: 'setLever', railroad: ROAD, lever: 'payout', value: 1.25 });
    expect(next.companies[ROAD]!.parRate).toBe(1.25);
  });

  it('keeps the menu short on a road earning little', () => {
    const offered = payoutChoices(PAR, 5, 0.06);
    expect(Math.max(...offered)).toBeLessThanOrEqual(0.15);
    expect(offered).toContain(0.06);
  });
});
