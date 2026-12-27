import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from '../../sim/rail/railGame';
import { PLAYER } from '../../sim/rail/control';
import { OPENING_VIEW, type OfficeView, type Step } from '../../sim/rail/officeBooks';
import { officePage } from '../../sim/rail/statistician';
import { trendPoints } from './officeChart';
import { PersonalAccounts, reportView } from './Report';
import { FIRST_VISIT, goBack, StatisticiansOffice, visit } from './StatisticiansOffice';
import { FinanceTab } from './FinanceTab';
import { booksOf, cashLine, firmBooksOf, fortuneOf, OfficeDoors, type DoorTo } from './officeDoor';
import { ownOrder, pictureOf } from './officePicture';
import { columnsOf, tableText } from './officeTable';
import { PLAIN } from '../../testPlainMap';

vi.mock('../../sim/rail/scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

let game: RailGameState = newRailGame('trunk-lines-1865', 7);
for (let i = 0; i < 3; i++) {
  game = railStep(game, { type: 'endTurn' });
  for (const id of ['erie', 'pennsylvania']) game.companies[id]!.controller = PLAYER;
}
const { network } = worldOf(game);
const draw = (view: Partial<OfficeView>, g = game) => renderToStaticMarkup(createElement(StatisticiansOffice, { game: g, network, at: { view: { ...OPENING_VIEW, path: [], ...view }, back: [] }, go: () => {}, act: () => {} }));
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
    // In Britain a road is a railway.
    const at = (id: string) => {
      const g = newRailGame(id, 7);
      return renderToStaticMarkup(createElement(StatisticiansOffice, { game: g, network: worldOf(g).network, at: { view: { ...OPENING_VIEW, path: [towns!] }, back: [] }, go: () => {}, act: () => {} }));
    };
    expect(at('railway-mania-1844')).toContain('Other railways');
    expect(at('railway-mania-1844')).toContain('>Markets<');
    // No regions, no markets.
    expect(at(PLAIN)).not.toContain('>Markets<');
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

  it('draws traffic on the map, with a switch to the bars where there is one', () => {
    const local: Step[] = [erie, { k: 'gross' }, { k: 'local' }];
    for (const [v, map] of [[{ path: local }, true], [{ path: local, picture: 'ranks' }, false], [{ path: [erie] }, false], [{ path: [erie], picture: 'map' }, true], [{ picture: 'map' }, true], [{ path: [erie, { k: 'gross' }, { k: 'freight', id: 'coal' }] }, true], [{ path: local, split: 'time' }, false]] as [Partial<OfficeView>, boolean][]) {
      const html = draw(v);
      expect(html.includes('office-map'), JSON.stringify(v)).toBe(map);
      expect(html, JSON.stringify(v)).toContain('office-draw');
      expect(html, JSON.stringify(v)).not.toMatch(/NaN|undefined|Infinity|\[object/);
      if (map) expect(html, JSON.stringify(v)).toMatch(/class="office-band/);
    }
    for (const v of [{ path: [erie, { k: 'interest' }] }, { path: [{ k: 'worth' }] }, { path: [{ k: 'towns' }] }] as Partial<OfficeView>[]) expect(draw(v)).not.toContain('office-draw');
  });

  it('copies the whole table, in plain figures that add up', () => {
    const of = (view: Partial<OfficeView>) => {
      const page = officePage(game, network, { ...OPENING_VIEW, path: [], ...view });
      return { page, lines: tableText(page, columnsOf(page), ownOrder(page), 'Title', 'Line').split('\n').map((l) => l.split('\t')) };
    };
    const { page, lines } = of({ path: [erie, { k: 'gross' }], split: 'lane', period: { unit: 'month' } });
    expect(lines[0]).toEqual(['Title', page.period]);
    // Every line, the ones behind Show more too, with a head and a foot.
    expect(lines).toHaveLength(page.parts.length + 3);
    expect(page.parts.length).toBeGreaterThan(45);
    const head = lines[1]!;
    expect(head).toEqual(expect.arrayContaining(['Line', 'Earned ($)', 'Cost to haul ($)', 'Tons', 'Passengers', 'Share']));
    for (const l of lines.slice(1)) expect(l).toHaveLength(head.length);
    const body = lines.slice(2, -1);
    for (const name of ['Earned ($)', 'Cost to haul ($)', 'Tons']) {
      const i = head.indexOf(name);
      for (const l of body) expect(l[i], name).toMatch(/^(-?\d+(\.\d+)?)?$/);
      expect(body.reduce((a, l) => a + Number(l[i]), 0), name).toBeCloseTo(Number(lines.at(-1)![i]), -2);
    }
    expect(lines.at(-1)!.at(-1)).toBe('100%');
    // Months stand in their own order, and a list of prices has no foot.
    expect(of({ path: [erie], split: 'time' }).lines.slice(2, 5).map((l) => l[0])).toEqual(officePage(game, network, { ...OPENING_VIEW, path: [erie], split: 'time' }).parts.slice(0, 3).map((p) => p.label));
    expect(of({ path: [{ k: 'markets' }] }).lines.flat().join()).not.toMatch(/NaN|undefined|—/);
  });

  it('shows your atlas, small plates with the figures of the day, and says so of a page that is gone', () => {
    const atlas = { path: [{ k: 'plates' }] as Step[] };
    expect(draw(atlas)).toContain('Your atlas is empty');
    const kept = (g: RailGameState, name: string, view: Partial<OfficeView>) => railStep(g, { type: 'plate', do: 'keep', name, view: { ...OPENING_VIEW, path: [], ...view } });
    let g = kept(game, 'My worth', { path: [{ k: 'worth' }] });
    g = kept(g, 'Erie freight', { path: [erie], picture: 'map' });
    g = kept(g, 'Months', { path: [erie, { k: 'gross' }], split: 'time' });
    g = kept(g, 'Prices', { path: [{ k: 'markets' }] });
    g = kept(g, 'Old picture', { path: [{ k: 'worth' }, { k: 'part', id: 'possessions' }, { k: 'item', id: 'art:none' }] });
    const html = draw(atlas, g);
    for (const name of ['My worth', 'Erie freight', 'Months', 'Prices', 'Old picture']) expect(html).toContain(name);
    expect(html.match(/office-kept"/g)).toHaveLength(5);
    expect(html).toContain('office-map');
    expect(html).toContain('office-line');
    expect(html.match(/The books of this are closed/g)).toHaveLength(1);
    expect(html).not.toMatch(/NaN|undefined|Infinity|\[object/);
    // Its page says that it is kept.
    expect(draw({ path: [erie], picture: 'map' }, g)).toContain('office-keep kept');
    expect(draw({ path: [erie] }, g)).not.toContain('office-keep kept');
  });

  it('opens from figures all over the game, on a page that says the same', () => {
    const main = (to: DoorTo) => { const page = officePage(game, network, { ...OPENING_VIEW, ...to }); expect(page.view.path.at(-1), JSON.stringify(to)).toEqual(to.path.at(-1)); return page.main; };
    // Anybody's road, and no more than twelve months of it.
    for (const id of ['erie', 'ny-central']) {
      const year = game.companies[id]!.results.slice(-12);
      const all = (f: (r: (typeof year)[number]) => number) => year.reduce((a, r) => a + f(r), 0);
      expect(main(booksOf(id))).toBeCloseTo(all((r) => r.net), -1);
      expect(main(booksOf(id, { k: 'gross' }))).toBeCloseTo(all((r) => r.gross), -1);
      expect(main(booksOf(id, { k: 'expenses' }))).toBeCloseTo(all((r) => r.expenses), -1);
      expect(main(booksOf(id, { k: 'interest' }))).toBeCloseTo(all((r) => r.interest), -1);
    }
    const [share] = Object.keys(game.holdings).filter((id) => game.holdings[id]! > 0);
    if (share) expect(main(fortuneOf('shares', share))).toBeGreaterThan(0);
    expect(main(fortuneOf('cash'))).toBeCloseTo(game.cash, 2);
    expect(Math.abs(main(cashLine('The household')))).toBeGreaterThan(0);
    expect(firmBooksOf('line', 3, { k: 'entry', id: 'crew' }).path.at(-2)).toEqual({ k: 'firm', id: 'line:3' });
    // A man with no road of his own can still read another's.
    const none = structuredClone(game);
    for (const c of Object.values(none.companies)) if (c.controller === PLAYER) c.controller = 'drew';
    const read = draw({ path: [erie] }, none);
    expect(read).toContain('<span aria-current="page">Erie</span>');
    expect(read).toMatch(/class="active" aria-pressed="true"[^>]*>Other roads</);
    // They are doors only inside the game, and plain figures anywhere else.
    const tab = createElement(FinanceTab, { network, game, railroad: 'erie', mine: true, act: () => {} });
    expect(renderToStaticMarkup(tab)).not.toContain('report-door');
    const doors = renderToStaticMarkup(createElement(OfficeDoors, { value: () => {} }, tab)).match(/report-door/g) ?? [];
    expect(doors.length).toBeGreaterThan(8);
    // Of a road that is not yours the heads of the expenses are not printed.
    const theirs = renderToStaticMarkup(createElement(OfficeDoors, { value: () => {} }, createElement(FinanceTab, { network, game, railroad: 'ny-central', mine: false, act: () => {} }))).match(/report-door/g) ?? [];
    expect(theirs).toHaveLength(4);
  });

  it('draws bars in the ink of the page and never more than it has room for', () => {
    const page = officePage(game, network, { ...OPENING_VIEW, path: [erie, { k: 'gross' }], split: 'lane' });
    const cols = columnsOf(page);
    expect(pictureOf(page, cols, ownOrder(page), () => {}).bars).toHaveLength(12);
    expect(pictureOf(page, cols, ownOrder(page), () => {}, 6).bars).toHaveLength(6);
  });
});
