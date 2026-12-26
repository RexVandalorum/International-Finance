import { describe, expect, it } from 'vitest';
import { answerBank, bankCost, bankMonth, bankOpen, bankProblem, goldMonth, GOLD_BACK, IN_BANK, PAID_BACK, PAID_OUT, RUN, shutUp, SLIP } from './bankPanic';
import { addBuses, BUSES_FROM, busLineCost, busLines, busLoss, busMonth, busProblem, busThreat, busTrade, highways } from './buses';
import { PLAYER } from './control';
import { foundCompanies, monthAt } from './datedHistory';
import { electricBoost, siteProblem, SITES, SUBWAY_CITY } from './electricRoads';
import {
  HOUSE_FROM, houseMonth, houseOf, houseOwes, houseProblem, houseRoom, HOUSE_SAVES, houseSaving, houseShares, LENDS, soldPart, SOLD_MOST, trancheBrings,
} from './familyHouse';
import { firmOf, sponsorOf } from './holding';
import { AT_ONCE, QUAKE, quakeCost, quakeHarm, quakeMonth, quakeOpen, quakeProblem, suburbs, SUBURBS } from './kantoQuake';
import { japanGoals } from './japanPurchase';
import { CONGRESS } from './politics';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { ruinOf } from './reconstruction';
import { makeSave, readSave } from './saveGame';
import { CRISIS_FOUNDINGS } from './scenarios/japaneseCrisis';

const ROAD = 'jp-state';
const saved = (g: RailGameState) => readSave(JSON.parse(JSON.stringify(makeSave(g))));

/** A game set down in a month of a later year, with nothing in between having happened. */
function at(year: number, month: number): RailGameState {
  const g = newRailGame('japan-1881', 5, { name: 'Oda Nobuo' });
  g.year = year;
  g.month = month;
  g.cash = 5_000_000;
  g.legislatures![CONGRESS] ??= structuredClone(g.legislatures!['the Cabinet']!);
  return g;
}
/** The same with the lines at Tokyo and Osaka in your hands. */
function mine(year: number, month: number, treasury = 10_000_000): RailGameState {
  const g = at(year, month);
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  delete c.crown;
  c.treasury = treasury;
  const last = c.results.at(-1)!;
  c.results.push({ ...last, gross: 200_000, runningCost: 100_000, revenue: { ...last.revenue, local: 200_000 } });
  return g;
}
const month = (g: RailGameState, n: number, by: (s: RailGameState, news: RailNews[]) => void, news: RailNews[] = []) => {
  for (let i = 0; i < n; i++) {
    g.month += 1;
    if (g.month > 12) { g.month = 1; g.year += 1; }
    by(g, news);
  }
  return news;
};

