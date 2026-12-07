import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC } from './building';
import { contractorBondTerms } from './contractPaper';
import { newRailGame, railStep } from './railGame';

describe('contractors\' bonds for a road being chartered', () => {
  // The charter form prices the first line on a company founded on paper, with its first line filed.
  it('quotes construction bonds once the paper company has its first line', () => {
    const g = newRailGame('trunk-lines-1865', 4);
    const id = `own-${g.nextId}`;
    expect(contractorBondTerms(g, id, 500_000)).toHaveProperty('why');
    const base = railStep(g, { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, home: 'Ohio' , publicShares: 2_000});
    const withRoute = railStep(base, { type: 'charter', railroad: id, from: 'toledo', to: 'cleveland', spec: DEFAULT_SPEC });
    const t = contractorBondTerms(withRoute, id, 500_000);
    expect(t).toMatchObject({ construction: true });
  });

  it('pays the contractors partly in bonds when the road is founded with a bond mix', () => {
    const g = newRailGame('trunk-lines-1865', 4);
    const id = `own-${g.nextId}`;
    let s = railStep(g, {
      type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, home: 'Ohio', publicShares: 2_000,
      route: { from: 'toledo', to: 'cleveland', spec: { ...DEFAULT_SPEC, mix: { cash: 0.5, bonds: 0.5, stock: 0 } } },
    });
    for (let i = 0; i < 3; i++) s = railStep(s, { type: 'endTurn' });
    expect(s.companies[id]!.bonds).toBeGreaterThan(0);
  });
});
