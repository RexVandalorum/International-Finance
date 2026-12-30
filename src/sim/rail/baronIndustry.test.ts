import { describe, expect, it, vi } from 'vitest';
import { newRailGame, worldOf, type RailGameState } from './railGame';
import { endTurn } from './month';
import { asksOf, companiesRunBy, HOUSEHOLD_PART, interestsOf, linesRunBy, MOST_LINES, baronDividend, purseOf } from './baronInterests';
import { backingFor, baronIndustryMonth, prizesFor, startVenture, takeCompany, venturesFor } from './baronIndustry';
import { buyOut, buyOutPrice, capitalistsMonth, rivalWorksOf } from './capitalists';
import { companyCredit, otherCompaniesMonth } from './companyShares';
import { blockPrice, firmMove, siegesMonth } from './firmControl';
import { firmEntries, firmKey } from './firmMarket';
import { calledOf, renewBond, type Works, type WorksBond } from './industry';
import { baronWorth } from './ending';
import { validateGame } from './saveGame';
import { linesOf, otherLinesOf } from './shipping';
import { FORCED_MONTHS, otherCosOf, passBlocks } from './worksCompany';
import { Rng } from '../rng';
import { PLAIN } from '../../testPlainMap';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const TRUNK = 'trunk-lines-1865';
const OPENING = newRailGame(TRUNK, 7);
const start = (cash = 5_000_000): RailGameState => ({ ...structuredClone(OPENING), cash });
const baron = (s: RailGameState, id: string) => worldOf(s).scenario.barons.find((b) => b.id === id)!;
/** Garrett with a purse deep enough for a works, and the works he then founds. */
function garrett() {
  const s = start();
  s.baronCash['garrett'] = 4_000_000;
  const b = baron(s, 'garrett');
  const before = s.baronCash['garrett']!;
  expect(startVenture(s, b, interestsOf(b)!, s.news)).toBe(true);
  return { s, b, before, co: companiesRunBy(s, 'garrett')[0]! };
}

