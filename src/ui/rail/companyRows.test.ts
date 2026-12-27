import { describe, expect, it, vi } from 'vitest';
import { newRailGame, railStep, type RailGameState } from '../../sim/rail/railGame';
import { firmEntries } from '../../sim/rail/firmMarket';
import { otherCosOf, worksIn } from '../../sim/rail/worksCompany';
import { askProblem, companyGroups, companyPage, companyRows, townWorks } from './companyRows';
import { industryCompany, NO_INDUSTRY, picksSite } from './IndustryDrawer';
import { readViews } from './tableViews';
import { PLAIN } from '../../testPlainMap';

vi.mock('../../sim/rail/scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const TRUNK = 'trunk-lines-1865';
const OPENING = newRailGame(TRUNK, 31);
const LOCAL = townWorks(OPENING);
const game = (cash = 5_000_000): RailGameState => ({ ...structuredClone(OPENING), cash });
const group = (g: RailGameState, id: string, local = townWorks(g)) => companyRows(g, local).filter((r) => r.group === id);

describe('the list of companies in the Industry drawer', () => {
  it('has each company once, in the order of its groups', () => {
    const rows = companyRows(OPENING, LOCAL);
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    const order = rows.map((r) => companyGroups(OPENING, rows).findIndex((g) => g.id === r.group));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('shows the companies on the Exchange with their price, and the towns\' own works with what they ask', () => {
    const listed = group(OPENING, 'listed', LOCAL);
    expect(listed.map((r) => r.name).sort()).toEqual(otherCosOf(OPENING).map((c) => c.name).sort());
    expect(listed[0]!.name).toBe('Cambria Iron Company');
    expect(listed[0]!.trade).toMatch(/furnace, .*mill/i);
    for (const r of listed) expect(r.worth).toBeCloseTo(r.firm!.f.quote!.price * r.firm!.f.shares!, 0);
    const local = group(OPENING, 'local', LOCAL);
    expect(local).toHaveLength(LOCAL.length);
    for (const r of local) expect(r.ask!.price).toBeGreaterThan(0);
  });

  it('moves a company up once you hold its shares, with what they cost you and are worth', () => {
    let g = game();
    const e = firmEntries(g).find((x) => x.f.name === 'Cambria Iron Company')!;
    g = railStep(g, { type: 'firmShares', firm: e.kind, id: e.f.id, deal: 'buy', shares: 500 });
    const [r, ...rest] = group(g, 'held', LOCAL);
    expect(rest).toHaveLength(0);
    expect(r!.name).toBe('Cambria Iron Company');
    expect(r!.stake).toBeCloseTo(500 / r!.firm!.f.shares!, 6);
    expect(r!.value).toBeCloseTo(500 * r!.firm!.f.quote!.price, 0);
    expect(Math.abs(r!.gainPct!)).toBeLessThan(0.1);
    expect(group(g, 'listed', LOCAL)).toHaveLength(otherCosOf(g).length - 1);
  });

  it('buys a town\'s own works from its row, which then has a page under your companies', () => {
    const g = game(50_000_000);
    const row = group(g, 'local').find((r) => !askProblem(g, r))!;
    const after = railStep(g, row.ask!.act);
    expect(after).not.toBe(g);
    expect(after.cash).toBeCloseTo(g.cash - row.ask!.price, 0);
    const yours = group(after, 'yours');
    expect(yours).toHaveLength(1);
    expect(yours[0]!.towns).toEqual(row.towns);
    expect(industryCompany(after, { ...NO_INDUSTRY, company: yours[0]!.page })).toBe(yours[0]!.page);
    const co = after.industryCos![0]!;
    expect(companyPage(after, `company-${co.id}`)).toBe(`works:${worksIn(after, co.id)[0]!.id}`);
    expect(group(after, 'local').some((r) => r.id === row.id)).toBe(false);
  });

  it('says why a works cannot be bought when the money is short', () => {
    const g = game(100);
    expect(group(g, 'local', LOCAL).every((r) => askProblem(g, r))).toBe(true);
  });

  it('works in a scenario with no shares in industry', () => {
    const g = newRailGame(PLAIN, 7);
    const rows = companyRows(g, townWorks(g));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.group === 'private' || r.group === 'local')).toBe(true);
    expect(rows.every((r) => !r.firm)).toBe(true);
  });

  it('keeps Germany\'s light railways in reach before you own any', () => {
    const g = { ...newRailGame('germany-1844', 7), year: 1895 };
    const light = group(g, 'yours', []).find((r) => r.id === 'light')!;
    expect(light.net).toBeUndefined();
    expect(industryCompany(g, { ...NO_INDUSTRY, company: light.page })).toBe('light');
  });

  it('is what the drawer opens on, and a click on the map then opens the town', () => {
    expect(industryCompany(OPENING, NO_INDUSTRY)).toBe('list');
    expect(industryCompany(OPENING, { ...NO_INDUSTRY, company: 'works:999' })).toBe('list');
    expect(picksSite(OPENING, NO_INDUSTRY)).toBe(false);
    expect(picksSite(OPENING, { ...NO_INDUSTRY, company: 'new', kind: 'furnace' })).toBe(true);
  });
});

describe('the player\'s own views of a table', () => {
  const standard = { id: 'standard', name: 'Standard', cols: ['a'] as ('a' | 'b')[] };
  it('drops columns the table no longer has, and falls back to the standard view', () => {
    const raw = JSON.stringify({ views: [{ id: 't1', name: 'Mine', cols: ['b', 'gone', 'b'] }, { id: 'standard', name: 'x', cols: [] }], active: 't1' });
    expect(readViews(raw, standard, ['a', 'b'])).toEqual({ views: [{ id: 't1', name: 'Mine', cols: ['b'] }], active: 't1' });
    expect(readViews('{', standard, ['a', 'b'])).toEqual({ views: [], active: 'standard' });
    expect(readViews(null, standard, ['a', 'b'])).toEqual({ views: [], active: 'standard' });
  });
});
