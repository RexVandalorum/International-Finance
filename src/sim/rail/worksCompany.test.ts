import { describe, expect, it, vi } from 'vitest';
import { newRailGame, railNetWorth, railStep, worldOf, type RailAction, type RailGameState } from './railGame';
import { companyWorth, expandProblem, foundingCostAt, industriesWorth, industryMonth, saleProceeds, worksDebt, worksValue, type Works, type WorksKind } from './industry';
import { corpCandidates, officersOf, staffed } from './corpOfficers';
import { companiesMonth, companyCredit, dealRoom, majority, outsideDemand, sharePrices, shareQuote, worksDemand } from './companyShares';
import { companiesOf, companyOf, withCompanies, worksIn, yourPart, type IndustryCo } from './worksCompany';
import { worthSnap } from './worthBook';
import { homePorts, lineWorth, classesFor, callable, vesselCost } from './shipping';
import { cashOutlook } from '../../ui/rail/cashOutlook';
import { parseSave, stringifySave, validateGame } from './saveGame';
import { Rng } from '../rng';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const TRUNK = 'trunk-lines-1865';
const OPENING = newRailGame(TRUNK, 5);
const start = (cash = 5_000_000): RailGameState => ({ ...structuredClone(OPENING), cash });
const go = (s: RailGameState, ...acts: RailAction[]) => acts.reduce((g, a) => railStep(g, a), s);

/** A company with one open works, and a history of `net` a month if given. */
function company(kind: WorksKind = 'colliery', city = 'pottsville', months = 0, net = 5_000, s = start()): RailGameState {
  const g = structuredClone(go(s, { type: 'foundWorks', kind, city }));
  const w = g.industries!.at(-1)!;
  const co = companyOf(g, w)!;
  w.building = 0;
  for (let k = months; k > 0; k--) {
    const at = g.year * 12 + g.month - 1 - k;
    const when = { year: Math.floor(at / 12), month: (at % 12) + 1 };
    w.books.push({ ...when, tons: 100, revenue: net * 3, freight: 0, inputs: 0, wages: net * 2, upkeep: 0, net });
    co.books.push({ ...when, revenue: net * 3, net, treasury: 0 });
  }
  return g;
}
const first = (s: RailGameState): IndustryCo => companiesOf(s)[0]!;
const month = (s: RailGameState) => {
  industryMonth(s, worldOf(s), new Rng(1), s.news);
  companiesMonth(s, s.news);
};

