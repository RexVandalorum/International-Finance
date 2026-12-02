import { describe, expect, it } from 'vitest';
import { newRailGame, type RailGameState } from './railGame';
import { LINE_WEIGHTS, lineCondition } from './lineCondition';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));

describe('line condition', () => {
  it('weights add to one', () => {
    expect(Object.values(LINE_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
  });

  it('scores every road between 0 and 1', () => {
    const g = fresh();
    for (const id of Object.keys(g.companies)) {
      const { score } = lineCondition(g, id);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(1);
    }
  });

  it('falls as the track wears and the engines age', () => {
    const g = fresh();
    const id = Object.keys(g.companies)[0]!;
    const before = lineCondition(g, id).score;
    g.companies[id]!.condition = 0.3;
    const worn = lineCondition(g, id).score;
    expect(worn).toBeLessThan(before);
    g.companies[id]!.tech = { engines: 1.6, cars: 1.6, shops: 1.6 };
    expect(lineCondition(g, id).score).toBeLessThan(worn);
  });
});
