import { describe, expect, it } from 'vitest';
import { newRailGame, RAIL_SCENARIOS, railNetWorth, railStep, type RailAction, type RailGameState } from './railGame';
import { endTurn } from './month';
import { buyOutProblem, rivalWorksOf } from './capitalists';
import { blockPrice, firmMeeting, firmMeetings, firmMoveProblem, firmVotes, siegeOdds, siegesMonth } from './firmControl';
import {
  coverFirm, fairShare, firmBidAsk, firmCost, firmEntries, firmFloat, firmHoldings, firmShortEquity, firmShortsMonth, firmsClose, firmTradeProblem, firmWorth, listedFirms, LISTING_SIZE, listingProblem, listingsMonth,
  otherFirmsWorth, payDividend, type FirmEntry,
} from './firmMarket';
import { addedPart, saleProceeds, worksOf } from './industry';
import { localWorksAt } from './localWorks';
import { marginMonth, pledged } from './margin';
import { withOtherFirms } from './otherFirms';
import { parseSave, stringifySave, validateGame } from './saveGame';
import { anyAssets, checkRuin, coverShortfall } from './shortfall';
import { companiesOf, otherCosOf, worksIn } from './worksCompany';
import { marketMapOf } from './scenarios/marketRegions';

const TRUNK = 'trunk-lines-1865';
const OPENING = newRailGame(TRUNK, 31);
const start = (cash = 5_000_000): RailGameState => ({ ...structuredClone(OPENING), cash });
const go = (s: RailGameState, ...acts: RailAction[]) => acts.reduce((g, a) => railStep(g, a), s);
const named = (s: RailGameState, name: string): FirmEntry => firmEntries(s).find((e) => e.f.name.startsWith(name))!;
const buy = (e: FirmEntry, shares: number, margin = false): RailAction => ({ type: 'firmShares', firm: e.kind, id: e.f.id, deal: 'buy', shares, margin });
const sell = (e: FirmEntry, shares: number): RailAction => ({ type: 'firmShares', firm: e.kind, id: e.f.id, deal: 'sell', shares });
const move = (e: FirmEntry, m: 'stand' | 'withdraw' | 'canvass' | 'take' | 'block'): RailAction => ({ type: 'firmMove', firm: e.kind, id: e.f.id, move: m });
/** Hold this part of a company, off the market. */
const hold = (s: RailGameState, name: string, part: number) => {
  const { f } = named(s, name);
  f.mine = Math.round(f.shares! * part);
  f.block = Math.min(f.block ?? 0, f.shares! - f.mine);
};

