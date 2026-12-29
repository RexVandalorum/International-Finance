import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from '../../sim/rail/railGame';
import { combineFigures, MonopoliesPanel, StateCombines } from './Monopolies';

describe('monopolies on the state page and in the drawer', () => {
  it('show who carries the freight, and a suit when there is one', () => {
    const g = railStep(newRailGame('trunk-lines-1865', 5), { type: 'endTurn' });
    expect(combineFigures(g, 'Pennsylvania')).toHaveLength(1);
    expect(renderToStaticMarkup(createElement(StateCombines, { game: g, name: 'Pennsylvania' }))).toContain('Who Carries the Freight');
    g.trustSuits = [{ id: 1, body: 'Pennsylvania', who: 'player', what: 'roads', left: 5, strength: 0.3 }];
    g.outcries = { Pennsylvania: { who: 'thomson', share: 0.8, heat: 0.5, named: true } };
    const html = renderToStaticMarkup(createElement(MonopoliesPanel, { game: g, act: () => {} }));
    expect(html).toContain('v. You');
    expect(html).toContain('Holding Company');
    expect(html).toContain('Monopoly, Pa');
  });

  it('go by the names and laws of each country', () => {
    const page = (id: string) => renderToStaticMarkup(createElement(MonopoliesPanel, { game: { ...newRailGame(id, 5), poolAsked: {} }, act: () => {} }));
    // No house charters a holding company before the war, and none at all abroad.
    for (const id of ['ny-central-1853', 'railway-interest-1848', 'germany-1844', 'japan-1881']) expect(page(id), id).not.toContain('Holding Company');
    const g = newRailGame('railway-interest-1848', 5);
    g.outcries = { England: { who: 'huish', share: 0.8, heat: 0.5, named: true } };
    expect(combineFigures(g, 'England')).toHaveLength(1);
    const html = renderToStaticMarkup(createElement(MonopoliesPanel, { game: g, act: () => {} }));
    expect(html).toContain('Monopolies and Combines');
    expect(html).not.toContain('attorney');
  });
});
