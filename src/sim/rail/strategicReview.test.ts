import { describe, expect, it } from 'vitest';
import { publicShares, PLAYER } from './control';
import { daysIn } from './calendar';
import { MONTH_STAGES, type MonthWork } from './month';
import { Rng } from '../rng';
import { buyCost, markPrice, printTrade, newRailGame, railStep, type RailGameState } from './railGame';
import { command, nextDay } from './scheduler';
import { makeSave, parseSave, readSave, SAVE_FORMAT, stringifySave } from './saveGame';
import { newStrategicLedger, reviewChance, strategicBuy, strategicCount, STRATEGIC_DAYS, type StrategicReview } from './strategicTrades';

const fresh = (seed = 271) => newRailGame('trunk-lines-1865', seed);
const clean = (g: unknown) => JSON.parse(JSON.stringify(g));
const until = (g: RailGameState, day: number) => { while (g.clock.day < day && !g.finished) g = nextDay(g); return g; };
const actor = 'vanderbilt', target = 'ny-central', defense = 'erie', defender = 'drew';
function fixture() {
  const g = fresh();
  g.raids[actor] = { target, months: 2, reported: 0 };
  g.holdings[defense] = Math.ceil(g.companies[defense]!.shares * 0.3);
  return g;
}
const stake = (g: RailGameState, rail: string, b: string) => g.companies[rail]!.stakes[b] ?? 0;