describe('companies other men run', () => {
  it('are there from the opening of the Trunk Line Wars, with their real names where the map has such works', () => {
    const cos = otherCosOf(OPENING);
    expect(cos).toHaveLength(6);
    for (const name of ['Cambria Iron Company', 'Pittsburgh Furnace Company', 'Baltimore Wharf Company', 'Atlantic Dock Company', 'Boston Wharf Company']) expect(cos.map((c) => c.name)).toContain(name);
    for (const c of cos) {
      expect(firmWorth(OPENING, c)).toBeGreaterThanOrEqual(500_000);
      expect(c.mine).toBe(0);
      expect(c.block! / c.shares).toBeGreaterThan(0.27);
      expect(c.block! / c.shares).toBeLessThan(0.43);
      expect(c.quote!.price).toBeGreaterThan(20);
      expect(c.books).toHaveLength(12);
      expect(worksIn(OPENING, c.id)).toHaveLength(c.name.startsWith('Cambria') ? 2 : 1);
    }
    expect(otherFirmsWorth(OPENING)).toBe(0);
    validateGame(OPENING);
  });

  it('are nowhere without regional markets', () => {
    for (const { id } of RAIL_SCENARIOS) if (!marketMapOf(id)) expect(newRailGame(id, 5).otherCos).toBeUndefined();
  });

  it('count a town\'s own works once, whoever owns it', () => {
    const s = start();
    const e = named(s, 'Baltimore Wharf');
    const before = worksIn(s, e.f.id)[0]!;
    expect(rivalWorksOf(s).find((r) => r.co === e.f.id)!.local).toBe(true);
    // Its hands and its tons were in the town already, so taking it over adds nothing to them.
    const g = go(s, move(e, 'block'));
    const mine = worksOf(g)[0]!;
    expect(mine).toMatchObject({ kind: before.kind, city: before.city, size: before.size, co: e.f.id });
    expect(addedPart(mine, TRUNK)).toBe(0);
    expect(addedPart({ ...mine, size: mine.size + 1 }, TRUNK)).toBeGreaterThan(0);
  });

  it('have Cambria Iron as the largest, with a furnace and a rail mill that go together to whoever takes the chair', () => {
    const s = start();
    const e = named(s, 'Cambria');
    const worth = otherCosOf(s).map((c) => firmWorth(s, c));
    expect(firmWorth(s, e.f)).toBe(Math.max(...worth));
    const works = worksIn(s, e.f.id);
    expect(works.map((w) => [w.kind, w.size])).toEqual([['furnace', 2], ['rollingmill', 2]]);
    // Its books are those of both.
    const last = e.f.books.at(-1)!;
    expect(last.net).toBe(works.reduce((t, w) => t + w.books.at(-1)!.net, 0));
    const g = go(s, move(e, 'block'));
    expect(worksOf(g).map((w) => w.co)).toEqual([e.f.id, e.f.id]);
    expect(rivalWorksOf(g).some((x) => x.co === e.f.id)).toBe(false);
    validateGame(g);
  });

  it('do not have Tredegar, which is small and run down until northern money comes in 1867', () => {
    const at = (year: number, month: number) => localWorksAt({ ...start(), year, month }, 'richmond-va').find((w) => w.kind === 'furnace')!;
    expect(otherCosOf(OPENING).some((c) => c.name.startsWith('Tredegar'))).toBe(false);
    expect(at(1867, 1).size).toBe(0);
    expect(at(1867, 1).value).toBeLessThan(LISTING_SIZE / 2);
    expect(at(1867, 2).size).toBeGreaterThan(0);
    expect(at(1867, 2).value).toBeGreaterThan(at(1867, 1).value * 1.5);
  });

  it('come into a save from before there were any, and through a save as they are', () => {
    const old = structuredClone(OPENING);
    delete old.otherCos;
    old.rivalWorks = [];
    expect(otherCosOf(withOtherFirms(old))).toHaveLength(6);
    const s = go(start(), buy(named(OPENING, 'Baltimore Wharf'), 100));
    const back = parseSave(stringifySave(s));
    expect(named(back, 'Baltimore Wharf').f).toEqual(named(s, 'Baltimore Wharf').f);
  });

  it('are bought through their shares, not their works', () => {
    const r = rivalWorksOf(OPENING).find((x) => x.co !== undefined)!;
    expect(buyOutProblem(start(), r.id)).toBeTruthy();
  });
});

