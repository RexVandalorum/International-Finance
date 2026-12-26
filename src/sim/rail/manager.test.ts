import { describe, expect, it } from 'vitest';
import { validAction } from './actionValidation';
import { agentSalary, MANAGERS } from './agents';
import { PLAYER } from './control';
import { mattersOf, managerMonth, matterLinks, type Matter } from './manager';
import { rateOutlook } from './rateOutlook';
import { settled } from './shipperRules';
import { shipperTerms } from './shippers';
import { about, chancesFor, worriesFor, type Found } from './managerEyes';
import { at } from './officeBooks';
import { operateMonth } from './operations';
import { harvestTrade, monthBudgets, monthInput, newRailGame, plantOf, railStep, worldOf, type RailGameState } from './railGame';
import { relativeRate, standardRate } from './rivals';
import { parseSave, stringifySave } from './saveGame';
import { officePage } from './statistician';
import { FREIGHTS } from './traffic';
import type { Freight } from './types';

const ALL = MANAGERS.steward.sees;
const hold = (s: RailGameState) => { for (const id of ['erie', 'harlem']) { s.companies[id]!.controller = PLAYER; s.companies[id]!.receivership = 0; } };

/** The Erie, which loses money, and the Harlem, with money in hand and a man to read the books. Kept month by month. */
const months: RailGameState[] = [];
{
  let s: RailGameState = { ...newRailGame('trunk-lines-1865', 7), cash: 3_000_000, agents: { manager: 'steward' } };
  hold(s);
  for (let i = 0; i < 6; i++) { s = railStep(s, { type: 'endTurn' }); hold(s); months.push(s); }
}
const game = months.at(-1)!;
const { network } = worldOf(game);
const copy = () => structuredClone(game);
const by = (list: Found[], key: string): Found | undefined => list.find((m) => m.key === key);
const pageOf = (s: RailGameState, m: Found) => officePage(s, network, matterLinks(s, { key: m.key, since: at(s) }).view!);

