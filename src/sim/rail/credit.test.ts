import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { newRailGame, bankOffers, bondTerms, refundOffer, bondsMonth, worldOf, RAIL_SCENARIOS, type RailGameState, type RailNews } from './railGame';
import { bankById, type BondIssue } from './banks';
import { cautionMonth, cautionTarget, creditOf, creditReport, creditWorth, earningsTrend, MAX_CAUTION, railroadHealth, tightness } from './credit';
import { buildingCredit, coverWanted, priceAt, yieldWanted, type RoadCredit } from './creditRule';
import { cycleMonth } from './cycle';
import { marginBuy, marginDown, marginMaint, MARGIN_MAINT } from './margin';
import { marginDownTrait } from './traits';
import { endTurn } from './month';
import { beginLine } from './rivalMind';
import { parseSave, stringifySave } from './saveGame';
import { bondQuote, bondWorth } from './wrecking';
import { marketMapOf } from './scenarios/marketRegions';

const TRUNK = 'trunk-lines-1865';
const opened = endTurn(newRailGame(TRUNK, 7));
const copy = () => structuredClone(opened);
const road = (over: Partial<RoadCredit> = {}): RoadCredit => ({ income: 2_000_000, interest: 1_000_000, debt: 10_000_000, property: 25_000_000, floating: 0, tight: 0.1, crunch: false, failing: false, trend: 0.03, ...over });
const tighten = (s: RailGameState, to: number) => { s.cycle = { ...s.cycle!, strain: to }; return s; };
/** Two years of books: every month of the second year earns this much of the first, before interest. */
const books = (s: RailGameState, id: string, k: number) => {
  const c = s.companies[id]!;
  const year = Array.from({ length: 12 }, (_, i) => c.results[c.results.length - 12 + i]!);
  const next = year.map((r) => { const op = (r.gross - r.expenses) * k; return { ...r, gross: r.expenses + op, net: op - r.interest }; });
  c.results = [...year, ...next];
  return s;
};

describe('the rule of credit', () => {
  it('asks more of a road the less it covers its interest', () => {
    const at = (cover: number) => yieldWanted(road({ income: cover * 1_000_000 }));
    for (let x = 0; x < 6; x += 0.25) expect(at(x + 0.25)).toBeLessThanOrEqual(at(x));
    expect(at(1)).toBeGreaterThan(at(3) + 0.02);
  });

  it('counts the trend, the debt against the property, floating debt and the money market', () => {
    const plain = yieldWanted(road());
    expect(yieldWanted(road({ trend: -0.2 }))).toBeGreaterThan(plain);
    expect(yieldWanted(road({ trend: 0.2 }))).toBeLessThan(plain);
    expect(yieldWanted(road({ property: 11_000_000 }))).toBeGreaterThan(plain);
    expect(yieldWanted(road({ floating: 0.5 }))).toBeGreaterThan(plain + 0.01);
    expect(yieldWanted(road({ tight: 0.8 }))).toBeGreaterThan(plain + 0.01);
    expect(coverWanted(road({ tight: 0.8 }))).toBeGreaterThan(coverWanted(road()) * 1.3);
    expect(coverWanted(road({ crunch: true }))).toBeCloseTo(coverWanted(road()) * 1.5, 6);
    expect(buildingCredit(road({ tight: 0.8 }))).toBeCloseTo(0.5, 6);
    expect(buildingCredit(road({ failing: true }))).toBeCloseTo(0.5, 6);
  });

  it('prices old bonds by the same return', () => {
    expect(priceAt(0.07, 0.07)).toBe(1);
    expect(priceAt(0.07, 0.1)).toBeCloseTo(0.7, 6);
    expect(priceAt(0.07, 0.055)).toBeGreaterThan(1);
    expect(priceAt(0.07, 0.055)).toBeLessThan(1.05);
  });
});