describe('works as companies', () => {
  it('founds a company with the works, paid for by its shareholders', () => {
    const s = start();
    const cost = foundingCostAt(s, worldOf(s).network, 'furnace', 'harrisburg');
    const all = go(s, { type: 'foundWorks', kind: 'furnace', city: 'harrisburg' });
    expect(all.cash).toBe(s.cash - cost);
    expect(first(all)).toMatchObject({ capital: cost, treasury: 0, shares: Math.round(cost / 100), mine: Math.round(cost / 100) });
    const demand = worksDemand(s, 'furnace', 'harrisburg');
    expect(demand).toBeGreaterThan(0.05);
    const part = go(s, { type: 'foundWorks', kind: 'furnace', city: 'harrisburg', stake: 1 - demand });
    expect(s.cash - part.cash).toBeCloseTo(cost * (1 - demand), -3);
    expect(yourPart(first(part))).toBeCloseTo(1 - demand, 2);
    // More than others will take is refused.
    expect(go(s, { type: 'foundWorks', kind: 'furnace', city: 'harrisburg', stake: 0.505 })).toBe(s);
    validateGame(part);
  });

  it('leaves a map with no regional markets owning works as it did', () => {
    const s = { ...structuredClone(newRailGame(PLAIN, 5)), cash: 5_000_000 };
    const net = worldOf(s).network;
    const city = [...net.cities.keys()].find((c) => go(s, { type: 'foundWorks', kind: 'flourmill', city: c }) !== s)!;
    const g = go(s, { type: 'foundWorks', kind: 'flourmill', city });
    expect(g.industries).toHaveLength(1);
    expect(g.industries![0]!.co).toBeUndefined();
    expect(g.industryCos).toBeUndefined();
    expect(withCompanies(g)).toBe(g);
    expect(outsideDemand({ ...g, creditCrunch: 3 }, 1)).toBe(0);
  });

  it('keeps a works\' earnings in the treasury and pays them out by halves', () => {
    const s = company('colliery', 'pottsville', 5);
    s.month = 6;
    first(s).payout = 'all';
    first(s).treasury = 200_000;
    const cash = s.cash;
    const w = s.industries![0]!;
    month(s);
    const co = first(s);
    const net = w.books.at(-1)!.net;
    const book = co.books.at(-1)!;
    expect(book.dividend).toBeGreaterThan(0);
    expect(book.dividend).toBeCloseTo(5 * 5_000 + net, -3);
    expect(s.cash).toBe(cash + book.dividend!);
    expect(co.treasury).toBe(200_000 + net - book.dividend!);
  });

  it('earns what a works of your own earns', () => {
    const s = company('furnace', 'pittsburgh');
    first(s).officers = go(s, { type: 'hireCorpOfficer', kind: 'works', id: s.industries![0]!.id, post: 'president', candidate: 0 }).industryCos![0]!.officers;
    first(s).treasury = 500_000;
    const bare = structuredClone(s);
    bare.industries![0]!.officers = first(bare).officers;
    delete bare.industries![0]!.co;
    delete bare.industryCos;
    const cash = bare.cash;
    const [a, b] = [new Rng(3), new Rng(3)];
    for (let m = 0; m < 12; m++) {
      industryMonth(s, worldOf(s), a, []);
      industryMonth(bare, worldOf(bare), b, []);
    }
    expect(s.industries![0]!.books).toEqual(bare.industries![0]!.books);
    expect(first(s).treasury - 500_000).toBe(bare.cash - cash);
  });

  it('pays every share alike', () => {
    const s = company('colliery', 'pottsville', 6);
    const co = first(s);
    co.treasury = 100_000;
    co.mine = Math.ceil(co.shares * 0.6);
    const g = go(s, { type: 'firmDividend', firm: 'company', id: co.id, amount: 50_000 });
    expect(g.cash - s.cash).toBe(Math.round(50_000 * yourPart(co)));
    expect(first(g).treasury).toBe(50_000);
    expect(go(s, { type: 'firmDividend', firm: 'company', id: co.id, amount: 100_001 })).toBe(s);
  });

  it('pays for plant, bonds and officers out of the treasury', () => {
    const s = company('furnace', 'pittsburgh');
    const net = worldOf(s).network;
    const id = s.industries![0]!.id;
    expect(expandProblem(s, id, net)).toMatch(/treasury/);
    const bonds = go(s, { type: 'worksBonds', id, amount: 50_000, years: 10 });
    expect(bonds.cash).toBe(s.cash);
    expect(first(bonds).treasury).toBe(48_750);
    const paid = go(bonds, { type: 'companyPayIn', id: first(bonds).id, amount: 400_000 });
    expect(paid.cash).toBe(s.cash - 400_000);
    const grown = go(paid, { type: 'expandWorks', id });
    expect(grown.cash).toBe(paid.cash);
    expect(first(grown).treasury).toBeLessThan(first(paid).treasury);
    const hired = go(paid, { type: 'hireCorpOfficer', kind: 'works', id, post: 'treasurer', candidate: 0 }, { type: 'hireCorpOfficer', kind: 'works', id, post: 'manager', candidate: 0 });
    expect(first(hired).officers?.treasurer).toBeDefined();
    expect(first(hired).officers?.manager).toBeUndefined();
    expect(hired.industries![0]!.officers).toEqual({ manager: expect.anything() });
    const fired = go(hired, { type: 'fireCorpOfficer', kind: 'works', id, post: 'treasurer' });
    expect(fired.cash).toBe(hired.cash);
    expect(first(fired).treasury).toBeLessThan(first(hired).treasury);
  });

  it('holds several works, with one set of heads between them', () => {
    let s = go(company('colliery', 'pottsville', 6), { type: 'companyPayIn', id: first(company()).id, amount: 2_000_000 });
    const co = first(s).id;
    const [one] = s.industries!;
    s = go(s, { type: 'hireCorpOfficer', kind: 'works', id: one!.id, post: 'president', candidate: 0 });
    const pay = first(s).officers!.president!.salary;
    const cash = s.cash;
    s = structuredClone(go(s, { type: 'foundWorks', kind: 'furnace', city: 'pittsburgh', co }));
    expect(s.cash).toBe(cash);
    expect(companiesOf(s)).toHaveLength(1);
    expect(worksIn(s, co)).toHaveLength(2);
    const [a, b] = s.industries as [Works, Works];
    b.building = 0;
    expect(first(s).officers!.president!.salary).toBeGreaterThanOrEqual(pay);
    expect(staffed(s, a).headShare! + staffed(s, b).headShare!).toBeCloseTo(1, 6);
    expect(officersOf(s, 'works', b.id)!.president).toBe(first(s).officers!.president);
    expect(corpCandidates(s, 'works', a.id, 'counsel').map((e) => e.name)).toEqual(corpCandidates(s, 'works', b.id, 'counsel').map((e) => e.name));
    // Selling one keeps the company; selling the last ends it.
    const sold = go(s, { type: 'sellWorks', id: b.id });
    expect(sold.cash).toBe(s.cash);
    expect(first(sold).treasury).toBe(first(s).treasury + saleProceeds(s, b));
    const last = go(sold, { type: 'sellWorks', id: a.id });
    expect(companiesOf(last)).toHaveLength(0);
    expect(last.cash).toBe(sold.cash + saleProceeds(sold, sold.industries![0]!));
  });

  it('sells, issues and buys back shares without giving up control', () => {
    const s = company('colliery', 'pottsville', 8);
    const co = first(s);
    co.treasury = 20_000;
    expect(shareQuote(company('colliery', 'pottsville', 3), 'company', first(company()).id, 'sell', 1)).toMatch(/half a year/);
    const { worth, bid, ask } = sharePrices(s, co);
    expect(bid).toBeLessThan(worth);
    expect(ask).toBeGreaterThan(worth);
    const room = dealRoom(s, co, 'sell');
    expect(co.mine - room).toBe(majority(co.shares));
    const before = railNetWorth(s);
    const sold = go(s, { type: 'firmShares', firm: 'company', id: co.id, deal: 'sell', shares: room });
    expect(sold.cash).toBe(s.cash + Math.round(room * bid));
    expect(railNetWorth(sold)).toBeLessThan(before);
    expect(dealRoom(sold, first(sold), 'sell')).toBe(0);
    expect(shareQuote(sold, 'company', co.id, 'sell', 1)).toMatch(/more than half/);
    const back = go(sold, { type: 'firmShares', firm: 'company', id: co.id, deal: 'buy', shares: room });
    expect(yourPart(first(back))).toBe(1);
    expect(railNetWorth(back)).toBeLessThan(railNetWorth(sold));
    const issued = go(s, { type: 'firmShares', firm: 'company', id: co.id, deal: 'issue', shares: 200 });
    expect(issued.cash).toBe(s.cash);
    expect(first(issued)).toMatchObject({ shares: co.shares + 200, mine: co.mine, treasury: 20_000 + Math.round(200 * bid) });
    const retired = go(issued, { type: 'firmShares', firm: 'company', id: co.id, deal: 'retire', shares: 100 });
    expect(first(retired).shares).toBe(co.shares + 100);
  });

  it('gives fair value for money paid in and for companies joined', () => {
    let s = company('furnace', 'pittsburgh', 8, 6_000, company('colliery', 'pottsville', 8));
    const [a, b] = companiesOf(s) as [IndustryCo, IndustryCo];
    a.mine = Math.ceil(a.shares * 0.7);
    const worth = industriesWorth(s);
    const paid = go(s, { type: 'companyPayIn', id: a.id, amount: 100_000 });
    expect(industriesWorth(paid)).toBeCloseTo(worth + 100_000, -3);
    s = go(s, { type: 'combineCompanies', id: a.id, into: b.id, name: 'Keystone Iron Company' });
    expect(companiesOf(s)).toHaveLength(1);
    expect(first(s).name).toBe('Keystone Iron Company');
    expect(worksIn(s, b.id)).toHaveLength(2);
    expect(industriesWorth(s)).toBeCloseTo(worth, -3);
    expect(first(s).books.at(-1)!.net).toBe(11_000);
  });

  it('charges interest on notes and sells up a company past its limit', () => {
    const s = company();
    const co = first(s);
    co.treasury = -10_000;
    month(s);
    expect(first(s).books.at(-1)!.interest).toBeGreaterThan(0);
    co.treasury = -companyCredit(s, co) - 50_000;
    month(s);
    expect(companiesOf(s)).toHaveLength(0);
    expect(s.industries).toHaveLength(0);
    expect(s.news.some((n) => /creditors take the works/.test(n.text))).toBe(true);
  });

  it('counts your part of each company once in your worth and your outlook', () => {
    const s = company('colliery', 'pottsville', 8);
    const co = first(s);
    co.mine = Math.ceil(co.shares * 0.6);
    co.treasury = 40_000;
    co.books.at(-3)!.dividend = 12_000;
    const w = s.industries![0]!;
    expect(companyWorth(s, co)).toBe(40_000 + worksValue(w) - worksDebt(w));
    expect(worthSnap(s).parts.works).toBeCloseTo(companyWorth(s, co) * yourPart(co), 0);
    expect(Object.values(worthSnap(s).parts).reduce((x, y) => x + y!, 0)).toBeCloseTo(railNetWorth(s), -1);
    expect(cashOutlook(s).works).toBe(0);
    expect(cashOutlook(s).income - cashOutlook({ ...s, industryCos: [] }).income).toBeCloseTo(2_000, 0);
  });

  it('turns the works and lines of an older save into companies owned outright', () => {
    let s = company('furnace', 'pittsburgh', 6);
    s = go(s, { type: 'hireCorpOfficer', kind: 'works', id: s.industries![0]!.id, post: 'president', candidate: 0 }, { type: 'hireCorpOfficer', kind: 'works', id: s.industries![0]!.id, post: 'manager', candidate: 1 });
    const old = structuredClone(s);
    const w = old.industries![0]!;
    w.officers = { ...w.officers, ...first(old).officers };
    delete w.co;
    delete old.industryCos;
    const read = parseSave(stringifySave(old));
    expect(industriesWorth(read)).toBe(industriesWorth(old));
    expect(read.cash).toBe(old.cash);
    expect(first(read)).toMatchObject({ name: w.name, treasury: 0, payout: 'all' });
    expect(yourPart(first(read))).toBe(1);
    expect(read.industries![0]!.co).toBe(first(read).id);
    expect(officersOf(read, 'works', w.id)).toEqual(w.officers);
    expect(first(read).id).not.toBe(w.id);
    expect(withCompanies(read)).toBe(read);
  });

  it('gives shipping lines shares too', () => {
    const s = start();
    const net = worldOf(s).network;
    const home = homePorts(s, net, 'ocean')[0]!.id;
    const cls = classesFor('ocean', s.year)[0]!;
    const calls = callable(s, net, 'ocean', home).slice(0, 2);
    const capital = vesselCost(s, cls) + 100_000;
    let g = go(s, { type: 'foundLine', kind: 'ocean', home, calls, cls, capital });
    const l = g.shippingLines![0]!;
    expect(l).toMatchObject({ shares: Math.round(capital / 100), mine: Math.round(capital / 100) });
    g = structuredClone(g);
    g.shippingLines![0]!.mine = Math.ceil(l.shares! * 0.75);
    const line = g.shippingLines![0]!;
    const paid = go(g, { type: 'firmDividend', firm: 'line', id: line.id, amount: 40_000 });
    expect(paid.cash - g.cash).toBe(Math.round(40_000 * yourPart(line)));
    const old = structuredClone(g);
    delete old.shippingLines![0]!.shares;
    delete old.shippingLines![0]!.mine;
    const read = parseSave(stringifySave(old));
    expect(yourPart(read.shippingLines![0]!)).toBe(1);
    expect(lineWorth(read.shippingLines![0]!, 1)).toBe(lineWorth(line, 1));
  });
});