describe('what your manager finds', () => {
  it('says what the page he opens shows', () => {
    const found = [...worriesFor(game, ALL), ...chancesFor(game, ALL)];
    const net = by(found, 'net:erie')!;
    expect(pageOf(game, net).main).toBeLessThan(0);
    expect(net.detail).toContain(about(pageOf(game, net).main));
    const lanes = by(found, 'lanes:erie')!;
    const { losing, split } = pageOf(game, lanes);
    expect(split).toBe('lane');
    expect(lanes.detail).toContain(`${losing!.lanes} of its ${losing!.of} lanes`);
    expect(lanes.detail).toContain(about(losing!.lost));
    // The road has been yours for six months, and he says no more than he knows.
    expect(lanes.detail).toContain('in the last three months');
    const cash = by(found, 'cash')!;
    expect(cash.detail).toContain(about(pageOf(game, cash).main));
    for (const m of found) {
      const { view, act } = matterLinks(game, { key: m.key, since: at(game) });
      expect(act, m.key).toBeDefined();
      expect(view === undefined, m.key).toBe(m.key.startsWith('site:'));
      expect(m.title + m.detail, m.key).not.toMatch(/undefined|NaN|[:;—]/);
    }
  });

  it('tries other rates on the road’s own freight alone, and finds what the whole month would have shown', () => {
    const world = worldOf(game);
    const standard = standardRate(game, 'erie');
    const outlook = rateOutlook(game, 'erie');
    expect(Math.abs(outlook(relativeRate(game, 'erie') * standard).settled)).toBeLessThan(1);
    const plants = Object.fromEntries(Object.keys(game.companies).map((id) => [id, plantOf(game, id, world)]));
    const budgets = monthBudgets(game, world);
    const calm = Object.fromEntries(FREIGHTS.map((f) => [f, f === 'grain' ? harvestTrade(game) : 1])) as Record<Freight, number>;
    const whole = (share: number) => [4, 10].reduce((s, month) => {
      const input = monthInput({ ...game, month }, world, plants, budgets, calm, true);
      const shippers = shipperTerms(game, { erie: { ...settled(share), charge: share } });
      const r = operateMonth({ ...input, rates: { ...input.rates, erie: share * standard }, shippers }).results['erie']!;
      return s + (r.gross - r.expenses) * 6;
    }, 0);
    const [here, there] = [outlook(1.3 * standard).settled, whole(1.3) - whole(relativeRate(game, 'erie'))];
    expect(Math.sign(here)).toBe(Math.sign(there));
    // The month in the books is not quite the month as it is tried, so they agree but do not match.
    expect(here / there).toBeGreaterThan(0.8);
    expect(here / there).toBeLessThan(1.25);
  });

  it('sees a bad quarter, buyers gone elsewhere, dividends unearned, and debts beside idle cash', () => {
    const s = copy();
    // The Harlem's last three months come to nothing, for want of passengers.
    const c = s.companies['harlem']!;
    for (const r of c.results.slice(-3)) { const lost = r.revenue.passengers ?? 0; r.revenue.passengers = 0; r.gross -= lost; r.net -= lost; }
    const slide = by(worriesFor(s, ALL), 'slide:harlem')!;
    expect(slide.detail).toContain('Passengers brought in');
    expect(slide.detail).toContain(about(pageOf(s, slide).beside!));
    // A road pays out twice what it earns.
    const p = s.companies['pennsylvania']!;
    s.holdings['pennsylvania'] = 1_000;
    p.dividend = (2 * p.results.slice(-12).reduce((a, r) => a + r.net, 0)) / p.shares;
    expect(by(worriesFor(s, ALL), 'share:pennsylvania')!.title).toContain('pays out more than it earns');
    expect(by(worriesFor(s, MANAGERS.bookkeeper.sees), 'share:pennsylvania')).toBeUndefined();
    s.personalLoan = 200_000;
    const debt = by(chancesFor(s, ALL), 'debt:bank')!;
    expect(debt.detail).toContain(about(200_000));
    s.cash = 0;
    expect(by(chancesFor(s, ALL), 'debt:bank')).toBeUndefined();
  });

  it('sees a works whose buyers are leaving once the year’s books are closed', () => {
    let s = copy();
    s = railStep(s, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    const w = s.industries![0]!;
    w.building = 0;
    const firm = `works:${w.id}`;
    const year = (y: number, tons: number) => ({
      year: y, months: 12, cash: {}, income: {}, worth: { parts: {}, items: {} },
      firms: { [firm]: { n: w.name, months: 12, revenue: tons * 3 + 3_000, net: tons, paid: 0, tons } },
      sales: { [w.id]: { philadelphia: [tons, tons * 3] as [number, number], reading: [1_000, 3_000] as [number, number] } },
    });
    // Three years on, with the books to go with them.
    s.year = 1868; s.month = 2;
    s.worthBook = [{ ...s.worthBook!.at(-1)!, year: 1868, month: 2 }];
    s.worthHistory = Array.from({ length: 38 }, () => 1_000_000);
    s.yearbook = { pages: [year(1866, 20_000), year(1867, 5_000)] };
    const m = by(worriesFor(s, ALL), `buyers:${firm}`)!;
    expect(m.detail).toContain('in 1867');
    expect(m.detail).toContain(`Philadelphia took ${about(45_000)} less`);
    const page = pageOf(s, m);
    expect([page.main, page.beside]).toEqual([18_000, 63_000]);
    s.month = 8;
    expect(by(worriesFor(s, ALL), `buyers:${firm}`)).toBeUndefined();
  });
});

describe('your manager’s months', () => {
  it('brings a few matters at a time, tells you in one word, and never says the same thing twice in half a year', () => {
    const said = new Set<string>();
    for (const [i, s] of months.entries()) {
      const fresh = mattersOf(s).filter((m) => m.since === at(s));
      expect(fresh.length).toBeLessThanOrEqual(MANAGERS.steward.fresh);
      expect(mattersOf(s).length).toBeLessThanOrEqual(MANAGERS.steward.most);
      for (const m of fresh) { expect(said.has(m.key), m.key).toBe(false); said.add(m.key); expect(m.worth).toBeGreaterThanOrEqual(4 * agentSalary(s, MANAGERS.steward)); }
      const word = s.news.filter((n) => n.from === 'manager');
      expect(word, `month ${i}`).toHaveLength(fresh.length ? 1 : 0);
      for (const m of fresh) expect(word[0]!.text).toContain(m.title);
    }
    expect(said.has('net:erie')).toBe(true);
    expect(said.size).toBeGreaterThan(3);
  });

  it('takes a matter off the Desk when you say so, or when it no longer holds', () => {
    const first = months[0]!;
    const m = mattersOf(first)[0]!;
    const cleared = railStep(first, { type: 'dropMatter', key: m.key });
    expect(mattersOf(cleared).map((x) => x.key)).not.toContain(m.key);
    expect({ ...cleared, managerBook: undefined }).toEqual({ ...first, managerBook: undefined });
    expect(railStep(cleared, { type: 'dropMatter', key: m.key })).toBe(cleared);
    const next = railStep(cleared, { type: 'endTurn' });
    expect(mattersOf(next).map((x) => x.key)).not.toContain(m.key);
    // The Erie goes to someone else, and what he said of it goes too.
    const s = structuredClone(first);
    s.companies['erie']!.controller = 'board';
    managerMonth(s, []);
    expect(mattersOf(s).some((x) => /^(net|lanes|rate):erie/.test(x.key))).toBe(false);
  });

  it('is a post like the others: a bookkeeper sees only what goes wrong, and an unpaid man takes his notes with him', () => {
    const s = copy();
    s.agents = { manager: 'bookkeeper' };
    delete s.managerBook;
    managerMonth(s, []);
    expect(mattersOf(s).length).toBeGreaterThan(0);
    expect(mattersOf(s).every((m) => !m.chance)).toBe(true);
    const gone = railStep(s, { type: 'hireAgent', kind: 'manager', id: null });
    expect(mattersOf(gone)).toEqual([]);
    expect(railStep(gone, { type: 'endTurn' }).managerBook).toBeUndefined();
  });

  it('goes with the save, and a save with a mangled matter is refused', () => {
    expect(parseSave(stringifySave(game)).managerBook).toEqual(game.managerBook);
    const bad = copy();
    bad.managerBook!.matters.push({ key: 'net:erie', title: 3, detail: '', worth: 1, since: 1 } as unknown as Matter);
    expect(() => parseSave(stringifySave(bad))).toThrow();
    expect(validAction({ type: 'dropMatter', key: 'net:erie' })).toBe(true);
    expect(validAction({ type: 'dropMatter', key: 3 } as never)).toBe(false);
  });
});
