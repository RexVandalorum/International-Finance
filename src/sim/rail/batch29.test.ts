import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, MAX_STOCK_ISSUE, stopLevel, survey } from './building';
import { PLAYER } from './control';
import { assetProblem, exchangeOf, exchangeWorth, instrument, INSTRUMENTS, listed } from './exchange';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { buyInPrice, coverProblem, operators, SHORT_MARGIN, shortEquity, shortMonth, shortOf, shortProblem, streetMonth } from './street';
import { MAX_STOPS, townsOnRoute } from './towns';

const start = () => newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
const stock = (g: RailGameState) => INSTRUMENTS.find((i) => i.kind === 'stock' && listed(g, i))!;

describe('selling short on the Exchange', () => {
  it('holds the proceeds and a deposit, and pays the difference when you buy in', () => {
    const g0 = start();
    const i = stock(g0);
    const worth0 = railNetWorth(g0);
    expect(shortProblem(g0, i.id, 5)).toBeNull();
    const g = railStep(g0, { type: 'sellShort', id: i.id, lots: 5 });
    const p = shortOf(g, i.id)!;
    expect(p.lots).toBe(5);
    expect(p.deposit).toBeCloseTo(p.proceeds * SHORT_MARGIN, 4);
    expect(g.cash).toBeCloseTo(g0.cash - p.deposit, 4);
    // Net worth moves only by the mark your own selling left on the price.
    expect(Math.abs(railNetWorth(g) - worth0)).toBeLessThan(p.proceeds * 0.02);
    expect(assetProblem(g, i.id, 1)).toMatch(/short/);

    // The price falls a fifth: buying in pays the difference.
    const down = structuredClone(g);
    down.exchange!.prices[i.id] = g.exchange!.prices[i.id]! * 0.8;
    expect(shortEquity(down.exchange!, i.id)).toBeGreaterThan(p.deposit);
    const out = railStep(down, { type: 'coverShort', id: i.id, lots: 5 });
    expect(shortOf(out, i.id)).toBeUndefined();
    expect(out.cash).toBeGreaterThan(g0.cash + p.proceeds * 0.15);
    expect(exchangeWorth(out)).toBe(exchangeWorth(g0));
    expect(out.news.at(-1)!.text).toMatch(/a profit/);
  });

  it('refuses governments, a short on what you hold, and buying in more than you sold', () => {
    const g = start();
    const gov = INSTRUMENTS.find((i) => i.kind === 'government' && listed(g, i))!;
    expect(shortProblem(g, gov.id, 1)).toMatch(/government/);
    const i = stock(g);
    const long = railStep(g, { type: 'tradeAsset', id: i.id, lots: 1 });
    expect(shortProblem(long, i.id, 1)).toMatch(/Sell what you hold/);
    expect(railStep(long, { type: 'sellShort', id: i.id, lots: 1 })).toBe(long);
    const short = railStep(g, { type: 'sellShort', id: i.id, lots: 2 });
    expect(coverProblem(short, i.id, 3)).toMatch(/short only/);
    g.cash = 10;
    expect(shortProblem(g, i.id, 1)).toMatch(/put up/);
  });

  it('is bought in by the broker when the price runs past his line', () => {
    const g = railStep(start(), { type: 'sellShort', id: stock(start()).id, lots: 4 });
    const i = stock(g);
    const line = buyInPrice(g.exchange!, i.id);
    expect(line).toBeGreaterThan(g.exchange!.prices[i.id]!);
    const safe = structuredClone(g);
    safe.exchange!.prices[i.id] = line * 0.97;
    shortMonth(safe, safe.news);
    expect(shortOf(safe, i.id)).toBeDefined();
    const squeezed = structuredClone(g);
    squeezed.exchange!.prices[i.id] = line * 1.05;
    const cash = squeezed.cash;
    shortMonth(squeezed, squeezed.news);
    expect(shortOf(squeezed, i.id)).toBeUndefined();
    expect(squeezed.news.at(-1)!.pop).toBe('margin');
    expect(squeezed.cash).toBeGreaterThan(cash);
    expect(squeezed.cash).toBeLessThan(g.cash + shortOf(g, i.id)!.deposit);
  });
});

