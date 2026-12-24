// The scheduler comes first here, as it does in the worker that settles the
// month. The states' facts must not wait on a module that waits on them.
import { nextDay } from './scheduler';
import { describe, expect, it } from 'vitest';
import { newRailGame } from './railGame';
import { STATE_FACTS } from './states';
import { taxRollsMonth } from './taxRolls';

describe('the tax rolls', () => {
  it('load in the order the background worker loads them', () => {
    expect(nextDay).toBeTypeOf('function');
    expect(Object.keys(STATE_FACTS)).toContain('Congress');
    expect(Object.keys(STATE_FACTS)).not.toContain('undefined');
  });

  it('are made up once there are wages, and then each December', () => {
    const g = structuredClone(newRailGame('trunk-lines-1865', 5));
    delete g.taxRolls;
    g.wages ??= { rows: {} } as NonNullable<typeof g.wages>;
    taxRollsMonth(g);
    expect(g.taxRolls).toHaveLength(1);
    expect(g.taxRolls![0]!.states.Ohio).toBeGreaterThan(0);
    g.month = 6;
    g.year += 1;
    taxRollsMonth(g);
    expect(g.taxRolls).toHaveLength(1);
    g.month = 12;
    taxRollsMonth(g);
    expect(g.taxRolls).toHaveLength(2);
  });
});
