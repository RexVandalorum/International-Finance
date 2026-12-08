import { describe, expect, it } from 'vitest';
import { newRailGame, standardRate, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';
import { opinionIn, opinionMonth, WRECK_SHOCK } from './opinion';
import { politicsMonth } from './politics';

function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 9);
  g.companies.erie!.controller = PLAYER;
  return g;
}

describe('public opinion', () => {
  it('sours where you charge over the tariff, and the legislature follows', () => {
    const fair = game();
    const dear = game();
    dear.companies.erie!.rateIndex = standardRate(dear, 'erie') * 1.3;
    for (let i = 0; i < 24; i++) {
      opinionMonth(fair, []);
      opinionMonth(dear, []);
      politicsMonth(fair, []);
      politicsMonth(dear, []);
    }
    expect(opinionIn(dear, 'New York')).toBeLessThan(opinionIn(fair, 'New York') - 0.2);
    expect(dear.legislatures['New York']!.mood).toBeLessThan(fair.legislatures['New York']!.mood);
    expect(opinionIn(fair, 'Ohio')).toBe(0);
  });

  it('jumps at a wreck on your road', () => {
    const g = game();
    opinionMonth(g, []);
    const before = opinionIn(g, 'New York');
    opinionMonth(g, [{ pop: 'wreck', kind: 'event', railroad: 'erie', text: 'A wreck on your Erie.' }]);
    expect(opinionIn(g, 'New York')).toBeLessThan(before - WRECK_SHOCK / 2);
  });
});