describe('the operators on the Exchange', () => {
  it('start raids and corners, move the price while they run, and end with the name out', () => {
    const g = start();
    g.exchange = structuredClone(exchangeOf(g));
    expect(operators(g).length).toBeGreaterThan(0);
    const seen = { raid: 0, corner: 0, ended: 0 };
    for (let m = 0; m < 240 && (seen.raid === 0 || seen.corner === 0 || seen.ended < 2); m++) {
      const before = g.exchange!.op ? { ...g.exchange!.op, price: g.exchange!.prices[g.exchange!.op.id]! } : null;
      const news0 = g.news.length;
      streetMonth(g, g.news);
      const op = g.exchange!.op;
      if (!before && op) {
        seen[op.kind] += 1;
        expect(instrument(op.id)).toBeDefined();
        expect(op.kind === 'raid' ? op.push : -op.push).toBeLessThan(0);
        expect(g.news.length).toBe(news0 + 1);
      }
      if (before && op) {
        const now = g.exchange!.prices[before.id]!;
        if (before.kind === 'raid') expect(now).toBeLessThan(before.price);
        else expect(now).toBeGreaterThan(before.price);
      }
      if (before && !op) {
        seen.ended += 1;
        expect(g.news.at(-1)!.text).toMatch(/party|corner/);
        expect(g.exchange!.opRest).toBeGreaterThanOrEqual(5);
      }
      g.month += 1;
      if (g.month > 12) { g.month = 1; g.year += 1; }
      if (g.year > 1871) g.year = 1866;
    }
    expect(seen.raid).toBeGreaterThan(0);
    expect(seen.corner).toBeGreaterThan(0);
    expect(seen.ended).toBeGreaterThanOrEqual(2);
  });

  it('runs through the months of a game without upsetting it', () => {
    let g = railStep(start(), { type: 'sellShort', id: stock(start()).id, lots: 1 });
    for (let k = 0; k < 8; k++) g = railStep(g, { type: 'endTurn' });
    expect(Number.isFinite(railNetWorth(g))).toBe(true);
    expect(Number.isFinite(g.cash)).toBe(true);
  });
});

describe('villages on a new line', () => {
  it('stops at them by default, at five at most', () => {
    // The trunk line wars run straight between stations unless asked; the Central of 1853 stops at the villages.
    expect(survey(worldOf(start()).network, 'albany', 'syracuse')!.towns.stops).toEqual([]);
    expect(stopLevel(DEFAULT_SPEC)).toBe('direct');
    const { network } = worldOf(newRailGame('ny-central-1853', 3));
    expect(stopLevel(DEFAULT_SPEC)).toBe('villages');
    const s = survey(network, 'albany', 'syracuse')!;
    expect(s.towns.stops.length).toBeGreaterThan(0);
    const cities = [...network.cities.keys()];
    let most = 0;
    for (let a = 0; a < cities.length; a += 3) for (let b = a + 1; b < cities.length; b += 5) most = Math.max(most, townsOnRoute(network, cities[a]!, cities[b]!, 'villages').length);
    expect(most).toBe(MAX_STOPS);
  });
});

describe('selling shares from the finance tab', () => {
  it('lets a road issue up to half its stock at once', () => {
    const g = start();
    const id = Object.keys(g.companies).find((k) => g.companies[k]!.controller === PLAYER)!;
    const c = g.companies[id]!;
    expect(MAX_STOCK_ISSUE).toBe(0.5);
    const n = Math.floor(c.shares * 0.5);
    const after = railStep(g, { type: 'issueStock', railroad: id, shares: n });
    expect(after.companies[id]!.shares).toBe(c.shares + n);
    expect(railStep(g, { type: 'issueStock', railroad: id, shares: n + 10 })).toBe(g);
  });
});