describe('the earthquake of September 1923', () => {
  const struck = () => {
    const g = mine(1923, 8);
    const news = month(g, 1, quakeMonth);
    return { g, news };
  };

  it('throws down line near the bay and leaves the rest alone, and tells the truth about the week after', () => {
    const { g, news } = struck();
    const { network } = worldOf(g);
    expect(monthAt(1923, 9)).toBe(QUAKE);
    expect(quakeHarm(network, ROAD)).toBeGreaterThan(0.02);
    expect(ruinOf(g, ROAD)).toBeCloseTo(quakeHarm(network, ROAD), 2);
    expect(quakeHarm(network, 'jp-horonai')).toBe(0);
    expect(news.map((n) => n.pop)).toEqual(['quake', undefined]);
    expect(news[1]!.text).toMatch(/Koreans/);
    for (const n of news) expect(n.text).not.toMatch(/[:;—]/);
    expect(g.japan!.before).toBeGreaterThan(0);
    expect(saved(g).japan!.quake).toBe(g.japan!.quake);
  });

  it('is answered once, with free trains, a gift or the gangs', () => {
    const { g } = struck();
    expect(quakeOpen(g)).toBe(true);
    const free = railStep(g, { type: 'quakeAnswer', answer: 'carry' });
    expect(g.companies[ROAD]!.treasury - free.companies[ROAD]!.treasury).toBe(quakeCost(g, 'carry'));
    expect(free.legislatures![CONGRESS]!.mood).toBeGreaterThan(g.legislatures![CONGRESS]!.mood);
    const gave = railStep(g, { type: 'quakeAnswer', answer: 'gift' });
    expect(g.cash - gave.cash).toBe(quakeCost(g, 'gift'));
    const dug = railStep(g, { type: 'quakeAnswer', answer: 'lines' });
    expect(ruinOf(g, ROAD) - ruinOf(dug, ROAD)).toBeCloseTo(Math.min(AT_ONCE, ruinOf(g, ROAD) - 0.002), 2);
    for (const s of [free, gave, dug]) {
      expect(quakeOpen(s)).toBe(false);
      expect(quakeProblem(s, 'gift')).toBeTruthy();
    }
  });

  it('is remembered against a man who said nothing', () => {
    const { g } = struck();
    const was = g.notoriety;
    month(g, 1, quakeMonth);
    expect(quakeOpen(g)).toBe(false);
    expect(g.notoriety).toBeGreaterThan(was);
  });

  it('sends the city out along the electric roads', () => {
    expect(suburbs(at(1923, 8), 'jp-tokyo')).toBe(0);
    expect(suburbs(at(1926, 3), 'jp-tokyo')).toBeCloseTo(SUBURBS / 2, 2);
    expect(suburbs(at(1931, 1), 'jp-tokyo')).toBeCloseTo(SUBURBS, 5);
    expect(suburbs(at(1931, 1), 'jp-osaka')).toBe(0);
    const g = mine(1931, 1);
    g.japan!.electric = { [ROAD]: { wired: 10_000, spent: 0 } };
    expect(electricBoost(g, worldOf(g).network, ROAD)).toBeTruthy();
  });

  it('lets an electric road go under a great city from September 1925', () => {
    const wired = (year: number, m: number) => {
      const g = mine(year, m, 50_000_000);
      g.japan!.electric = { [ROAD]: { wired: 10_000, spent: 0 } };
      return g;
    };
    expect(SITES.subway.from).toBe(monthAt(1925, 9));
    expect(siteProblem(wired(1925, 8), ROAD, 'subway', 'jp-tokyo')).toBeTruthy();
    expect(SUBWAY_CITY).toBe(1_500_000);
    // Tokyo has not grown in a game set down by hand.
    expect(siteProblem(wired(1926, 1), ROAD, 'subway', 'jp-yokohama')).toBeTruthy();
  });
});

describe('buses', () => {
  it('take some of the short trips, more every year, and less from an electric road', () => {
    const { network } = worldOf(at(1924, 1));
    expect(busTrade(at(1923, 12), network, ROAD)).toBeNull();
    expect(monthAt(1924, 1)).toBe(BUSES_FROM);
    const early = busThreat(at(1926, 1), network, ROAD);
    const late = busThreat(at(1931, 1), network, ROAD);
    expect(early).toBeGreaterThan(0);
    expect(late).toBeGreaterThan(early * 2);
    const wired = mine(1931, 1);
    wired.japan!.electric = { [ROAD]: { wired: 10_000, spent: 0 } };
    expect(busThreat(wired, network, ROAD)).toBeLessThan(late * 0.7);
    const trade = busTrade(mine(1931, 1), network, ROAD)!;
    expect(trade.local!).toBeLessThan(trade.merchandise!);
    expect(trade.merchandise!).toBeLessThan(trade.passengers!);
  });

  it('may be the road\'s own, until there is one on every highway', () => {
    let g = mine(1930, 1);
    const { network } = worldOf(g);
    const alone = busLoss(g, network, ROAD);
    const all = highways(network, ROAD);
    const purse = g.companies[ROAD]!.treasury;
    for (let i = 0; i < all; i++) {
      expect(busProblem(g, ROAD)).toBeNull();
      g = railStep(g, { type: 'busLine', railroad: ROAD });
    }
    expect(busLines(g, ROAD)).toBe(all);
    expect(busProblem(g, ROAD)).toMatch(/every highway/);
    expect(g.companies[ROAD]!.treasury).toBeLessThan(purse);
    const met = busLoss(g, network, ROAD);
    expect(met.lost).toBeLessThan(alone.lost * 0.3);
    expect(met.fed).toBeGreaterThan(0);
    expect(saved(g).japan!.buses).toEqual({ [ROAD]: all });
    expect(busProblem(at(1930, 1), ROAD)).toBeTruthy();
    // A busier road needs more of them.
    const busy = mine(1930, 1);
    const cost = busLineCost(busy, network, ROAD);
    busy.companies[ROAD]!.results.at(-1)!.revenue.local = 20_000_000;
    expect(busLineCost(busy, network, ROAD)).toBeGreaterThan(cost);
  });

  it('are news once', () => {
    const g = at(1923, 12);
    expect(month(g, 6, busMonth)).toHaveLength(1);
    addBuses(mine(1930, 1), ROAD, []);
  });
});