describe('credit on the pilot map', () => {
  it('is kept only where there are regional markets', () => {
    for (const { id } of RAIL_SCENARIOS) {
      if (marketMapOf(id)) continue;
      const g = newRailGame(id, 3);
      const rr = Object.keys(g.companies)[0]!;
      expect(creditOf(g, rr)).toBeNull();
      expect(creditReport(g, rr)).toBeNull();
      tighten(g, 0.9);
      expect(marginDown(g)).toBe(marginDownTrait(g));
      expect(marginMaint(g)).toBe(MARGIN_MAINT);
      expect(cautionMonth(g, [])).toBe(0);
      expect(g.cycle!.caution).toBeUndefined();
    }
  });

  it('makes a weak road pay more than a strong one, and its bonds fetch less', () => {
    const weak = creditReport(opened, 'erie')!, strong = creditReport(opened, 'pennsylvania')!;
    expect(weak.rate).toBeGreaterThan(strong.rate + 0.02);
    expect(bondWorth(opened, 'erie')).toBeLessThan(bondWorth(opened, 'pennsylvania') - 0.15);
    expect(bondTerms(opened, 'erie', 1_000_000)).toBeNull();
    expect(bondTerms(opened, 'pennsylvania', 1_000_000)!.rate).toBeLessThan(0.07);
  });

  it('follows earnings down, in the rate and in the price', () => {
    const up = books(copy(), 'baltimore-ohio', 1.1), down = books(copy(), 'baltimore-ohio', 0.6);
    expect(earningsTrend(up.companies['baltimore-ohio']!)).toBeCloseTo(0.1, 2);
    expect(earningsTrend(down.companies['baltimore-ohio']!)).toBeCloseTo(-0.4, 2);
    expect(bondTerms(down, 'baltimore-ohio', 500_000)!.rate).toBeGreaterThan(bondTerms(up, 'baltimore-ohio', 500_000)!.rate);
    expect(bondQuote(down, 'baltimore-ohio')).toBeLessThan(bondQuote(up, 'baltimore-ohio'));
  });

  it('asks more, and lends less, while money is tight', () => {
    const easy = bankOffers(tighten(copy(), 0), 'michigan-central', 1_000_000), tight = bankOffers(tighten(copy(), 0.8), 'michigan-central', 1_000_000);
    const open = (o: typeof easy) => o.filter((x) => x.offer).length;
    expect(open(tight)).toBeLessThan(open(easy));
    for (const [i, t] of tight.entries()) if (t.offer && easy[i]!.offer) expect(t.offer.rate).toBeGreaterThan(easy[i]!.offer!.rate);
  });

  it('does not hold a first line\'s slow start against a new road', () => {
    const s = books(copy(), 'harlem', 0.2);
    expect(creditOf(s, 'harlem')!.failing).toBe(true);
    s.companies['harlem']!.results = s.companies['harlem']!.results.map((r, i, all) => (i < all.length - 6 ? { ...r, gross: 0 } : r));
    expect(creditOf(s, 'harlem')!.failing).toBe(false);
  });

  it('weighs new bonds on the old ones', () => {
    expect(creditWorth(opened, 'hudson-river', { interest: 400_000, debt: 5_000_000 })!).toBeLessThan(creditWorth(opened, 'hudson-river')!);
  });

  it('will not refund a road that has weakened, and warns you a year ahead', () => {
    const issue: BondIssue = { bank: 'fisk', amount: 500_000, rate: 0.07, year: 1866, month: 6, sinking: 0 };
    const s = copy();
    s.year = 1865; s.month = 6;
    s.companies['harlem'] = { ...s.companies['harlem']!, controller: PLAYER, issues: [issue] };
    expect(bankById('fisk')).toBeDefined();
    const warned = (g: RailGameState) => { const news: RailNews[] = []; bondsMonth(g, news); return news.some((n) => /would not refund/.test(n.text)); };
    const sound = books(structuredClone(s), 'harlem', 1.5), failing = books(structuredClone(s), 'harlem', 0.5);
    expect(refundOffer(sound, 'harlem', issue, 500_000)).not.toBeNull();
    expect(refundOffer(failing, 'harlem', issue, 500_000)).toBeNull();
    expect(warned(sound)).toBe(false);
    expect(warned(failing)).toBe(true);
  });
});

describe('railroad earnings and the money market', () => {
  it('make lenders careful when they fall', () => {
    expect(cautionTarget({ growth: 0.05, unearned: 0.05 })).toBeCloseTo(0.1, 6);
    expect(cautionTarget({ growth: -0.1, unearned: 0.05 })).toBeGreaterThan(0.3);
    expect(cautionTarget({ growth: 0.05, unearned: 0.5 })).toBeGreaterThan(0.25);
    expect(cautionTarget({ growth: -0.9, unearned: 1 })).toBe(MAX_CAUTION);
  });

  it('tighten money for every road after a bad year', () => {
    const after = (k: number) => {
      const s = copy();
      for (const id of Object.keys(s.companies)) books(s, id, k);
      const news: RailNews[] = [];
      for (let i = 0; i < 9; i++) cycleMonth(s, news);
      return { s, news };
    };
    const good = after(1.05), bad = after(0.8);
    expect(railroadHealth(bad.s).growth!).toBeLessThan(-0.1);
    expect(tightness(bad.s)).toBeGreaterThan(tightness(good.s) + 0.2);
    expect(bad.s.cycle!.strain).toBeGreaterThan(good.s.cycle!.strain);
    expect(bad.news.filter((n) => /ask more for railroad paper/.test(n.text))).toHaveLength(1);
    expect(good.news.some((n) => /railroad paper/.test(n.text))).toBe(false);
  });

  it('raise what a broker wants down', () => {
    const easy = tighten(copy(), 0), tight = tighten(copy(), 0.8);
    expect(marginDown(easy)).toBe(marginDownTrait(easy));
    expect(marginDown(tight)).toBeCloseTo(marginDownTrait(tight) + 0.15, 6);
    expect(marginMaint(tight)).toBeCloseTo(MARGIN_MAINT + 0.05, 6);
    const buy = (s: RailGameState) => { const m = marginBuy(s, 'erie', 100_000); return typeof m === 'string' ? NaN : m.cash; };
    easy.cash = tight.cash = 1_000_000;
    expect(buy(tight)).toBeGreaterThan(buy(easy));
  });

  it('hold back a baron\'s next line, as they would yours', () => {
    const plan = (tight: number, k: number) => {
      const s = tighten(copy(), tight);
      const { scenario } = worldOf(s);
      const b = scenario.barons.find((x) => x.aims?.plans?.some(([rid]) => s.companies[rid]?.controller === x.id))!;
      const mine = new Set(b.aims!.plans!.map(([rid]) => rid));
      for (const id of mine) if (s.companies[id]) { books(s, id, k); s.companies[id]!.treasury = 100_000; }
      s.projects = [];
      const news: RailNews[] = [];
      return { began: beginLine(s, b, news), news };
    };
    expect(plan(0, 1.2).began).toBe(true);
    const held = plan(0.9, 0.3);
    expect(held.began).toBe(false);
    expect(held.news.some((n) => /puts off its line/.test(n.text))).toBe(true);
  });

  it('come through a save', () => {
    const s = copy();
    s.cycle = { ...s.cycle!, caution: 0.33, careful: true };
    expect(parseSave(stringifySave(s)).cycle).toMatchObject({ caution: 0.33, careful: true });
  });
});
