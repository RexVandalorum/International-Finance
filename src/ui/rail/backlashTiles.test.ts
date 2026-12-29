import { describe, expect, it } from 'vitest';
import { newRailGame } from '../../sim/rail/railGame';
import { backlashFigures, backlashTiles } from './Backlash';

describe('backlash on the state page and in the drawer', () => {
  it('shows a state in trouble in the drawer, and every state on its page', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    expect(backlashFigures(g, 'Ohio').map((f) => f.value)).toEqual(['quiet', 'as usual']);
    expect(backlashTiles(g, () => {})).toEqual([]);
    g.backlash = { Ohio: { heat: 0.6, spent: 1, drive: 8 }, Indiana: { heat: 0.1, spent: 0, probe: 2 }, Illinois: { heat: 0.2, spent: 0 } };
    expect(backlashFigures(g, 'Ohio').map((f) => f.value)).toEqual(['in a temper', '+80%']);
    expect(backlashTiles(g, () => {}).map((t) => t.id)).toEqual(['backlash:Ohio', 'backlash:Indiana']);
  });

  it('is there on every map, governments included', () => {
    expect(backlashFigures(newRailGame('ny-central-1853', 5), 'New York')).toHaveLength(2);
    expect(backlashFigures(newRailGame('germany-1844', 5), 'Baden')).toHaveLength(2);
  });
});