describe('industrial shares', () => {
  it('are worth the treasury, the plant and some years of earnings, less the bonds', () => {
    const s = start();
    const e = named(s, 'Baltimore Wharf');
    const fair = fairShare(s, e);
    e.f.treasury += 100_000;
    expect(fairShare(s, e)).toBeCloseTo(fair + 100_000 / e.f.shares!, 1);
    // A share the company has paid out of is worth so much less.
    const { price } = e.f.quote!;
    const cash = s.cash;
    e.f.mine = 1_000;
    const paid = payDividend(s, e.kind, e.f, 50_000);
    expect(paid.mine + paid.others).toBe(50_000);
    expect(s.cash - cash).toBe(paid.mine);
    expect(price - e.f.quote!.price).toBeCloseTo(paid.each, 0);
  });

  it('follow what the company makes', () => {
    const s = start();
    const e = named(s, 'Pittsburgh Furnace');
    const g = structuredClone(s);
    const good = named(g, 'Pittsburgh Furnace');
    for (const w of rivalWorksOf(g)) if (w.co === good.f.id) for (const b of w.books!) b.net *= 2;
    for (const x of [s, g]) for (let k = 0; k < 6; k++) firmsClose(x);
    expect(good.f.quote!.price).toBeGreaterThan(e.f.quote!.price * 1.2);
  });

  it('are bought and sold for cash, and move with your dealing', () => {
    const s = start();
    const e = named(s, 'Baltimore Wharf');
    const cost = firmCost(s, e.f, 500);
    const g = go(s, buy(e, 500));
    const after = named(g, 'Baltimore Wharf');
    expect(s.cash - g.cash).toBeCloseTo(cost, 0);
    expect(after.f.mine).toBe(500);
    expect(after.f.cost).toBeCloseTo(cost, 0);
    expect(after.f.quote!.price).toBeGreaterThan(e.f.quote!.price);
    expect(firmFloat(after.f)).toBe(firmFloat(e.f) - 500);
    // Selling them straight back loses the dealers' margin and gains nothing.
    const back = go(g, sell(after, 500));
    expect(back.cash).toBeLessThan(s.cash);
    expect(back.cash).toBeGreaterThan(s.cash - cost * 0.05);
    expect(named(back, 'Baltimore Wharf').f.quote!.price).toBeCloseTo(e.f.quote!.price, 0);
    const { bid, ask } = firmBidAsk(e.f);
    expect(bid).toBeLessThan(ask);
    // No more than the public has, and no more than you can pay for.
    expect(firmTradeProblem(s, e.key, 'buy', firmFloat(e.f) + 1)).toBeTruthy();
    expect(firmTradeProblem(start(1_000), e.key, 'buy', 500)).toBeTruthy();
    expect(go(s, sell(e, 10))).toBe(s);
  });

  it('are bought on margin, and sold when the broker calls', () => {
    const s = start(60_000);
    const e = named(s, 'Baltimore Wharf');
    const g = go(s, buy(e, 1_000, true));
    const { f } = named(g, 'Baltimore Wharf');
    expect(g.marginLoan).toBeGreaterThan(0);
    expect(s.cash - g.cash + g.marginLoan!).toBeCloseTo(f.cost!, 0);
    expect(pledged(g)).toBeCloseTo(firmHoldings(g), 0);
    f.quote!.price *= 0.7;
    delete f.quote!.tape;
    const loan = g.marginLoan!;
    g.cash = 0;
    marginMonth(g, g.news);
    expect(f.mine).toBeLessThan(1_000);
    expect(g.marginLoan ?? 0).toBeLessThan(loan);
  });

  it('are sold short, and owe the dividend to the lender', () => {
    const s = start();
    const e = named(s, 'Atlantic Dock');
    const g = go(s, { type: 'firmShort', firm: 'company', id: e.f.id, shares: 200 });
    const short = g.firmShorts![e.key]!;
    expect(s.cash - g.cash).toBeCloseTo(short.deposit, 0);
    expect(railNetWorth(g)).toBeGreaterThan(railNetWorth(s) - 2_000);
    const f = named(g, 'Atlantic Dock').f;
    const cash = g.cash;
    const { each } = payDividend(g, 'company', f, 40_000);
    expect(cash - g.cash).toBeCloseTo(200 * each, 0);
    f.quote!.price *= 0.8;
    delete f.quote!.tape;
    expect(firmShortEquity(g, e.key)).toBeGreaterThan(short.deposit);
    coverFirm(g, e.key, 200, g.news);
    expect(g.firmShorts![e.key]).toBeUndefined();
    expect(g.cash).toBeGreaterThan(cash);
    // Run against you far enough, the broker buys you in.
    const bad = go(s, { type: 'firmShort', firm: 'company', id: e.f.id, shares: 200 });
    const up = named(bad, 'Atlantic Dock').f;
    up.quote!.price *= 2;
    delete up.quote!.tape;
    firmShortsMonth(bad, bad.news);
    expect(bad.firmShorts![e.key]).toBeUndefined();
  });

  it('wait on orders like any other', () => {
    const s = start();
    const e = named(s, 'Baltimore Wharf');
    const order = { market: 'firm' as const, asset: e.key, side: 'buy' as const, qty: 100, type: 'limit' as const, good: 'gtc' as const };
    const near = go(s, { type: 'placeOrder', order: { ...order, limit: e.f.quote!.price - 1 } });
    expect(near.orders).toHaveLength(1);
    // The price comes down to it, and the broker buys.
    const f = named(near, 'Baltimore Wharf').f;
    f.quote!.price *= 0.8;
    f.quote!.fair *= 0.8;
    expect(named(endTurn(near), 'Baltimore Wharf').f.mine).toBe(100);
    const far = go(s, { type: 'placeOrder', order: { ...order, limit: 5 } });
    expect(named(endTurn(far), 'Baltimore Wharf').f.mine).toBe(0);
  });

  it('come onto the Exchange with size, accounts and holders', () => {
    const s = structuredClone(go(start(), { type: 'foundWorks', kind: 'furnace', city: 'harrisburg' }));
    const co = companiesOf(s)[0]!;
    const e = named(s, co.name);
    expect(listingProblem(s, co)).toBeTruthy();
    for (let k = 0; k < 6; k++) co.books.push({ year: 1865, month: k + 1, revenue: 20_000, net: 6_000, treasury: 0 });
    co.treasury = LISTING_SIZE * 2;
    expect(listingProblem(s, co)).toMatch(/other hands/);
    listingsMonth(s, s.news);
    expect(co.quote).toBeUndefined();
    co.mine = Math.floor(co.shares * 0.85);
    listingsMonth(s, s.news);
    expect(co.quote!.price).toBeGreaterThan(0);
    expect(listedFirms(s).some((x) => x.f === co)).toBe(true);
    // Listed, you may sell below half.
    const g = go(s, sell(e, Math.round(co.shares * 0.5)));
    expect(named(g, co.name).f.mine! / co.shares).toBeCloseTo(0.35, 1);
    // When every share is yours, it goes private again.
    co.mine = co.shares;
    listingsMonth(s, s.news);
    expect(co.quote).toBeUndefined();
  });
});

