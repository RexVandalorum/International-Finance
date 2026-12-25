import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from '../../sim/rail/railGame';
import { PLAYER } from '../../sim/rail/control';
import { OPENING_VIEW, type OfficeView } from '../../sim/rail/statistician';
import { trendPoints } from './officeChart';
import { FIRST_VISIT, goBack, StatisticiansOffice, visit } from './StatisticiansOffice';

let game: RailGameState = newRailGame('trunk-lines-1865', 7);
for (let i = 0; i < 3; i++) {
  game = railStep(game, { type: 'endTurn' });
  for (const id of ['erie', 'pennsylvania']) game.companies[id]!.controller = PLAYER;
}
const { network } = worldOf(game);
const draw = (view: Partial<OfficeView>, g = game) => renderToStaticMarkup(createElement(StatisticiansOffice, { game: g, network, at: { view: { ...OPENING_VIEW, ...view }, back: [] }, go: () => {} }));
const erie = { k: 'road', id: 'erie' } as const;
const rows = (html: string) => (html.match(/<tr class/g) ?? []).length;

describe('the Statistician’s Office on the screen', () => {
  it('draws each kind of page without a hole in it', () => {
    const views: Partial<OfficeView>[] = [
      {}, { split: 'time' }, { path: [erie] }, { path: [erie, { k: 'gross' }] }, { path: [erie, { k: 'gross' }], split: 'to', beside: { road: 'pennsylvania' } },
      { path: [erie, { k: 'expenses' }] }, { path: [erie, { k: 'expenses' }], split: 'traffic', beside: 'none' }, { path: [erie, { k: 'interest' }], period: { unit: 'month' } },
      { path: [erie, { k: 'gross' }, { k: 'local' }], period: { unit: 'quarter' } }, { path: [erie], period: { unit: 'all' } }, { path: [erie], period: { unit: 'one', year: 1865 } },
    ];
    for (const v of views) {
      const html = draw(v);
      expect(html).toContain('office-plate');
      expect(html).not.toMatch(/NaN|undefined|Infinity|\[object/);
    }
  });

  it('shows the largest lanes first and keeps the rest a click away', () => {
    const html = draw({ path: [erie, { k: 'gross' }], split: 'lane' });
    expect(html).toMatch(/Show [\d,]+ more/);
    expect(rows(html)).toBeLessThan(60);
    expect(html.indexOf('smaller lanes')).toBeGreaterThan(html.indexOf('Show '));
  });

  it('says so when you run no road', () => {
    const none = structuredClone(game);
    for (const c of Object.values(none.companies)) if (c.controller === PLAYER) c.controller = null as never;
    expect(draw({}, none)).toContain('You run no railroad yet');
  });

  it('goes back by the pages you came by', () => {
    const one = visit(FIRST_VISIT, { ...OPENING_VIEW, path: [erie] });
    const two = visit(one, { ...OPENING_VIEW, path: [erie, { k: 'gross' }] });
    expect(goBack(two)).toEqual(one);
    expect(goBack(goBack(two))).toEqual(FIRST_VISIT);
    expect(goBack(FIRST_VISIT)).toBe(FIRST_VISIT);
  });

  it('writes a month short under a line', () => {
    expect(trendPoints([{ month: 1, label: 'December 1871', value: 3, within: true }])[0]).toMatchObject({ short: 'Dec ’71', label: 'December 1871' });
    expect(trendPoints([{ month: 1, label: 'May 1871', value: 3, within: true }])[0]!.short).toBe('May ’71');
  });
});
