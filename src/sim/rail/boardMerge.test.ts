import { describe, expect, it, vi } from 'vitest';
import { newRailGame, railStep, worldOf, type RailAction, type RailGameState } from './railGame';
import { industryMonth, type WorksKind } from './industry';
import { appointCorp, corpCandidates, corpSalesFactor, headPay, headSaving, staffed, STRETCH, type CorpPost } from './corpOfficers';
import { boardSeats, combineQuote, companiesMonth, joinFirms, joinIssue } from './companyShares';
import { companiesOf, otherCosOf, worksIn, type IndustryCo } from './worksCompany';
import { validateGame } from './saveGame';
import { Rng } from '../rng';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const TRUNK = 'trunk-lines-1865';
const OPENING = newRailGame(TRUNK, 5);
const go = (s: RailGameState, ...acts: RailAction[]) => acts.reduce((g, a) => railStep(g, a), s);

/** A company with one open works and a full slate of officers, the abler or the plainer of the men on offer. */
function company(s: RailGameState, kind: WorksKind, city: string, pick: 'best' | 'worst'): RailGameState {
  const g = structuredClone(go(s, { type: 'foundWorks', kind, city }));
  const w = g.industries!.at(-1)!;
  w.building = 0;
  for (const post of ['president', 'manager', 'treasurer', 'counsel'] as CorpPost[]) {
    const e = corpCandidates(g, 'works', w.id, post)[0]!;
    appointCorp(g, 'works', w.id, post, { ...e, skill: pick === 'best' ? 0.9 : 0.4, traits: [] });
  }
  return g;
}
function two(): [RailGameState, IndustryCo, IndustryCo] {
  const s = company(company({ ...structuredClone(OPENING), cash: 5_000_000 }, 'colliery', 'pottsville', 'worst'), 'furnace', 'pittsburgh', 'best');
  const [a, b] = companiesOf(s) as [IndustryCo, IndustryCo];
  return [s, a, b];
}

describe('one board when two companies join', () => {
  it('keeps the abler man in each head office unless you choose, pays the other off, and leaves each works its manager', () => {
    const [s, a, b] = two();
    const managers = s.industries!.map((w) => w.officers!.manager!.name);
    const q = combineQuote(s, b.id, a.id);
    if (typeof q === 'string') throw new Error(q);
    for (const h of q.heads) expect(h.keep).toBe('from');
    expect(q.severance).toBe(q.heads.reduce((t, h) => t + Math.round(h.into!.salary * 0.5), 0));
    const keep = { president: 'into' as const };
    const chosen = combineQuote(s, b.id, a.id, keep);
    if (typeof chosen === 'string') throw new Error(chosen);
    const g = go(s, { type: 'combineCompanies', id: b.id, into: a.id, keep });
    const co = companiesOf(g)[0]!;
    expect(companiesOf(g)).toHaveLength(1);
    expect(co.officers!.president!.name).toBe(a.officers!.president!.name);
    expect(co.officers!.treasurer!.name).toBe(b.officers!.treasurer!.name);
    expect(co.officers!.counsel!.name).toBe(b.officers!.counsel!.name);
    expect(g.industries!.map((w) => w.officers!.manager!.name)).toEqual(managers);
    expect(co.treasury).toBe(a.treasury + b.treasury - chosen.severance);
    expect(co.log!.at(-1)!.text).toMatch(/leave the board/);
    expect(() => validateGame(g)).not.toThrow();
  });

  it('pays one set of heads for less than two, but spreads the president thinner', () => {
    const [s, a, b] = two();
    const works = [...worksIn(s, a.id), ...worksIn(s, b.id)];
    expect(headPay(works)).toBeLessThan(headPay(worksIn(s, a.id)) + headPay(worksIn(s, b.id)));
    expect(headSaving(works)).toBeGreaterThan(0);
    const q = combineQuote(s, b.id, a.id);
    if (typeof q === 'string') throw new Error(q);
    expect(q.saving).toBe(Math.round(headSaving(works)));
    expect(q.spread).toBe(2);
    const g = go(s, { type: 'combineCompanies', id: b.id, into: a.id });
    const w = g.industries![0]!;
    const alone = { ...staffed(g, w), spread: 1 };
    expect(corpSalesFactor(staffed(g, w)) / corpSalesFactor(alone)).toBeCloseTo(1 - STRETCH, 6);
  });

  it('pays the general manager with the hands, and the heads from the office', () => {
    const [s, a] = two();
    const g = structuredClone(s);
    industryMonth(g, worldOf(g), new Rng(1), g.news);
    companiesMonth(g, g.news);
    const w = g.industries!.find((x) => x.co === a.id)!;
    const heads = (['president', 'treasurer', 'counsel'] as const).reduce((t, p) => t + a.officers![p]!.salary, 0);
    expect(w.books.at(-1)!.office).toBe(Math.round(heads / 12));
  });

  it('seats the directors by the shares, so a block in the company joined into gains seats', () => {
    expect(boardSeats({ shares: 100, mine: 60, block: 30 })).toEqual({ yours: 4, block: 2, public: 1 });
    expect(boardSeats({ shares: 0 })).toEqual({ yours: 7, block: 0, public: 0 });
    const [s, a, b] = two();
    a.mine = Math.round(a.shares * 0.55);
    a.block = Math.round(a.shares * 0.4);
    a.owner = 'Boston capitalists';
    const q = combineQuote(s, b.id, a.id);
    if (typeof q === 'string') throw new Error(q);
    expect(q.after.block).toBe(a.block);
    expect(q.seats.after.yours).toBeGreaterThanOrEqual(q.seats.before.yours);
    const g = go(s, { type: 'combineCompanies', id: b.id, into: a.id });
    expect(companiesOf(g)[0]!.block).toBe(a.block);
  });

  it('joins other men\'s companies the same way, with your shares in the one that goes', () => {
    const g = structuredClone(OPENING);
    const [from, to] = otherCosOf(g) as [IndustryCo, IndustryCo];
    from.mine = 100;
    const issue = joinIssue(g, from, to)!;
    const before = { shares: to.shares, works: g.rivalWorks!.filter((r) => r.co === from.id || r.co === to.id).length };
    joinFirms(g, from, to, issue, (to.block ?? 0) + Math.round(((from.block ?? 0) / from.shares) * issue));
    expect(otherCosOf(g)).not.toContain(from);
    expect(to.shares).toBe(before.shares + issue);
    expect(to.mine).toBe(Math.round((issue * 100) / from.shares));
    expect(g.rivalWorks!.filter((r) => r.co === to.id)).toHaveLength(before.works);
    expect((to.block ?? 0) + (to.mine ?? 0)).toBeLessThanOrEqual(to.shares);
  });
});
