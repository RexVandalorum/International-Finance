import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from '../../sim/rail/railGame';
import { PLAYER } from '../../sim/rail/control';
import { OPENING_VIEW, type OfficeView, type Step } from '../../sim/rail/officeBooks';
import { officePage } from '../../sim/rail/statistician';
import { trendPoints } from './officeChart';
import { PersonalAccounts, reportView } from './Report';
import { FIRST_VISIT, goBack, StatisticiansOffice, visit } from './StatisticiansOffice';

let game: RailGameState = newRailGame('trunk-lines-1865', 7);
for (let i = 0; i < 3; i++) {
  game = railStep(game, { type: 'endTurn' });
  for (const id of ['erie', 'pennsylvania']) game.companies[id]!.controller = PLAYER;
}
const { network } = worldOf(game);
const draw = (view: Partial<OfficeView>, g = game) => renderToStaticMarkup(createElement(StatisticiansOffice, { game: g, network, at: { view: { ...OPENING_VIEW, path: [], ...view }, back: [] }, go: () => {} }));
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

  it('draws your fortune, with a switch to your roads', () => {
    const worth: Step = { k: 'worth' };
    const part = (id: string) => ({ k: 'part', id }) as Step;
    const views: Partial<OfficeView>[] = [
      { path: [worth] }, { path: [worth], split: 'moved' }, { path: [worth], split: 'moved', period: { unit: 'month' } }, { path: [worth], period: { unit: 'all' }, split: 'time' }, { path: [worth], beside: 'none' },
      { path: [worth, part('cash')] }, { path: [worth, part('cash')], split: 'time' }, { path: [worth, part('shares')] }, { path: [worth, part('shares')], split: 'moved' }, { path: [worth, { k: 'gain', id: 'paper' }] },
    ];
    for (const v of views) {
      const html = draw(v);
      expect(html, JSON.stringify(v)).toContain('office-plate');
      expect(html, JSON.stringify(v)).toContain('Your roads');
      expect(html, JSON.stringify(v)).not.toMatch(/NaN|undefined|Infinity|\[object/);
    }
    // The way from the start of the period to its end is read in order, so it begins with the start.
    const table = draw({ path: [worth], split: 'moved' }).split('<tbody>')[1]!;
    expect(table.indexOf('At the start of')).toBeGreaterThan(-1);
    expect(table.indexOf('At the start of')).toBeLessThan(table.indexOf('</tr>'));
  });

  it('draws the world outside, and a room only where there is something in it', () => {
    const [rivals, barons, markets, towns]: Step[] = [{ k: 'rivals' }, { k: 'barons' }, { k: 'markets' }, { k: 'towns' }];
    const central: Step = { k: 'road', id: 'ny-central' };
    const views: Partial<OfficeView>[] = [
      { path: [rivals!] }, { path: [rivals!], split: 'road' }, { path: [rivals!, central] }, { path: [rivals!, central], beside: { road: 'erie' } }, { path: [erie], beside: { road: 'ny-central' } }, { path: [rivals!, central, { k: 'expenses' }] },
      { path: [barons!] }, { path: [barons!, { k: 'baron', id: 'drew' }] }, { path: [barons!, { k: 'baron', id: 'drew' }], beside: { baron: PLAYER } }, { path: [barons!, { k: 'baron', id: 'drew' }], split: 'time' },
      { path: [markets!] }, { path: [markets!, { k: 'good', id: 'coal' }] }, { path: [markets!, { k: 'good', id: 'grain' }], split: 'time' }, { path: [markets!, { k: 'good', id: 'iron' }, { k: 'store' }] }, { path: [markets!, { k: 'good', id: 'wages' }], period: { unit: 'month' } },
      { path: [towns!] }, { path: [towns!], split: 'moved' }, { path: [towns!, { k: 'town', id: 'chicago' }] }, { path: [towns!, { k: 'town', id: 'chicago' }], split: 'time', period: { unit: 'all' } },
    ];
    for (const v of views) {
      const page = officePage(game, network, { ...OPENING_VIEW, path: [], ...v });
      expect(page.view.path, JSON.stringify(v)).toEqual(v.path);
      const html = draw(v);
      expect(html, JSON.stringify(v)).toMatch(/office-plates?"/);
      for (const room of ['Your fortune', 'Your roads', 'Other roads', 'The barons', 'Markets', 'Towns']) expect(html, room).toContain(room);
      expect(html, JSON.stringify(v)).not.toMatch(/NaN|undefined|Infinity|\[object/);
    }
    // No regions, no markets. In Britain a road is a railway.
    const plain = newRailGame('railway-mania-1844', 7);
    const html = renderToStaticMarkup(createElement(StatisticiansOffice, { game: plain, network: worldOf(plain).network, at: { view: { ...OPENING_VIEW, path: [barons!] }, back: [] }, go: () => {} }));
    expect(html).toContain('Other railways');
    expect(html).not.toContain('>Markets<');
  });

  it('opens from the figures of a report, at the months the report covers', () => {
    const open = renderToStaticMarkup(createElement(PersonalAccounts, { game, every: 'quarterly', onOffice: () => {} }));
    expect((open.match(/report-door/g) ?? []).length).toBeGreaterThan(3);
    const live = reportView(game, 'quarterly', [{ k: 'worth' }]);
    expect(live.period).toEqual({ unit: 'quarter' });
    const at = game.archive[0]!;
    const closed = structuredClone(game);
    closed.monthClose = { ...(closed.monthClose ?? {}), reports: {} } as never;
    const shut = reportView(closed, 'quarterly', [{ k: 'worth' }]);
    expect(shut.period).toEqual({ unit: 'quarter', end: at.year * 12 + at.month - 1 });
    expect(officePage(closed, network, shut).main).toBeCloseTo(game.worthHistory.at(-1)!, 0);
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