describe('who runs a company', () => {
  it('sells you the chair with the block, over the market', () => {
    const s = start();
    const e = named(s, 'Boston Wharf');
    const { shares, price, total } = blockPrice(s, e);
    expect(price).toBeGreaterThanOrEqual(e.f.quote!.price * 1.29);
    const g = go(s, move(e, 'block'));
    expect(s.cash - g.cash).toBe(total);
    const mine = named(g, 'Boston Wharf');
    expect(mine.f.mine).toBe(shares);
    expect(mine.f.block).toBeUndefined();
    expect(mine.yours).toBe(true);
    expect(worksOf(g).filter((w) => w.co === mine.f.id)).toHaveLength(1);
    expect(rivalWorksOf(g).some((r) => r.co === mine.f.id)).toBe(false);
    expect(g.news.some((n) => n.pop === 'won')).toBe(true);
    validateGame(g);
    // With more than half bought on the Exchange, you can take the chair without them.
    const own = go(s, buy(e, Math.floor(e.f.shares! / 2) + 1), move(e, 'take'));
    expect(named(own, 'Boston Wharf').yours).toBe(true);
    expect(named(own, 'Boston Wharf').f.block).toBe(e.f.block);
    expect(firmMoveProblem(own, e.key, 'take')).toBeTruthy();
  });

  it('goes to whoever carries the votes at the yearly meeting', () => {
    const s = start();
    hold(s, 'Baltimore Wharf', 0.4);
    named(s, 'Baltimore Wharf').f.block = Math.round(named(s, 'Baltimore Wharf').f.shares! * 0.3);
    const e = named(s, 'Baltimore Wharf');
    // Nobody of yours stands, so there is nobody to vote for.
    const idle = structuredClone(s);
    idle.month = firmMeeting(e.f);
    firmMeetings(idle, idle.news);
    expect(named(idle, 'Baltimore Wharf').yours).toBe(false);
    const g = go(s, move(e, 'stand'), move(e, 'canvass'));
    expect(firmVotes(g, named(g, 'Baltimore Wharf')).chair).toBe(true);
    g.month = firmMeeting(e.f);
    firmMeetings(g, g.news);
    expect(named(g, 'Baltimore Wharf').yours).toBe(true);
    // Too few shares, and the men in charge keep it.
    const few = start();
    hold(few, 'Baltimore Wharf', 0.06);
    const lost = go(few, move(named(few, 'Baltimore Wharf'), 'stand'));
    lost.month = firmMeeting(e.f);
    firmMeetings(lost, lost.news);
    expect(named(lost, 'Baltimore Wharf').yours).toBe(false);
    expect(named(lost, 'Baltimore Wharf').f.stand).toBeUndefined();
  });

  it('can be lost by a man who holds less than half, and never by one who holds more', () => {
    const s = start();
    const e = named(s, 'Boston Wharf');
    const own = go(s, move(e, 'block'), buy(e, Math.floor(e.f.shares! / 2) + 1 - e.f.block!));
    const mine = named(own, 'Boston Wharf');
    expect(siegeOdds(own, mine.f)).toBe(0);
    const thin = go(own, sell(mine, Math.round(mine.f.shares! * 0.3)));
    const f = named(thin, 'Boston Wharf').f;
    expect(siegeOdds(thin, f)).toBeGreaterThan(0);
    // A syndicate buys in month by month, and stands at the meeting.
    f.siege = 1;
    f.block = 20;
    f.owner = 'Boston capitalists';
    const float = firmFloat(f);
    for (let k = 0; k < 12; k++) siegesMonth(thin, thin.news);
    expect(f.block).toBeGreaterThan(0);
    expect(f.mine! + f.block! + firmFloat(f)).toBe(f.shares);
    expect(firmFloat(f)).toBeLessThan(float);
    thin.month = firmMeeting(f);
    firmMeetings(thin, thin.news);
    const gone = named(thin, 'Boston Wharf');
    expect(gone.yours).toBe(false);
    expect(gone.f.mine).toBe(f.mine);
    expect(worksOf(thin).some((w) => w.co === f.id)).toBe(false);
    expect(rivalWorksOf(thin).filter((r) => r.co === f.id)).toHaveLength(1);
    expect(thin.news.some((n) => n.pop === 'lost')).toBe(true);
    // Your shares still count for you, and the company goes on.
    expect(otherFirmsWorth(thin)).toBeGreaterThan(0);
    validateGame(thin);
    const later = endTurn(endTurn(thin));
    expect(named(later, 'Boston Wharf').f.books.at(-1)!.net).not.toBe(0);
  });
});

