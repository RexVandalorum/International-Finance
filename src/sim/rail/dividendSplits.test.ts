import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { leverValueOk } from './executives';
import { splitShares } from './board';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { dividendTrouble, scripHalf } from './scrip';
import { roadStates } from './politics';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const ROAD = 'virginia-central';
const mine = (): RailGameState => {
  const g = structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
  g.companies[ROAD]!.controller = PLAYER;
  g.companies[ROAD]!.execs = {};
  g.companies[ROAD]!.treasury = 50_000_000;
  return g;
};

describe('dividends after splits', () => {
  it('declare the rate on the $100 face, so a split pays the same rate on more shares', () => {
    const g = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    const id = `own-${g.nextId}`;
    let s = railStep(g, { type: 'found', name: 'Par Line Railroad', capital: 500_000, home: 'Ohio' , publicShares: 5_000});
    s = railStep(s, { type: 'setLever', railroad: id, lever: 'payout', value: 0.1 });
    const shares = s.companies[id]!.shares;
    splitShares(s, id, 3);
    expect(s.companies[id]!.shares).toBe(shares * 3);
    for (let i = 0; i < 12 && !s.companies[id]!.accounts.length; i++) s = railStep(s, { type: 'endTurn' });
    // Ten per cent on $100, on three times the shares: $5 a share for the half-year, not $1.67.
    expect(s.companies[id]!.accounts.at(-1)!.dividend).toBeCloseTo(5, 2);
  });

  it('go up to fifteen per cent and no further', () => {
    expect(leverValueOk('payout', 0.15)).toBe(true);
    expect(leverValueOk('payout', 0.2)).toBe(false);
  });

  it('cost more with the public the higher the rate', () => {
    expect(dividendTrouble(0.1).heat).toBe(0);
    expect(dividendTrouble(0.12).heat).toBeGreaterThan(0);
    expect(dividendTrouble(0.12).mood).toBe(0);
    expect(dividendTrouble(0.15).heat).toBeGreaterThan(dividendTrouble(0.12).heat);
    expect(dividendTrouble(0.15).mood).toBeGreaterThan(0);

    const g = mine();
    g.companies[ROAD]!.dividend = 15;
    g.month = 12;
    const states = roadStates(g, ROAD);
    expect(states.length).toBeGreaterThan(0);
    const before = states.map((s) => g.legislatures![s]!.mood);
    const notoriety = g.notoriety;
    scripHalf(g, []);
    expect(g.notoriety).toBe(notoriety + dividendTrouble(0.15).heat);
    states.forEach((s, i) => expect(g.legislatures![s]!.mood).toBeLessThan(before[i]!));
  });
});