describe('the bank panic of 1927', () => {
  /** A game in the month of the slip, whose bank shuts in April or does not. */
  const slipped = (shuts: boolean) => {
    for (let seed = 1; seed < 60; seed++) {
      const g = mine(1927, 2);
      g.seed = seed;
      month(g, 1, bankMonth);
      const t = structuredClone(g);
      month(t, 1, bankMonth);
      if (shutUp(t) > 0 === shuts) return g;
    }
    throw new Error('no such seed');
  };

  it('asks in March, and shuts up a part of what is left where it is', () => {
    const g = slipped(true);
    expect([monthAt(1927, 3), monthAt(1927, 4)]).toEqual([SLIP, RUN]);
    expect(bankOpen(g)).toBe(true);
    const cash = g.cash;
    const purse = g.companies[ROAD]!.treasury;
    const news = month(g, 1, bankMonth);
    expect(news.map((n) => n.pop)).toEqual(['panic', 'bankShut']);
    expect(cash - g.cash).toBe(Math.round(cash * IN_BANK));
    expect(purse - g.companies[ROAD]!.treasury).toBe(Math.round(purse * IN_BANK));
    expect(saved(g).japan!.bank).toEqual(g.japan!.bank);
    const left = g.cash;
    month(g, PAID_OUT - RUN, bankMonth);
    expect(g.cash - left).toBe(Math.round(Math.round(cash * IN_BANK) * PAID_BACK));
    expect(shutUp(g)).toBe(0);
  });

  it('touches nobody who moved his money, and thanks one who stood by a bank that held', () => {
    const g = slipped(true);
    const moved = railStep(g, { type: 'bankAnswer', answer: 'move' });
    expect(g.cash - moved.cash).toBe(bankCost(g, 'move'));
    expect(bankProblem(moved, 'stand')).toBeTruthy();
    const after = moved.cash;
    month(moved, 1, bankMonth);
    expect(moved.cash).toBe(after);
    const held = slipped(false);
    const cash = held.cash;
    answerBank(held, 'stand', []);
    expect(held.cash).toBeLessThan(cash);
    month(held, 1, bankMonth);
    expect(held.cash).toBeGreaterThan(cash);
  });

  it('is followed by gold in January 1930, once', () => {
    const g = at(1929, 11);
    expect(monthAt(1930, 1)).toBe(GOLD_BACK);
    expect(month(g, 5, goldMonth).map((n) => n.pop)).toEqual(['gold']);
    expect(g.creditCrunch).toBeGreaterThan(0);
  });
});

