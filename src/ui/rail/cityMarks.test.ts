import { describe, expect, it } from 'vitest';
import { trunkLines1865 } from '../../sim/rail/scenarios/trunkLines1865';
import { railwayMania1844 } from '../../sim/rail/scenarios/railwayMania1844';
import { MAX_MARKS, marksOf, tradeScale } from './cityMarks';

const marks = (scenario: typeof trunkLines1865, id: string) => {
  const scale = tradeScale(scenario.cities);
  return marksOf(scenario.cities.find((c) => c.id === id)!, scale);
};
const idOf = (scenario: typeof trunkLines1865, name: string) => scenario.cities.find((c) => c.name === name)!.id;

describe('city marks on the map', () => {
  it('never puts more than three marks on a city', () => {
    for (const s of [trunkLines1865, railwayMania1844]) {
      const scale = tradeScale(s.cities);
      for (const c of s.cities) expect(marksOf(c, scale).length).toBeLessThanOrEqual(MAX_MARKS);
    }
  });

  it('marks the great American mill towns and harbours', () => {
    const t = trunkLines1865;
    expect(marks(t, idOf(t, 'New York'))).toEqual(['manufactures', 'port']);
    expect(marks(t, idOf(t, 'Lowell'))).toEqual(['manufactures']);
    expect(marks(t, idOf(t, 'Pittsburgh'))).toEqual(['iron', 'manufactures', 'port']);
    expect(marks(t, idOf(t, 'Buffalo'))).toContain('port');
    expect(marks(t, idOf(t, 'Chicago'))).toEqual(['stockyards', 'port', 'grain']);
  });

  it('keeps oil and lumber towns to their own mark', () => {
    const t = trunkLines1865;
    expect(marks(t, idOf(t, 'Titusville'))).toEqual(['oil']);
    expect(marks(t, idOf(t, 'Williamsport'))).toEqual(['lumber']);
  });

  it('leaves small harbours unmarked', () => {
    const t = trunkLines1865;
    expect(marks(t, idOf(t, 'Dunkirk'))).toEqual([]);
    expect(marks(t, idOf(t, 'New London'))).toEqual([]);
  });

  it('measures Britain against its own leader', () => {
    const m = railwayMania1844;
    expect(marks(m, idOf(m, 'Manchester'))).toContain('manufactures');
    expect(marks(m, idOf(m, 'Birmingham'))).toContain('manufactures');
    expect(marks(m, idOf(m, 'Liverpool'))).toEqual(['manufactures', 'port']);
    expect(marks(m, idOf(m, 'Newcastle'))).toContain('port');
    expect(marks(m, idOf(m, 'Brighton'))).toEqual([]);
  });
});
