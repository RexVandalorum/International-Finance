import { beforeAll, describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { stakedPart } from './federal';
import { germanyMonth, germanyOf } from './germany';
import { newRailGame, parOf, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { readSave, stringifySave } from './saveGame';
import { billBefore, stateBillsMonth, STATE_BILLS, billApplies, introducible } from './stateBills';
import { Rng } from '../rng';
import {
  blocks, germanGoals, offerFor, prussianMiles, purchaseLean, REFUSED_CUT, rhineToRussia, saleProblem, saleRoad, saleService, saleVerdict, WAVES,
} from './theSale';

const month = (g: RailGameState, year: number, m: number): RailNews[] => { Object.assign(g, { year, month: m }); const news: RailNews[] = []; germanyMonth(g, news); return news; };
/** The chamber votes on what is before it. */
const vote = (g: RailGameState, support: number): RailNews[] => {
  const b = billBefore(g, 'Prussia')!;
  Object.assign(b, { support, monthsLeft: 1 });
  const news: RailNews[] = [];
  stateBillsMonth(g, new Rng(1), news);
  return news;
};

// History has laid its track by 1879, whoever is watching.
let laid: RailGameState;
beforeAll(() => {
  laid = newRailGame('germany-1844', 5, { name: 'Karl Weber' });
  for (const y of [1868, 1874, 1879]) month(laid, y, 1);
  laid.cash = 50_000_000;
  for (const c of Object.values(laid.companies)) if (!c.crown) c.accounts = Array.from({ length: 10 }, (_, i) => ({ year: 1874 + (i >> 1), half: ((i % 2) + 1) as 1 | 2, gross: 0, expenses: 0, interest: 0, net: 0, earningsPerShare: 3, dividend: 3 }));
}, 60_000);
const start = (): RailGameState => structuredClone(laid);
/** Your shares, from the public's. */
const hold = (g: RailGameState, id: string, part: number) => { g.holdings[id] = Math.round(g.companies[id]!.shares * part); };
const STETTIN = 'berlin-stettin';

describe('The state buys the railroads', () => {
  it('writes to the first roads in June 1879 and pays by the dividend', () => {
    const g = start();
    expect(month(g, 1879, 5).some((n) => /Maybach/.test(n.text))).toBe(false);
    const news = month(g, 1879, 6);
    const s = g.germany!.sale!;
    expect(news.some((n) => /minister of public works, writes/.test(n.text))).toBe(true);
    expect(Object.keys(s.offers).length).toBeGreaterThan(0);
    for (const id of Object.keys(s.offers)) expect(WAVES[0]!.roads).toContain(id);
    expect(s.miles).toBe(prussianMiles(g).priv);
    // Six per cent a year is worth more to him than two.
    const rich = offerFor(g, STETTIN);
    for (const a of g.companies[STETTIN]!.accounts) a.dividend = 1;
    expect(offerFor(g, STETTIN)).toBeLessThan(rich);
    g.companies[STETTIN]!.condition = 0.3;
    const worn = offerFor(g, STETTIN);
    g.companies[STETTIN]!.condition = 0.9;
    expect(worn).toBeLessThan(offerFor(g, STETTIN));
  });

  it('sells for you only when you hold a third and say so', () => {
    const g = start();
    hold(g, STETTIN, 0.2);
    month(g, 1879, 6);
    expect(saleProblem(g, STETTIN, 'refuse')).toMatch(/more than a third/);
    hold(g, STETTIN, 0.4);
    expect(blocks(g, STETTIN)).toBe(true);
    expect(saleProblem(g, STETTIN, 'refuse')).toBeNull();
    const taken = railStep(g, { type: 'answerSale', railroad: STETTIN, answer: 'take' });
    expect(taken.germany!.sale!.offers[STETTIN]!.answer).toBe('take');
    month(taken, 1879, 10);
    const pct = taken.germany!.sale!.offers[STETTIN]!.pct;
    const cash = taken.cash;
    const shares = taken.holdings[STETTIN]!;
    const news = vote(taken, 0.6);
    expect(taken.companies[STETTIN]!.crown).toBe('Prussia');
    expect(taken.holdings[STETTIN]).toBeUndefined();
    expect(taken.cash - cash).toBe(Math.round(shares * pct * parOf(g.companies[STETTIN]!)));
    expect(news.some((n) => n.pop === 'crownBuy')).toBe(true);
    expect(taken.germany!.sale!.sold.find((x) => x.id === STETTIN)).toMatchObject({ mine: true });
  });

  it('asks for more once, and may get less', () => {
    const g = start();
    hold(g, STETTIN, 0.5);
    month(g, 1879, 6);
    const before = g.germany!.sale!.offers[STETTIN]!.pct;
    const next = railStep(g, { type: 'answerSale', railroad: STETTIN, answer: 'more' });
    const o = next.germany!.sale!.offers[STETTIN]!;
    expect(o.pct > before).toBe(o.asked === 'won');
    expect(o.pct).not.toBe(before);
    expect(saleProblem(next, STETTIN, 'more')).toMatch(/already/);
  });

  it('takes no answer for a refusal, works against the road, and offers less next time', () => {
    const g = start();
    hold(g, STETTIN, 0.5);
    month(g, 1879, 6);
    const first = g.germany!.sale!.offers[STETTIN]!.pct;
    month(g, 1879, 10);
    vote(g, 0.6);
    expect(g.companies[STETTIN]!.crown).toBeUndefined();
    expect(saleService(g, STETTIN)).toBeLessThan(1);
    expect(saleService(g, STETTIN)).toBeGreaterThan(0.9);
    expect(saleService(g, 'rhenish')).toBe(1);
    month(g, 1880, 1);
    expect(g.germany!.sale!.offers[STETTIN]).toBeUndefined();
    month(g, 1880, 2);
    vote(g, 0.6);
    month(g, 1881, 10);
    expect(g.germany!.sale!.offers[STETTIN]!.pct).toBeLessThanOrEqual(first * (1 - REFUSED_CUT) + 0.005);
  });

  it('is stopped by a beaten bill until after the next election, and comes back with every road that is due', () => {
    const g = start();
    month(g, 1879, 6);
    month(g, 1879, 10);
    expect(billBefore(g, 'Prussia')).toMatchObject({ id: 'purchase', staked: 0.5 });
    const news = vote(g, -0.6);
    expect(news.some((n) => n.pop === 'billBeaten' && /1882/.test(n.text))).toBe(true);
    const s = g.germany!.sale!;
    expect([s.beaten, Object.keys(s.offers).length, s.sold.length]).toEqual([1, 0, 0]);
    month(g, 1880, 1);
    month(g, 1882, 10);
    expect(Object.keys(s.offers)).toHaveLength(0);
    month(g, 1882, 11);
    expect(Object.keys(s.offers)).toEqual(expect.arrayContaining(['rhenish', STETTIN]));
    expect(s.offers['upper-silesian']).toBeUndefined();
    expect(s.until).toBeUndefined();
  });

  it('starts in the chamber where the parties stand, and wears out your moves', () => {
    const g = start();
    expect(purchaseLean(g)).toBeGreaterThan(-1);
    month(g, 1879, 6);
    month(g, 1879, 10);
    const b = billBefore(g, 'Prussia')!;
    expect(b.support).toBeGreaterThan(0);
    const next = railStep(g, { type: 'stateBill', body: 'Prussia', move: 'press', side: -1 });
    const c = billBefore(next, 'Prussia')!;
    expect(b.support - c.support).toBeCloseTo(0.03);
    expect(stakedPart(c, 'press')).toBe(0.25);
    expect(stakedPart(c, 'dinners')).toBe(0.5);
    expect(stakedPart({ support: 0, monthsLeft: 1 }, 'press')).toBe(1);
  });

  it('is never brought in by chance or by you', () => {
    const g = start();
    expect(billApplies(g, 'Prussia', 'purchase')).toBe(false);
    expect(introducible(g, 'Prussia').some((x) => x.id === 'purchase')).toBe(false);
    expect(STATE_BILLS.purchase.good).toBe(false);
  });

  it('takes an old road by the law of 1838 from 1887, and leaves a young one', () => {
    const g = start();
    hold(g, STETTIN, 0.6);
    hold(g, 'right-oder', 0.6);
    germanyOf(g).sale = { miles: prussianMiles(g).priv, wave: 4, beaten: 0, offers: {}, refused: { [STETTIN]: { pct: 1, at: 1884 * 12 }, 'right-oder': { pct: 1, at: 1884 * 12 } }, sold: [] };
    month(g, 1886, 10);
    const s = g.germany!.sale!;
    expect(Object.keys(s.offers)).toEqual(expect.arrayContaining([STETTIN, 'right-oder']));
    month(g, 1887, 1);
    vote(g, 0.6);
    expect(g.companies[STETTIN]!.crown).toBe('Prussia');
    expect(g.companies['right-oder']!.crown).toBeUndefined();
  });

  it('sums up at the end of 1889, and the save keeps it all', () => {
    const g = start();
    month(g, 1879, 6);
    g.companies[STETTIN]!.controller = PLAYER;
    hold(g, STETTIN, 0.5);
    const kept = readSave(JSON.parse(stringifySave(g))) as RailGameState;
    expect(kept.germany!.sale).toEqual(g.germany!.sale);
    expect(saleVerdict(g)!.lasts).toBe(true);
    expect(germanGoals(g).map((x) => x.value)[2]).toMatch(/^So far/);
    g.germany!.sale!.miles *= 4;
    expect(saleVerdict(g)!.lasts).toBe(false);
    const news = month(g, 1889, 12);
    expect(news.some((n) => /age of the railroad kings is over/.test(n.text))).toBe(true);
    expect(rhineToRussia(g)).toBeNull();
    for (const c of Object.values(g.companies)) c.controller = PLAYER;
    expect(rhineToRussia(g)).not.toBeNull();
  });

  it('wants the Thuringian, though most of it lies in the duchies', () => {
    const g = start();
    month(g, 1881, 10);
    expect(saleRoad(g, 'thuringian')).toBe(true);
    expect(g.germany!.sale!.offers.thuringian).toBeDefined();
  });

  it('leaves the roads outside Prussia and the other countries alone', () => {
    const g = start();
    month(g, 1886, 10);
    for (const id of Object.keys(g.germany!.sale!.offers)) expect(worldOf(g).network.railroads.get(id)!.foreign).toBeFalsy();
    expect(g.germany!.sale!.offers['hessian-ludwig']).toBeUndefined();
    const other = newRailGame('ny-central-1853', 5, { name: 'A' });
    const news: RailNews[] = [];
    germanyMonth(other, news);
    expect([other.germany, germanGoals(other), news.length]).toEqual([undefined, [], 0]);
  });
});