describe('a family house', () => {
  const rich = (year = 1912) => {
    const g = mine(year, 1);
    g.companies['jp-nippon']!.controller = PLAYER;
    g.companies['jp-nippon']!.price = 100;
    g.holdings['jp-nippon'] = 50_000;
    return g;
  };
  const found = (year?: number) => railStep(rich(year), { type: 'familyHouse', move: 'found' });

  it('wants two railroads and the year 1909', () => {
    expect(monthAt(1909, 10)).toBe(HOUSE_FROM);
    expect(houseProblem(rich(1908), 'found')).toMatch(/Mitsui/);
    expect(houseProblem(mine(1912, 1), 'found')).toMatch(/two/);
    expect(houseProblem(rich(), 'sell')).toBeTruthy();
    const g = found();
    expect(houseOf(g)).toBeDefined();
    expect(houseSaving(g, ROAD)).toBeCloseTo(1 - HOUSE_SAVES, 5);
    expect(houseSaving(rich(), ROAD)).toBe(1);
  });

  it('sells less than half of itself, and what the strangers have goes the way of the shares', () => {
    let g = found();
    const worth = railNetWorth(g);
    const brings = trancheBrings(g);
    const cash = g.cash;
    g = railStep(g, { type: 'familyHouse', move: 'sell' });
    expect(g.cash - cash).toBe(brings);
    // It is sold for a little less than it is worth.
    expect(railNetWorth(g)).toBeLessThan(worth);
    for (let i = 0; i < 6 && !houseProblem(g, 'sell'); i++) g = railStep(g, { type: 'familyHouse', move: 'sell' });
    expect(soldPart(g)).toBeLessThanOrEqual(SOLD_MOST);
    expect(houseProblem(g, 'sell')).toMatch(/somebody else/);
    const claim = houseOf(g)!.claim;
    // Buying more afterward is not theirs.
    g.holdings['jp-nippon']! += 10_000;
    houseMonth(g, []);
    expect(houseOf(g)!.claim).toBe(claim);
    g.companies['jp-nippon']!.price = 50;
    houseMonth(g, []);
    expect(houseOf(g)!.claim).toBeLessThan(claim * 0.6);
    // And a split is only paper.
    const half = houseOf(g)!.claim;
    const c = g.companies['jp-nippon']!;
    c.split = (c.split ?? 1) * 2;
    c.price /= 2;
    g.holdings['jp-nippon']! *= 2;
    houseMonth(g, []);
    expect(Math.abs(houseOf(g)!.claim - half)).toBeLessThan(half * 0.02);
    expect(saved(g).japan!.house).toEqual(g.japan!.house);
  });

  it('borrows on the rest, and is asked for it when the shares fall', () => {
    let g = found();
    const room = houseRoom(g);
    expect(room).toBeLessThanOrEqual(houseShares(g) * LENDS);
    const cash = g.cash;
    const worth = railNetWorth(g);
    g = railStep(g, { type: 'familyHouse', move: 'borrow' });
    expect(g.cash - cash).toBe(room);
    expect(railNetWorth(g)).toBeCloseTo(worth, -1);
    g.companies['jp-nippon']!.price = 55;
    const debt = houseOwes(g);
    const news: RailNews[] = [];
    houseMonth(g, news);
    expect(houseOwes(g)).toBeLessThan(debt);
    expect(news.map((n) => n.text).join(' ')).toMatch(/asked for/);
    g = railStep(g, { type: 'familyHouse', move: 'repay' });
    expect(houseOwes(g)).toBe(0);
  });

  it('is the way the Yasuda and the light company buy railroads too', () => {
    const g = at(1928, 1);
    expect(firmOf(g, 'hozensha')?.firm.targets.length).toBeGreaterThan(3);
    expect(firmOf(g, 'toho')?.firm.targets).toContain('jp-kyushu-electric');
    expect(sponsorOf(g, 'toho')?.id).toBe('momosuke');
  });
});

describe('the companies of the twenties', () => {
  it('are founded on their dates, under names that nobody else has', () => {
    const g = at(1931, 1);
    foundCompanies(g, []);
    for (const f of CRISIS_FOUNDINGS) expect(g.companies[f.id], f.id).toBeDefined();
    const shorts = [...worldOf(g).network.railroads.values()].map((r) => r.short);
    expect(new Set(shorts).size).toBe(shorts.length);
  });

  it('leave a man to be measured against the last day of August 1923', () => {
    const g = at(1931, 9);
    const goal = () => japanGoals(g).find((x) => /earthquake/.test(x.label))!.value;
    expect(goal()).toMatch(/not moved/);
    g.japan!.before = 1000;
    expect(goal()).toMatch(/^Yes/);
    g.japan!.before = 1e9;
    expect(goal()).toMatch(/^No/);
  });
});
