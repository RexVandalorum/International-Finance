import { describe, expect, it } from 'vitest';
import { booksOf } from './bankBooks';
import { assetFill, assetIncome, assetProblem, defaulted, EXCHANGE_DEALING, exchangeMonth, exchangeOf, exchangeWorth, instrument, instrumentsOf, INSTRUMENTS, trueValue } from './exchange';
import { newRailGame, railNetWorth, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const fresh = (sandbox?: Parameters<typeof newRailGame>[2]) => newRailGame(SCENARIO, 11, sandbox ?? { name: 'A. Tester' });
const at = (g: RailGameState, year: number, month: number): RailGameState => ({ ...structuredClone(g), year, month, market: 1, economy: 1 });

describe('the exchange', () => {
  it('lists every instrument once, at a price, when a game has no exchange yet', () => {
    const g = fresh();
    const x = exchangeOf(g);
    expect(new Set(INSTRUMENTS.map((i) => i.id)).size).toBe(INSTRUMENTS.length);
    // Each scenario prices its own exchange: New York here, London in the Mania.
    for (const i of instrumentsOf(g)) expect(x.prices[i.id]).toBeGreaterThan(0);
    expect(exchangeWorth(g)).toBe(0);
  });

  it('values gold along its path: the war premium in 1865, par after resumption', () => {
    const gold = instrument('gold')!;
    const g = fresh();
    expect(trueValue(at(g, 1865, 1), gold)).toBeCloseTo(150, 0);
    expect(trueValue(at(g, 1868, 1), gold)).toBeCloseTo(135.5, 0);
    expect(trueValue(at(g, 1879, 6), gold)).toBeCloseTo(100, 0);
  });

  it('lets a stock follow the market and business, and a consol follow neither', () => {
    const g = at(fresh(), 1866, 1);
    const wu = instrument('western-union')!;
    const consols = instrument('consols')!;
    const bad = { ...g, market: 0.7, economy: 0.8 };
    expect(trueValue(bad, wu)).toBeLessThan(trueValue(g, wu) * 0.75);
    expect(trueValue(bad, consols)).toBe(trueValue(g, consols));
  });

  it('buys and sells by the lot, moving cash, the holding and the price', () => {
    const g = { ...fresh(), cash: 500_000 };
    const before = exchangeOf(g).prices['us-520']!;
    const cost = assetFill(g, 'us-520', 20) * 20 * 10;
    const bought = railStep(g, { type: 'tradeAsset', id: 'us-520', lots: 20 });
    expect(bought.cash).toBeCloseTo(g.cash - cost, 2);
    expect(bought.exchange!.held['us-520']).toBe(20);
    expect(bought.exchange!.cost['us-520']).toBeCloseTo(cost, 2);
    expect(bought.exchange!.prices['us-520']).toBeGreaterThanOrEqual(before);
    expect(railNetWorth(bought)).toBeCloseTo(bought.cash + exchangeWorth(bought) + (railNetWorth(g) - g.cash), 2);
    const half = railStep(bought, { type: 'tradeAsset', id: 'us-520', lots: -10 });
    expect(half.exchange!.held['us-520']).toBe(10);
    expect(half.exchange!.cost['us-520']).toBeCloseTo(cost / 2, 2);
    expect(half.cash).toBeGreaterThan(bought.cash);
    const out = railStep(half, { type: 'tradeAsset', id: 'us-520', lots: -10 });
    expect(out.exchange!.held['us-520']).toBeUndefined();
    expect(exchangeWorth(out)).toBe(0);
  });

  it('pushes a thin market against a large order', () => {
    const g = { ...fresh(), cash: 5_000_000 };
    const thin = instrument('bank-commerce')!;
    const quoted = exchangeOf(g).prices[thin.id]!;
    // The order walks the price a point, so it averages half that, and the dealing costs a quarter point a side.
    expect(assetFill(g, thin.id, 80) / quoted).toBeCloseTo(1.005 * (1 + EXCHANGE_DEALING), 4);
    expect(assetFill(g, thin.id, -80) / quoted).toBeCloseTo(0.995 * (1 - EXCHANGE_DEALING), 4);
    const after = railStep(g, { type: 'tradeAsset', id: thin.id, lots: 80 });
    expect(after.exchange!.prices[thin.id]).toBeCloseTo(quoted * 1.01, 0);
  });

  it('refuses what cannot be done', () => {
    const g = { ...fresh(), cash: 1000 };
    expect(assetProblem(g, 'gold', 1)).toMatch(/cash/);
    expect(assetProblem(g, 'gold', -1)).toMatch(/hold/);
    expect(assetProblem(g, 'gold', 0)).toMatch(/number/);
    expect(assetProblem(g, 'gold', 1.5)).toMatch(/number/);
    expect(assetProblem(g, 'moonbeams', 1)).toMatch(/dealt/);
    expect(assetProblem({ ...g, cash: 1e12 }, 'canton', 5000)).toMatch(/so much/);
    expect(railStep(g, { type: 'tradeAsset', id: 'gold', lots: 1 })).toBe(g);
  });

  it('pays coupons and dividends in June and December and at no other time', () => {
    const g = railStep({ ...fresh(), cash: 500_000 }, { type: 'tradeAsset', id: 'us-520', lots: 100 });
    expect(assetIncome(g)).toBe(100 * 10 * 6);
    const may = at(g, 1866, 5);
    const news: RailNews[] = [];
    exchangeMonth(may, news);
    expect(may.cash).toBe(g.cash);
    const june = at(g, 1866, 6);
    exchangeMonth(june, news);
    expect(june.cash).toBe(g.cash + 3000);
    expect(news.some((n) => n.kind === 'dividend')).toBe(true);
  });

  it('draws prices toward their value month by month and keeps two years of them', () => {
    let g = at(fresh(), 1866, 1);
    g.exchange = structuredClone(exchangeOf(g));
    g.exchange.prices.gold = 300;
    for (let k = 0; k < 30; k++) {
      exchangeMonth(g, []);
      g = { ...g, month: (g.month % 12) + 1, year: g.month === 12 ? g.year + 1 : g.year };
    }
    const gold = instrument('gold')!;
    expect(Math.abs(g.exchange!.prices.gold! / trueValue(g, gold) - 1)).toBeLessThan(0.2);
    expect(g.exchange!.history.gold!.length).toBe(25);
  });

  it('moves with the month through a played turn without disturbing the railroads', () => {
    const g = fresh();
    const next = railStep(g, { type: 'endTurn' });
    expect(next.exchange).toBeDefined();
    expect(next.exchange!.history.gold!.length).toBe(2);
  });

  it('breaks the list in September 1873 with history on, and not in a sandbox without it', () => {
    // It is Jay Cooke's fall that breaks it, and he falls by his own books.
    const real = at(fresh(), 1873, 9);
    real.bankBooks = structuredClone(booksOf(real));
    const stands = structuredClone(real);
    real.bankBooks.houses.cooke!.shut = { at: 1873 * 12 + 8, pays: 0.6 };
    const news: RailNews[] = [];
    exchangeMonth(real, news);
    expect(news.some((n) => /Jay Cooke/.test(n.text))).toBe(true);
    const calm: RailNews[] = [];
    exchangeMonth(stands, calm);
    expect(calm.some((n) => /Jay Cooke/.test(n.text))).toBe(false);
    // While his house is open the Northern Pacific's bonds are held up and pay.
    const later = (g: RailGameState) => ({ ...g, year: 1874, month: 6 });
    expect(defaulted(later(stands), instrument('np-73')!)).toBe(false);
    expect(defaulted(later(real), instrument('np-73')!)).toBe(true);
    expect(trueValue(later(stands), instrument('np-73')!)).toBeGreaterThan(trueValue(later(real), instrument('np-73')!) * 2);
    const quiet = at(fresh({ name: 'A. Tester', sandbox: { history: false } }), 1873, 9);
    const none: RailNews[] = [];
    exchangeMonth(quiet, none);
    expect(none.some((n) => /Jay Cooke/.test(n.text))).toBe(false);
    const stocks = instrumentsOf(real).filter((i) => i.kind === 'stock');
    const mean = (s: RailGameState) => stocks.reduce((t, i) => t + s.exchange!.prices[i.id]! / trueValue(s, i), 0) / stocks.length;
    expect(mean(real)).toBeLessThan(mean(quiet) * 0.9);
  });
});