describe('Step 3G paced strategic stock reviews', () => {
  it('trades only on four dated reviews, respects monthly share ceilings, and ages a raid once', () => {
    const g = fixture(), original = clean(g);
    const initial = stake(g, target, actor), initialDefense = stake(g, defense, defender);
    let live = until(g, 7);
    expect(stake(live, target, actor)).toBe(initial);
    expect(stake(live, defense, defender)).toBe(initialDefense);
    expect(live.strategicLedger).toBeUndefined();
    const cashBefore = live.baronCash[actor]!, floatBefore = publicShares(live, target);
    live = nextDay(live);
    const bought = stake(live, target, actor) - initial;
    expect(bought).toBeGreaterThan(0);
    expect(bought).toBeLessThanOrEqual(Math.floor(g.companies[target]!.shares * 0.005));
    expect(publicShares(live, target)).toBe(floatBefore - bought);
    expect(live.baronCash[actor]!).toBeLessThan(cashBefore);
    expect(live.strategicLedger!.accounts[actor]!.spent).toBeCloseTo(cashBefore - live.baronCash[actor]!, 6);
    expect(stake(live, defense, defender)).toBeGreaterThan(initialDefense);
    expect(live.raids[actor]!.months).toBe(3);
    expect(live.strategicLedger!.reviews).toBe(1);
    const notices = live.news.filter(n => n.text.includes('is buying') && n.text.includes('to hold off your raid'));
    expect(notices).toHaveLength(1);
    expect(notices[0]!.occurred?.day).toBe(8);
    expect(notices[0]!.arrival?.day).toBe(8);
    expect(command(live, { type: 'strategicReview' })).toBe(live);
    expect(railStep(live, { type: 'strategicReview' })).toBe(live);
    for (let day = 9; day <= 31; day++) {
      const before = live;
      live = nextDay(live);
      expect(live.strategicLedger!.reviews).toBe(strategicCount(day));
      if (!(STRATEGIC_DAYS as readonly number[]).includes(day)) {
        expect(stake(live, target, actor)).toBe(stake(before, target, actor));
        expect(stake(live, defense, defender)).toBe(stake(before, defense, defender));
      }
    }
    expect(live.strategicLedger!.reviews).toBe(4);
    expect(stake(live, target, actor) - initial).toBeLessThanOrEqual(g.companies[target]!.shares * 0.02);
    expect(stake(live, defense, defender) - initialDefense).toBeLessThanOrEqual(g.companies[defense]!.shares * 0.02);
    expect(live.raids[actor]!.months).toBe(3);
    expect(live.news.filter(n => n.text.includes('to hold off your raid'))).toHaveLength(1);
    expect(clean(g)).toEqual(original);
    // Verify the actual monthly registry cannot charge a fifth strategic purchase.
    const monthState = structuredClone(live);
    const beforeRaid = stake(monthState, target, actor), beforeDefense = stake(monthState, defense, defender);
    const work: MonthWork = { next: monthState, state: live, rng: new Rng(live.rngState), news: [] };
    for (const name of ['rivals', 'defendLines']) MONTH_STAGES.find(s => s.name === name)!.run(work);
    expect(stake(monthState, target, actor)).toBe(beforeRaid);
    expect(stake(monthState, defense, defender)).toBe(beforeDefense);
    expect(monthState.raids[actor]!.months).toBe(3);
    const next = nextDay(live);
    expect(next.clock.day).toBe(1);
    expect(next.strategicLedger).toBeUndefined();
    expect(next.clock.strategy).toBeUndefined();
  });

  it('responds to a player purchase at the next review rather than waiting for month-end', () => {
    let g = until(fresh(), 8);
    const before = stake(g, defense, defender);
    expect(g.companies[defense]!.defending).not.toBe(true);
    g = nextDay(g);
    g = command(g, { type: 'buy', railroad: defense, shares: 30000 });
    expect(g.holdings[defense]).toBe(30000);
    g = until(g, 14);
    expect(stake(g, defense, defender)).toBe(before);
    const next = nextDay(g);
    expect(stake(next, defense, defender)).toBeGreaterThan(before);
    expect(next.news.find(n => n.text.includes('to hold off your raid'))?.day).toBe(15);
    expect(next.strategicLedger!.reviews).toBe(2);
  });

  it('pays the shared impacted quote including fees and cannot overspend cash or its opening budget', () => {
    const g = fixture(), c = g.companies[target]!;
    g.baronCash[actor] = 1_000;
    const active = new Set([actor]);
    const review: StrategicReview = { active, ledger: newStrategicLedger(g, active) };
    const before = structuredClone(c), cash = g.baronCash[actor]!;
    const n = strategicBuy(g, review, actor, target, 'raid', c.shares);
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(100);
    expect(g.baronCash[actor]!).toBeCloseTo(cash - buyCost(before, n), 7);
    expect(g.baronCash[actor]!).toBeGreaterThanOrEqual(0);
    expect(c.price).toBeGreaterThanOrEqual(before.price);
    expect(c.tape).toBeDefined();
    expect(review.ledger.accounts[actor]!.spent).toBeLessThanOrEqual(cash);
    const spent = review.ledger.accounts[actor]!.spent;
    g.baronCash[actor] = 1_000_000; // later money does not expand the monthly budget
    expect(strategicBuy(g, review, actor, target, 'raid', c.shares)).toBe(0);
    expect(review.ledger.accounts[actor]!.spent).toBe(spent);
  });

  it('recognizes actual external demand without turning the player’s own price impact into wealth', () => {
    const g = fixture(), c = g.companies[target]!;
    const start = structuredClone(c);
    printTrade(c, 3000, 'buy');
    expect(c.price).toBeGreaterThan(start.price);
    expect(markPrice(c)).toBe(start.price);
    const active = new Set([actor]);
    const review: StrategicReview = { active, ledger: newStrategicLedger(g, active) };
    const lot = strategicBuy(g, review, actor, target, 'raid', 1000);
    expect(lot).toBeGreaterThan(0);
    printTrade(start, lot, 'buy', true);
    expect(markPrice(c)).toBe(start.price);
    expect(markPrice(c)).toBeLessThan(c.price);
    expect(c.tape!.external).toBe(lot);
  });

  it('fills a standing order only after the new rival price and books the actual player cash', () => {
    let g = fixture();
    g.holdings[target] = 100;
    g = until(g, 7);
    const p = g.companies[target]!.price;
    g = command(g, { type: 'placeOrder', order: { market: 'rail', asset: target, side: 'sell', qty: 10,
      type: 'limit', limit: p + 0.125, good: 'gtc' } });
    expect(g.orders).toHaveLength(1);
    const before = g.cash;
    const live = nextDay(g);
    expect(live.holdings[target]).toBe(90);
    expect(live.orders).toHaveLength(0);
    expect(live.cash).toBeGreaterThan(before);
    expect(live.cashBook!.at(-1)!.lines['Orders filled by your broker']).toBeCloseTo(live.cash - before, 6);
    const notice = live.news.find(n => n.text.includes('broker fills your limit order to sell'));
    expect(notice?.day).toBe(8);
  });

  it('shares only actual public float and refuses inactive, enjoined, self or receiver purchases', () => {
    const g = fixture(), c = g.companies[target]!;
    const active = new Set([actor]);
    const review: StrategicReview = { active, ledger: newStrategicLedger(g, active) };
    c.injunction = { against: actor, months: 2 };
    expect(strategicBuy(g, review, actor, target, 'raid', 1000)).toBe(0);
    delete c.injunction;
    c.receivership = 2;
    expect(strategicBuy(g, review, actor, target, 'raid', 1000)).toBe(0);
    c.receivership = 0;
    expect(strategicBuy(g, review, 'gould', target, 'raid', 1000)).toBe(0);
    expect(strategicBuy(g, review, actor, 'harlem', 'raid', 1000)).toBe(0);
    g.holdings[target] = publicShares(g, target) - 100;
    const n = strategicBuy(g, review, actor, target, 'raid', 1000);
    expect(n).toBe(10);
    expect(publicShares(g, target)).toBe(90);
    expect(c.shares).toBe(fixture().companies[target]!.shares);
  });

  it('rechecks a changed legal restriction and does not catch up an enjoined interval', () => {
    const g = fixture();
    g.companies[target]!.injunction = { against: actor, months: 3 };
    const initial = stake(g, target, actor);
    let live = until(g, 8);
    expect(stake(live, target, actor)).toBe(initial);
    expect(live.raids[actor]!.months).toBe(3);
    live = structuredClone(live);
    delete live.companies[target]!.injunction;
    live = until(live, 15);
    expect(stake(live, target, actor) - initial).toBeGreaterThan(0);
    expect(stake(live, target, actor) - initial).toBeLessThanOrEqual(g.companies[target]!.shares * 0.005);
    expect(live.raids[actor]!.months).toBe(3);
  });

  it('changes ownership on an actual majority, stamps only one takeover, and does not restart that raid', () => {
    const g = fixture(), c = g.companies[target]!;
    c.controller = PLAYER;
    c.stakes = { [actor]: Math.floor(c.shares / 2) - 1 };
    c.directors = 9;
    g.holdings[target] = Math.floor(c.shares * 0.06);
    const live = until(g, 8);
    expect(stake(live, target, actor)).toBeGreaterThan(c.shares / 2);
    expect(live.companies[target]!.controller).toBe(actor);
    expect(live.raids[actor]).toBeUndefined();
    const notice = live.news.filter(n => n.pop === 'lost' && n.text.includes('majority'));
    expect(notice).toHaveLength(1);
    expect(notice[0]!.day).toBe(8);
    const late = until(parseSave(stringifySave(live)), 28);
    expect(late.raids[actor]).toBeUndefined();
    expect(late.news.filter(n => n.id === notice[0]!.id)).toHaveLength(1);
  });

  it('preserves the original monthly arrival and annual meeting stages; no pre-arrival trades', () => {
    const g = fixture(); g.year = 1867;
    g.raids.gould = { target: 'harlem', months: 0, reported: 0 };
    g.baronCash.gould = 3_000_000;
    const prior = stake(g, 'harlem', 'gould');
    const live = until(g, 28);
    expect(stake(live, 'harlem', 'gould')).toBe(prior);
    expect(live.raids.gould!.months).toBe(0);
    expect(live.strategicLedger!.accounts.gould).toBeUndefined();
    expect(MONTH_STAGES.some(s => s.name === 'rivalMeetings')).toBe(true);
    expect(MONTH_STAGES.some(s => s.name === 'elections')).toBe(true);
    expect(MONTH_STAGES.some(s => s.name === 'rivalTricks')).toBe(true);
  });

  it('retains monthly raid initiation odds mathematically and reviews all four times in February', () => {
    for (const p of [0, 0.008, 0.072, 0.08, 1]) expect(1 - Math.pow(1 - reviewChance(p), 4)).toBeCloseTo(p, 12);
    for (const year of [1865, 1868]) {
      let g = fixture(); g.year = year; g.month = 2;
      g = until(g, daysIn(year, 2));
      expect(g.strategicLedger!.reviews).toBe(4);
      expect(g.raids[actor]!.months).toBe(3);
    }
  });

  it('replays deterministically after a save and rejects duplicate, missing or over-budget ledgers', () => {
    const g = until(fixture(), 16);
    const restored = parseSave(stringifySave(g));
    expect(clean(restored)).toEqual(clean(g));
    expect(clean(until(restored, 28))).toEqual(clean(until(g, 28)));
    const broken = structuredClone(makeSave(g));
    broken.state.strategicLedger!.reviews--;
    expect(() => readSave(broken)).toThrow();
    delete broken.state.strategicLedger;
    expect(() => readSave(broken)).toThrow();
    delete broken.state.clock.strategy;
    expect(() => readSave(broken)).toThrow();
    const money = structuredClone(makeSave(g));
    money.state.strategicLedger!.accounts[actor]!.spent = money.state.strategicLedger!.accounts[actor]!.budget + 1;
    expect(() => readSave(money)).toThrow();
    const missingActor = structuredClone(makeSave(g));
    delete missingActor.state.strategicLedger!.accounts[actor];
    expect(() => readSave(missingActor)).toThrow();
    const size = structuredClone(makeSave(g));
    size.state.strategicLedger!.accounts[actor]!.raid = 0.03;
    expect(() => readSave(size)).toThrow();
  });

  it('imports v5 midmonth without replaying decisions or altering existing operating and construction ledgers', () => {
    const g = fixture(); g.clock.strategy = 'legacy';
    const old = until(g, 16);
    delete old.clock.strategy;
    const migrated = readSave({ format: SAVE_FORMAT, version: 5, state: clean(old) });
    expect(migrated.clock.strategy).toBe('legacy');
    expect(migrated.clock.day).toBe(16);
    expect(clean(migrated.operatingAccrual)).toEqual(clean(old.operatingAccrual));
    expect(clean(migrated.constructionAccrual)).toEqual(clean(old.constructionAccrual));
    expect(migrated.baronCash).toEqual(old.baronCash);
    const late = until(migrated, 31);
    expect(late.strategicLedger).toBeUndefined();
    expect(late.raids[actor]!.months).toBe(2);
    const open = nextDay(late);
    expect(open.clock.strategy).toBeUndefined();
    expect(until(open, 8).strategicLedger!.reviews).toBe(1);
  });

  it('preserves other scenarios, sandbox, and the low-level monthly path', () => {
    const legacy = fresh();
    legacy.raids[actor] = { target, months: 2, reported: 0 };
    const direct = railStep(legacy, { type: 'endTurn' });
    expect(direct.strategicLedger).toBeUndefined();
    expect(direct.raids[actor]?.months).toBe(3);
    const another = until(newRailGame('ny-central-1853', 271), 8);
    expect(another.strategicLedger).toBeUndefined();
    const sandbox = fresh(); sandbox.sandbox = { startYear: 1865, endYear: null, history: true };
    expect(until(sandbox, 8).strategicLedger).toBeUndefined();
  });
});
