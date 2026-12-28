import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { newRailGame, RAIL_SCENARIOS, worldOf } from '../../sim/rail/railGame';
import { LEGISLATURES } from '../../sim/rail/politics';
import { statePeople } from '../../sim/rail/statePeople';
import { StateDetail } from './StateDetail';

describe('the State panel', () => {
  it('draws every legislature of every scenario', () => {
    for (const sc of RAIL_SCENARIOS) {
      const g = newRailGame(sc.id, 3);
      const { network } = worldOf(g);
      for (const name of Object.keys(g.legislatures ?? {})) {
        if (!LEGISLATURES[name]) continue;
        const html = renderToStaticMarkup(createElement(StateDetail, { network, game: g, name, act: () => {}, onSelect: () => {}, controllers: {} }));
        expect(html, `${sc.id} ${name}`).toContain('state-actions');
      }
    }
  }, 120_000);

  it('shows Pennsylvania with its house and blocs as rings and its people by birth and trade', () => {
    const g = newRailGame('trunk-lines-1865', 3);
    const html = renderToStaticMarkup(createElement(StateDetail, { network: worldOf(g).network, game: g, name: 'Pennsylvania', act: () => {}, onSelect: () => {}, controllers: {} }));
    expect(html).toContain('State House');
    expect(html).toContain('Voting Blocs');
    expect(html).toContain('Where They Were Born');
    expect(html).toContain('Buy the Session');
    const p = statePeople(g, 'Pennsylvania')!;
    expect(p.people).toBeGreaterThan(p.inTowns);
    // Most Pennsylvanians lived on farms outside the towns on the map.
    expect(p.occupations[0]!.label).toBe('Farmers');
    expect(p.origins.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1, 2);
  });
});
