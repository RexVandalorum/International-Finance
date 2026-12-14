import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';
import { EXPEL_NOTORIETY, officeMonth, runCost, runProblem } from './office';
import { movePush } from './federal';
import { stateBillsMonth, hasLaw } from './stateBills';

function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 9);
  g.cash = 5_000_000;
  g.year = 1870;
  g.month = 3;
  g.companies.erie!.controller = PLAYER;
  return g;
}

describe('running for office', () => {
  it('a Senate run is decided by the legislature in January', () => {
    const g = game();
    g.legislatures['New York']!.mood = 1;
    g.lobbyInfluence = { 'New York': 2 };
    const n = railStep(g, { type: 'runForOffice', kind: 'senator', body: 'New York' });
    expect(n.cash).toBe(g.cash - runCost(g, 'senator', 'New York'));
    expect(n.candidacy).toMatchObject({ kind: 'senator', year: 1871, month: 1 });
    expect(runProblem(n, 'senator', 'Ohio')).toMatch(/already standing/);
    n.year = 1871;
    n.month = 1;
    let won = 0;
    for (let i = 0; i < 20; i++) {
      const h = structuredClone(n);
      officeMonth(h, new Rng(i), []);
      expect(h.candidacy).toBeUndefined();
      if (h.office) won += 1;
    }
    expect(won).toBeGreaterThan(8);
  });

  it('a senator pushes Congress harder; a governor vetoes bad bills himself', () => {
    const g = game();
    const base = movePush(g, 'press');
    g.office = { kind: 'senator', body: 'New York', since: 1870, until: 1876 };
    expect(movePush(g, 'press')).toBeGreaterThan(base);
    g.office = { kind: 'governor', body: 'New York', since: 1870, until: 1875 };
    g.stateBills = { open: [{ id: 'railTax', body: 'New York', support: 0.2, monthsLeft: 1 }], waiting: {} };
    stateBillsMonth(g, new Rng(1), []);
    expect(hasLaw(g, 'New York', 'railTax')).toBe(false);
  });

  it('only your home state for governor; a disgraced man is put out', () => {
    const g = game();
    expect(runProblem(g, 'governor', 'Ohio')).toMatch(/live/);
    g.office = { kind: 'senator', body: 'New York', since: 1870, until: 1876 };
    g.notoriety = EXPEL_NOTORIETY;
    officeMonth(g, new Rng(1), []);
    expect(g.office).toBeUndefined();
  });
});