describe('money', () => {
  it('is not called short while there are shares or works to sell', () => {
    const s = start(0);
    hold(s, 'Baltimore Wharf', 0.1);
    s.cash = -5_000;
    expect(anyAssets(s)).toBe(true);
    checkRuin(s, s.news);
    expect(s.finished).toBe(false);
    s.shortfall = { due: 1_000, year: 12_000 };
    coverShortfall(s, { shares: { [named(s, 'Baltimore Wharf').key]: 100 } }, s.news);
    expect(s.cash).toBeGreaterThan(0);
    // All that is left is a private company: its works can be sold with it.
    const g = structuredClone(go(start(), { type: 'foundWorks', kind: 'furnace', city: 'harrisburg' }));
    g.cash = -5_000;
    expect(saleProceeds(g, worksOf(g)[0]!)).toBeGreaterThan(0);
    expect(anyAssets(g)).toBe(true);
  });

  it('runs five years with every share, every dollar of the books and the save in order', () => {
    let s = start();
    for (const name of ['Baltimore Wharf', 'Boston']) s = go(s, buy(named(s, name), 400));
    for (let k = 0; k < 60; k++) s = endTurn(s);
    for (const { f } of firmEntries(s)) {
      expect(f.shares! - (f.mine ?? 0) - (f.block ?? 0)).toBeGreaterThanOrEqual(0);
      if (f.quote) expect(f.quote.price).toBeLessThan(1_500);
    }
    expect(otherCosOf(s).length).toBeLessThan(25);
    parseSave(stringifySave(s));
  });
});
