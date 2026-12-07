import { describe, expect, it } from 'vitest';
import { CHARTER_COST } from './building';
import { exchangeOf } from './exchange';
import { loanLimit, loanRate } from './loans';
import { trimSellOrders } from './orders';
import { standingBenefits, standingBond, standingCharter, standingLoyalty } from './personal';
import { newRailGame, railStep, routeProblem, type RailGameState } from './railGame';
import { pickCity, pickStops, type BuildPick } from '../../ui/rail/ConstructionMenu';
import { wholeMix } from '../../ui/rail/MergerMix';

const SCENARIO = 'trunk-lines-1865';
const fresh = (): RailGameState => structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));

function withCompany(): { game: RailGameState; id: string } {
  const g = railStep(newRailGame(SCENARIO, 1), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 2_000 });
  return { game: g, id: g.founded[0]!.id };
}

describe('a line through several cities', () => {
  it('is let as one contract, a project for each leg, each legislature paid once', () => {
    const { game, id } = withCompany();
    const stops = ['detroit', 'toledo', 'sandusky'];
    expect(routeProblem(game, id, stops)).toBeNull();
    const before = game.companies[id]!.treasury;
    const g = railStep(game, { type: 'charterRoute', railroad: id, stops });
    const mine = g.projects.filter((p) => p.railroad === id);
    expect(mine.map((p) => [p.from, p.to])).toEqual([['detroit', 'toledo'], ['toledo', 'sandusky']]);
    // Michigan and Ohio once each, though Ohio is crossed by both legs.
    expect(before - g.companies[id]!.treasury).toBeCloseTo(CHARTER_COST * 2, 0);
  });

  it('refuses a city picked twice', () => {
    const { game, id } = withCompany();
    expect(routeProblem(game, id, ['detroit', 'toledo', 'detroit'])).toMatch(/twice/);
  });

  it('is picked on the map one city after another, and the last click takes the end off', () => {
    let p: BuildPick = { tab: 'track', road: 'x', from: '', to: '', city: '' };
    for (const c of ['a', 'b', 'c', 'd']) p = pickCity(p, c);
    expect(pickStops(p)).toEqual(['a', 'b', 'c', 'd']);
    p = pickCity(p, 'b');
    expect(pickStops(p)).toEqual(['a', 'b', 'c', 'd']);
    p = pickCity(p, 'd');
    expect(pickStops(p)).toEqual(['a', 'b', 'c']);
  });
});

describe('the merger payment', () => {
  it('may be any mix at all, so long as it comes to the whole price', () => {
    expect(wholeMix({ cash: 1, bonds: 0, stock: 0 })).toBe(true);
    expect(wholeMix({ cash: 0.3, bonds: 0.3, stock: 0.4 })).toBe(true);
    expect(wholeMix({ cash: 0.3, bonds: 0.3, stock: 0.3 })).toBe(false);
  });
});

describe('sell orders on the book', () => {
  it('are cut to what you hold, and struck when you hold none', () => {
    let g = fresh();
    g.cash = 5e6;
    const road = Object.keys(g.companies).find((id) => g.companies[id]!.price > 10)!;
    g = railStep(g, { type: 'buy', railroad: road, shares: 200 });
    const p = g.companies[road]!.price;
    g = railStep(g, { type: 'placeOrder', order: { market: 'rail', asset: road, side: 'sell', qty: 200, type: 'limit', limit: p * 1.5, good: 'gtc' } });
    g = railStep(g, { type: 'sell', railroad: road, shares: 150 });
    expect(g.orders![0]!.qty).toBe(50);
    g = railStep(g, { type: 'sell', railroad: road, shares: 50 });
    expect(g.orders).toHaveLength(0);
    expect(g.news.at(-1)!.text).toMatch(/strikes the sell order/);
  });

  it('on the Exchange too', () => {
    const g = fresh();
    g.exchange = structuredClone(exchangeOf(g));
    g.exchange.held['gold'] = 1;
    g.orders = [{ id: 'o1', placed: 0, market: 'exchange', asset: 'gold', side: 'sell', qty: 3, type: 'limit', limit: 1e9, good: 'gtc' }];
    trimSellOrders(g, g.news);
    expect(g.orders[0]!.qty).toBe(1);
    g.exchange.held['gold'] = 0;
    trimSellOrders(g, g.news);
    expect(g.orders).toHaveLength(0);
  });
});

describe('standing in society', () => {
  it('pays more the higher it is: bonds, loans, charters and meetings', () => {
    const low = fresh();
    const high = fresh();
    low.personal!.standing = 0;
    high.personal!.standing = 80;
    high.cash = low.cash = 1e6;
    expect(standingBond(high)).toBeCloseTo(-0.012);
    expect(standingBond(low)).toBeCloseTo(0);
    expect(standingCharter(high)).toBeGreaterThan(standingCharter(low));
    expect(standingLoyalty(high)).toBeCloseTo(0.064);
    expect(loanRate(high)).toBeLessThan(loanRate(low));
    expect(loanLimit(high)).toBeGreaterThanOrEqual(loanLimit(low));
    expect(standingBenefits(high)).toHaveLength(7);
    expect(standingBenefits(high)[0]!.now).toBe('1.2 points cheaper');
  });
});