describe('barons in industry', () => {
  it('sends the men of history where the record has them, and keeps the bankers out', () => {
    const s = start();
    expect(interestsOf(baron(s, 'lockwood'))).toBeUndefined();
    expect(interestsOf(baron(s, 'drew'))!.most).toBe(0);
    expect(linesRunBy(s, 'drew').map((l) => l.name)).toEqual(['People\'s Line']);
    expect(interestsOf(baron(s, 'thomson'))!.most).toBe(3);
    for (const b of worldOf(s).scenario.barons) {
      const want = interestsOf(b);
      if (want) expect(want.most).toBeLessThanOrEqual((b.aims?.building ?? 0) >= 0.5 || want.most === 3 ? 3 : 1);
    }
    expect(otherLinesOf(newRailGame('gateway-1847', 7))).toHaveLength(0);
  });

  it('founds a works out of his own purse, with the public and the houses for the rest', () => {
    const { s, before, co } = garrett();
    const [r] = rivalWorksOf(s).filter((x) => x.co === co.id);
    const his = (co.capital * co.block!) / co.shares;
    expect(before - s.baronCash['garrett']!).toBeCloseTo(his, -1);
    expect(his).toBeLessThanOrEqual(before * 0.25 + 1);
    const lent = (r!.bonds ?? []).reduce((n, x) => n + x.amount, 0);
    // What came in, less the house's commission, is in the plant or the treasury.
    expect(co.treasury + r!.invested).toBeGreaterThan(co.capital + lent * 0.95);
    expect(co.treasury + r!.invested).toBeLessThanOrEqual(co.capital + lent + 1);
    expect(co.block! / co.shares).toBeGreaterThan(0.5);
    expect(r!.owner).toBe(baron(s, 'garrett').name);
    expect(baronWorth(s, 'garrett')).toBeGreaterThan(s.baronCash['garrett']!);
    expect(() => validateGame(s)).not.toThrow();
  });

  it('wants a tenth and more on his money, and passes over what costs more than his purse runs to', () => {
    const s = start();
    const b = baron(s, 'garrett');
    for (const v of venturesFor(s, b)) expect(v.roi).toBeGreaterThanOrEqual(0.12);
    s.baronCash['garrett'] = 100_000;
    expect(backingFor(s, b, interestsOf(b)!, 400_000, 100_000, 0.15)).toBeNull();
    expect(startVenture(s, b, interestsOf(b)!, s.news)).toBe(false);
  });

  it('takes a company from other men for their price, and pays another baron for his', () => {
    const { s, co } = garrett();
    // A year on, with good accounts, Scott wants it.
    for (let k = 0; k < 12; k++) co.books.push({ year: 1864, month: k + 1, revenue: 40_000, net: 12_000, treasury: 0 });
    co.got = 0;
    const b = baron(s, 'scott');
    s.baronCash['scott'] = 40_000_000;
    s.otherCos = [co];
    s.rivalWorks = rivalWorksOf(s).filter((r) => r.co === co.id);
    const e = firmEntries(s).find((x) => x.f === co)!;
    const { total } = blockPrice(s, e);
    const [seller, buyer] = [s.baronCash['garrett']!, s.baronCash['scott']!];
    expect(prizesFor(s, b, interestsOf(b)!).map((x) => x.f)).toEqual([co]);
    expect(takeCompany(s, b, interestsOf(b)!, s.news)).toBe(true);
    expect(s.baronCash['garrett']! - seller).toBe(total);
    expect(buyer - s.baronCash['scott']!).toBe(total);
    expect(co.baron).toBe('scott');
    expect(rivalWorksOf(s)[0]!.owner).toBe(b.name);
    // He has it for some years before another baron may ask.
    s.baronCash['garrett'] = 40_000_000;
    expect(prizesFor(s, baron(s, 'garrett'), interestsOf(baron(s, 'garrett'))!)).toHaveLength(0);
  });

  it('sells you his company for his price, and for less when he is pressed for money', () => {
    const { s, co } = garrett();
    const b = baron(s, 'garrett');
    const e = firmEntries(s).find((x) => x.f === co)!;
    const dear = blockPrice(s, e).total;
    const had = s.baronCash['garrett']!;
    s.baronCash['garrett'] = 50_000;
    expect(asksOf(s, b)).toBeLessThan(interestsOf(b)!.asks);
    expect(blockPrice(s, e).total).toBeLessThan(dear);
    s.baronCash['garrett'] = had;
    const cash = s.cash;
    expect(firmMove(s, firmKey('company', co.id), 'block', s.news)).toBe(true);
    expect(cash - s.cash).toBe(dear);
    expect(s.baronCash['garrett']).toBe(had + dear);
    expect(s.industryCos!.map((c) => c.id)).toContain(co.id);
    expect(co.baron).toBeUndefined();
    expect(s.industries!.some((w) => w.co === co.id)).toBe(true);
  });

  it('loses a company he cannot carry to its creditors, who sell its works cheap', () => {
    const { s, co } = garrett();
    const [r] = rivalWorksOf(s).filter((x) => x.co === co.id);
    Object.assign(r!, { building: 0, books: [{ year: s.year, month: s.month, tons: 0, revenue: 0, freight: 0, inputs: 0, wages: 0, upkeep: 0, net: -10_000 }] });
    s.creditCrunch = 0;
    const calm = companyCredit(s, co);
    s.creditCrunch = 6;
    expect(companyCredit(s, co)).toBe(Math.round(calm / 2));
    co.treasury = -calm;
    otherCompaniesMonth(s, s.news);
    expect(otherCosOf(s)).not.toContain(co);
    expect(r!.co).toBeUndefined();
    expect(r!.sale!.price).toBeLessThan(r!.invested * 0.5);
    expect(s.news.some((n) => /John W\. Garrett's company.*creditors take the works/.test(n.text))).toBe(true);
    // Anyone may have it for that, and then the capitalists do.
    const mine = structuredClone(s);
    const price = buyOutPrice(r!);
    expect(buyOut(mine, r!.id, mine.news)).toBe(true);
    expect(s.cash - mine.cash).toBe(price);
    s.month += FORCED_MONTHS;
    capitalistsMonth(s, new Rng(3), s.news);
    expect(r!.sale).toBeUndefined();
    expect(r!.owner).toMatch(/capitalists$/);
  });

  it('leaves his companies to his heir, or to trustees who sell at the market', () => {
    const { s, co } = garrett();
    const b = baron(s, 'garrett');
    const e = firmEntries(s).find((x) => x.f === co)!;
    const dear = blockPrice(s, e).total;
    const heir = structuredClone(s);
    passBlocks(heir, b, baron(heir, 'scott'));
    expect(companiesRunBy(heir, 'scott')).toHaveLength(1);
    passBlocks(s, b);
    expect(co.owner).toBe(`trustees of ${b.name}'s estate`);
    expect(blockPrice(s, e).total).toBeLessThan(dear);
    s.month += FORCED_MONTHS;
    baronIndustryMonth(s, []);
    expect(co.forced).toBeUndefined();
    expect(co.owner).toMatch(/capitalists$/);
  });

  it('comes for a company of yours with his own money', () => {
    let hit = false;
    for (let seed = 1; seed <= 40 && !hit; seed++) {
      const s = start();
      s.seed = seed;
      for (const id of ['vanderbilt', 'garrett', 'gould']) s.baronCash[id] = 30_000_000;
      const e = firmEntries(s).find((x) => x.f.quote && x.kind === 'company')!;
      s.otherCos = otherCosOf(s).filter((c) => c !== e.f);
      Object.assign(e.f, { mine: Math.round(e.f.shares! * 0.3), block: undefined, owner: undefined });
      delete e.f.block;
      s.industryCos = [e.f as (typeof s.industryCos & object)[number]];
      const before = { ...s.baronCash };
      for (let k = 0; k < 12 && !e.f.baron; k++) {
        siegesMonth(s, s.news);
        s.month = (s.month % 12) + 1;
      }
      if (!e.f.baron || !e.f.block) continue;
      hit = true;
      expect(s.baronCash[e.f.baron]!).toBeLessThan(before[e.f.baron]!);
      expect(s.news.some((n) => n.text.includes('he means to have the chair'))).toBe(true);
    }
    expect(hit).toBe(true);
  });

  it('spends a quarter of his dividends on his household where works are companies, and nowhere else', () => {
    const s = start();
    // Garrett lives in the usual style. Some of the others have a style of their own.
    const before = s.baronCash['garrett'] ?? 0;
    baronDividend(s, 'garrett', 1_000);
    expect(s.baronCash['garrett']! - before).toBeCloseTo(1_000 * (1 - HOUSEHOLD_PART));
    const other = { scenarioId: PLAIN, baronCash: { x: 0 } };
    baronDividend(other, 'x', 1_000);
    expect(other.baronCash.x).toBe(1_000);
  });

  it('gives you his boats when you play the man who has them', () => {
    const g = newRailGame(TRUNK, 7, { baron: 'drew' });
    expect(linesOf(g).map((l) => l.name)).toEqual(['People\'s Line']);
    expect(otherLinesOf(g).filter((l) => l.baron === 'drew')).toHaveLength(0);
    expect(linesOf(g)[0]!.mine).toBeGreaterThan(linesOf(g)[0]!.shares! / 2);
    expect(linesOf(g)[0]!.block).toBeUndefined();
    expect(() => validateGame(g)).not.toThrow();
    expect(() => validateGame(endTurn(g))).not.toThrow();
  });

  it('winds up a line that has lost its last boat and would not pay with another', () => {
    const s = start();
    const [l] = linesRunBy(s, 'drew');
    l!.fleet = [];
    const cash = s.baronCash['drew']!;
    baronIndustryMonth(s, s.news);
    expect(linesRunBy(s, 'drew')).toHaveLength(0);
    expect(s.baronCash['drew']! - cash).toBeCloseTo((l!.treasury * l!.block!) / l!.shares!, 0);
    expect(s.news.some((n) => /People's Line has no boat left/.test(n.text))).toBe(true);
  });

  it('keeps every man inside his limits over the years, and his purse above nothing', () => {
    let g = newRailGame(TRUNK, 23);
    const ventures: Record<string, number[]> = {};
    for (let i = 0; i < 60; i++) {
      g = endTurn(g);
      for (const [id, at] of Object.entries(g.baronVentures ?? {})) if (ventures[id]?.at(-1) !== at) (ventures[id] ??= []).push(at);
      expect(otherLinesOf(g).filter((l) => l.baron).length).toBeLessThanOrEqual(MOST_LINES);
      for (const b of worldOf(g).scenario.barons) {
        const want = interestsOf(b);
        expect(companiesRunBy(g, b.id).length).toBeLessThanOrEqual(want ? want.most + want.grabs : 0);
        expect(g.baronCash[b.id] ?? 0).toBeGreaterThanOrEqual(0);
      }
      for (const { f } of firmEntries(g)) expect((f.block ?? 0) + (f.mine ?? 0)).toBeLessThanOrEqual(f.shares!);
    }
    expect(Object.values(ventures).flat().length).toBeGreaterThan(4);
    for (const at of Object.values(ventures)) for (let k = 1; k < at.length; k++) expect(at[k]! - at[k - 1]!).toBeGreaterThanOrEqual(12);
    expect(() => validateGame(g)).not.toThrow();
  }, 90_000);
});

describe('bonds a works cannot pay', () => {
  const works = (net: number): { w: Pick<Works, 'books' | 'bonds'>; b: WorksBond } => {
    const b: WorksBond = { id: 1, amount: 100_000, rate: 0.08, due: 0, issued: [1865, 1] };
    return { w: { bonds: [b], books: Array.from({ length: 12 }, (_, i) => ({ year: 1865, month: i + 1, tons: 0, revenue: 0, freight: 0, inputs: 0, wages: 0, upkeep: 0, net })) }, b };
  };

  it('are renewed whole for a works that earns, and called for half where it does not', () => {
    const s = start();
    s.creditCrunch = 0;
    const good = works(3_000);
    expect(renewBond(s, good.w, good.b)).toBe(0);
    expect(good.b.amount).toBe(100_000);
    expect(good.b.rate).toBeCloseTo(0.1);
    const poor = works(500);
    expect(renewBond(s, poor.w, poor.b)).toBe(50_000);
    expect(poor.b.amount).toBe(50_000);
    expect(poor.b.due).toBe(s.year * 12 + s.month - 1 + 60);
  });

  it('are called sooner in a panic, and never on maps without companies', () => {
    const s = start();
    const { w, b } = works(1_200);
    s.creditCrunch = 0;
    expect(calledOf(s, w, b)).toBe(0);
    s.creditCrunch = 6;
    expect(calledOf(s, w, b)).toBe(50_000);
    expect(calledOf({ scenarioId: PLAIN, creditCrunch: 6 }, w, b)).toBe(0);
  });

  it('leave a purse as it is where a baron has none', () => expect(purseOf({ baronCash: {} }, 'nobody')).toBe(0));
});
