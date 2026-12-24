import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { PLAYER } from './control';
import { foundWorks, worksOf } from './industry';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import {
  DRAWBACK, estimateRebate, expose, exposureOdds, rebateProblem, rebatesMonth, recordRebates, shippersFor, worksFor, type Rebate,
} from './rebates';

const SCENARIO = 'trunk-lines-1865';

/** A game where you run a line. */
function running(id: string, seed = 1): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  g.companies[id]!.controller = PLAYER;
  g.holdings[id] = Math.round(g.companies[id]!.shares * 0.3);
  g.cash = 5_000_000;
  return g;
}

const deal = (over: Partial<Rebate>): Rebate => ({ id: 99, railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.2, since: [1865, 1], paid: 50_000, ...over });

describe('secret rebates', () => {
  it('finds the great shippers in a road\'s towns, contested ones first', () => {
    const g = running('harlem');
    const list = shippersFor(g, 'harlem');
    const ny = list.find((s) => s.city === 'new-york' && s.freight === 'merchandise');
    expect(ny).toBeDefined();
    expect(ny!.contested).toBe(true);
    expect(ny!.name).toBe('the New York wholesale houses');
    expect(list[0]!.contested).toBe(true);
  });

  it('pays on contested freight and loses where the road has it all already', () => {
    const g = running('harlem');
    const won = estimateRebate(g, 'harlem', 'new-york', 'merchandise', 0.2);
    expect(won.shareAfter).toBeGreaterThan(won.shareBefore * 1.5);
    expect(won.paid).toBeGreaterThan(0);
    expect(won.gain).toBeGreaterThan(0);
    const g2 = running('ny-central');
    const sure = shippersFor(g2, 'ny-central', 99).find((s) => !s.contested)!;
    expect(sure).toBeDefined();
    expect(estimateRebate(g2, 'ny-central', sure.city, sure.freight, 0.2).gain).toBeLessThan(0);
  });

  it('refuses deals it cannot make', () => {
    const g = running('harlem');
    expect(rebateProblem(g, { railroad: 'erie', city: 'new-york', freight: 'merchandise', cut: 0.2 })).toBe('You must run the road.');
    expect(rebateProblem(g, { railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.5 })).toBe('No such rebate.');
    expect(rebateProblem(g, { railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.2, drawback: true })).toMatch(/drawback/);
    expect(rebateProblem(g, { railroad: 'harlem', city: 'chicago', freight: 'grain', cut: 0.2 })).toMatch(/does not reach/);
    expect(rebateProblem(g, { railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.2 })).toBeNull();
    const d = railStep(g, { type: 'rebate', railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.2 });
    expect(d.rebates!.deals).toHaveLength(1);
    expect(rebateProblem(d, { railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.1 })).toMatch(/already/);
  });

  it('wins the shipper\'s freight from the rival road, and pays him for it', () => {
    const base = running('harlem');
    const g = railStep(base, { type: 'rebate', railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.2 });
    // The month runs the same either way up to the traffic; compare what each road carried.
    const plain = railStep(base, { type: 'endTurn' });
    const rebated = railStep(g, { type: 'endTurn' });
    const last = (s: RailGameState, id: string) => s.companies[id]!.results.at(-1)!;
    expect(last(rebated, 'harlem').tonMiles).toBeGreaterThan(last(plain, 'harlem').tonMiles * 1.05);
    expect(last(rebated, 'hudson-river').revenue.merchandise).toBeLessThan(last(plain, 'hudson-river').revenue.merchandise);
    const d = g.rebates!.deals[0]!;
    const after = rebated.rebates?.deals.find((x) => x.id === d.id) ?? null;
    // Found out in its first month is possible; the month's figures were booked before that.
    if (after) {
      expect(after.last!.paid).toBeGreaterThan(0);
      expect(after.last!.kept).toBeGreaterThan(after.last!.paid);
      expect(after.paid).toBe(after.last!.paid);
    }
  });

  it('pays you what the road rebates to your own works, drawback and all', () => {
    const g = running('harlem');
    g.rebates = { deals: [deal({ id: 1, works: 7, paid: 0 }), deal({ id: 2, paid: 0 })], next: 3 };
    const cash = g.cash;
    recordRebates(g, [{ paid: 1_200, kept: 5_000 }, { paid: 800, kept: 3_000 }]);
    expect(g.cash).toBe(cash + 1_200);
    expect(g.rebates.deals[0]!.paid).toBe(1_200);
    expect(g.rebates.deals[1]!.paid).toBe(800);
  });

  it('lets your works take a drawback on everyone else\'s freight', () => {
    const g = running('harlem');
    expect(foundWorks(g, worldOf(g).network, 'refinery', 'new-york')).toBe(true);
    const w = worksOf(g)[0]!;
    const on = worksFor(g, 'harlem').find((x) => x.id === w.id)!;
    expect(on).toBeDefined();
    const offer = { railroad: 'harlem', city: on.city, freight: on.freight, cut: 0.2, works: w.id, drawback: true };
    expect(rebateProblem(g, offer)).toBeNull();
    const d = railStep(g, { type: 'rebate', ...offer });
    expect(d.rebates!.deals[0]!.drawback).toBe(true);
    // Everyone else's freight from the town pays the drawback, so the road gives up money even before the works opens.
    const plain = railStep(g, { type: 'endTurn' });
    const next = railStep(d, { type: 'endTurn' });
    const m = (s: RailGameState) => s.companies['harlem']!.results.at(-1)!.revenue[on.freight]!;
    expect(m(next)).toBeLessThan(m(plain));
    expect(m(next)).toBeGreaterThan(m(plain) * (1 - DRAWBACK * 1.5));
  });

  it('is riskier the deeper the cut, with a drawback, and under the law', () => {
    const g = running('harlem');
    const small = exposureOdds(g, deal({ cut: 0.1 }));
    const big = exposureOdds(g, deal({ cut: 0.3 }));
    expect(big).toBeGreaterThan(small);
    expect(exposureOdds(g, deal({ cut: 0.3, works: 1, drawback: true }))).toBeGreaterThan(big);
    g.federal = { ...(g.federal ?? { passed: [] }), passed: ['interstate'] } as RailGameState['federal'];
    expect(exposureOdds(g, deal({ cut: 0.3 }))).toBeGreaterThan(big);
  });

  it('exposure costs you your name, and hands the Grange its bill', () => {
    const g = running('michigan-southern');
    g.year = 1872;
    const l = g.legislatures['Illinois']!;
    l.granger = false;
    l.stalled = 0;
    l.bought = 0;
    const mood = l.mood;
    const d = deal({ railroad: 'michigan-southern', city: 'chicago', freight: 'grain', cut: 0.3, paid: 5_000_000 });
    g.rebates = { deals: [d], next: 100 };
    const news: RailGameState['news'] = [];
    expose(g, d, new Rng(1), news);
    expect(g.rebates.deals).toHaveLength(0);
    expect(g.notoriety).toBeGreaterThan(10);
    expect(l.mood).toBeLessThan(mood);
    expect(l.granger).toBe(true);
    expect(news.some((n) => n.kind === 'scandal' && /secret contract/.test(n.text))).toBe(true);
    expect(news.some((n) => /Granger bill/.test(n.text))).toBe(true);
  });

  it('a buried bill stays buried, but your own works brings a shareholders\' suit', () => {
    const g = running('michigan-southern');
    g.year = 1872;
    const l = g.legislatures['Illinois']!;
    l.granger = false;
    l.stalled = 6;
    const d = deal({ railroad: 'michigan-southern', city: 'chicago', freight: 'grain', works: 3, drawback: true, paid: 40_000 });
    g.rebates = { deals: [d], next: 100 };
    const news: RailGameState['news'] = [];
    expose(g, d, new Rng(1), news);
    expect(l.granger).toBe(false);
    expect(g.legal?.suits.some((s) => s.cause === 'secret rebates' && s.damages === 60_000)).toBe(true);
  });

  it('a trifle makes a paragraph, not a hearing, a suit or a Granger law', () => {
    const g = running('michigan-southern');
    g.year = 1872;
    const l = g.legislatures['Illinois']!;
    l.granger = false;
    l.stalled = 0;
    l.bought = 0;
    const d = deal({ railroad: 'michigan-southern', city: 'chicago', freight: 'grain', works: 3, drawback: true, paid: 479 });
    g.rebates = { deals: [d], next: 100 };
    const news: RailGameState['news'] = [];
    expose(g, d, new Rng(1), news);
    expect(news.some((n) => n.pop === 'inquiry')).toBe(false);
    expect(g.legal?.suits ?? []).toHaveLength(0);
    expect(g.legal?.warrants ?? []).toHaveLength(0);
    expect(l.granger).toBe(false);
    expect(g.notoriety).toBeLessThan(10);
    expect(news.some((n) => /not worth a lawyer/.test(n.text))).toBe(true);
  });

  it('lapses when you lose the road', () => {
    const g = running('harlem');
    g.rebates = { deals: [deal({})], next: 100 };
    g.companies['harlem']!.controller = 'vanderbilt';
    const news: RailGameState['news'] = [];
    rebatesMonth(g, new Rng(1), news);
    expect(g.rebates.deals).toHaveLength(0);
    expect(news[0]!.text).toMatch(/lapses/);
  });
});
