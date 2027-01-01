import { describe, expect, it } from 'vitest';
import { assetsOf, booksOf, housesMonth, houseShut, leftIn, lendersTo, openHouses, ownPart, runAbroad, runOn, scarcePremium, standing, yoursWith } from './bankBooks';
import { bankHouse, houseMarket, isHouse } from './bankHouses';
import { BROKERS, houseOpen } from './broker';
import { PLAYER } from './control';
import { setEra } from './era';
import { houseDay, shutByName, STORY, storyFalls } from './houseDays';
import { autumn1873, boomBreaks } from './housePanics';
import { callRate, marginDown, marginLoan, marginMonth, MARGIN_DOWN, pressedFor } from './margin';
import { purseFor } from './purse';
import { bankOffers, newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { bondQuote } from './wrecking';

const TRUNK = 'trunk-lines-1865';
const opening = newRailGame(TRUNK, 1, { name: 'A. Tester' });
const game = (year = 1865, month = 1, seed = 1): RailGameState => {
  const g = structuredClone(opening);
  Object.assign(g, { year, month, seed });
  g.bankBooks = structuredClone(booksOf(g));
  return g;
};
const book = (g: RailGameState, id: string) => g.bankBooks!.houses[id]!;
/** Puts so much of a house's deposits into its venture, and leaves it little that it can lay hands on. */
const sink = (g: RailGameState, id: string, part: number, till = 0.1) => {
  const b = book(g, id);
  Object.assign(b, { cash: b.deposits * till, calls: b.deposits * 0.25, sunk: b.deposits * part, paper: {} });
};
/** Every house as good as it could be. */
const sound = (g: RailGameState) => {
  for (const { b } of openHouses(g)) Object.assign(b, { cash: b.deposits * 0.6, calls: b.deposits * 0.9, paper: {}, sunk: 0 });
};

describe('the banking houses\' books', () => {
  it('open with the depositors\' money and the partners\' out at work, and no house broken', () => {
    const g = game();
    for (const { h, b } of openHouses(g).filter((x) => !x.h.abroad)) {
      expect(assetsOf(g, h, b), h.id).toBeCloseTo(b.deposits + h.capital, -6);
      expect(ownPart(g, h, b), h.id).toBeGreaterThan(0.08);
      expect(b.calls, h.id).toBeGreaterThan(0);
    }
    // Kuhn and Loeb come to New York in 1867, and Grant and Ward are not in business yet.
    expect(g.bankBooks!.houses.kuhn).toBeUndefined();
    expect(g.bankBooks!.houses['grant-ward']).toBeUndefined();
  });

  it('are kept on every map, by the houses of its own country', () => {
    const maps: Record<string, string> = {
      'trunk-lines-1865': 'cooke', 'pacific-race-1864': 'cooke', 'south-1865': 'cooke', 'ny-central-1853': 'ny53-peabody', 'indiana-1840': 'state-bank-indiana', 'gateway-1847': 'george-smith',
      'railway-mania-1844': 'royal-liverpool', 'railway-interest-1848': 'overend', 'germany-1844': 'de-schaaffhausen', 'japan-1881': 'jp-mitsui',
    };
    for (const [id, house] of Object.entries(maps)) {
      let g = newRailGame(id, 2);
      expect(booksOf(g).houses[house], `${id} ${house}`).toBeDefined();
      g = railStep(g, { type: 'endTurn' });
      expect(Object.keys(g.bankBooks!.houses).length, id).toBeGreaterThan(7);
      expect(openHouses(g).filter(({ h, b }) => !h.abroad && standing(g, h, b).word === 'Weak').length, id).toBeLessThan(2);
      expect(parseSave(stringifySave(g)).bankBooks, id).toEqual(g.bankBooks);
    }
    // Houses go by the same names from one country to the next only where they are the same houses.
    setEra('japan-1881');
    expect(bankHouse('cooke')).toBeUndefined();
    setEra(TRUNK);
    expect(bankHouse('jp-mitsui')).toBeUndefined();
  }, 60_000);

  it('name only houses there are, and keep their dates in order', () => {
    for (const id of ['trunk-lines-1865', 'ny-central-1853', 'indiana-1840', 'railway-mania-1844', 'germany-1844', 'japan-1881']) {
      const m = houseMarket(id);
      const has = (x: string) => m.houses.some((h) => isHouse(h, x));
      expect(new Set(m.houses.map((h) => h.id)).size, id).toBe(m.houses.length);
      const named = [...Object.values(m.agents), ...Object.values(m.carriers), ...m.lead, ...m.great, ...Object.keys(m.fell), ...m.houses.flatMap((h) => [h.heir, ...(h.ventures ?? []).map((v) => v.with)])];
      for (const x of named) if (x) expect(has(x), `${id} ${x}`).toBe(true);
      for (const h of m.houses) {
        for (const v of h.ventures ?? []) {
          expect(v.from, h.id).toBeLessThan(v.until);
          v.worth.forEach(([at], i) => { if (i) expect(at, `${h.id} ${v.name}`).toBeGreaterThan(v.worth[i - 1]![0]); });
        }
      }
      // Somebody is there to sell a road's bonds from the first month to the last.
      expect(m.houses.some((h) => h.sells && !h.abroad && h.from === undefined && h.until === undefined), id).toBe(true);
    }
  });

  it('pass to the house that takes a bank over when its charter runs out', () => {
    const g = structuredClone(newRailGame('indiana-1840', 1));
    Object.assign(g, { year: 1856, month: 12 });
    g.bankBooks = structuredClone(booksOf(g));
    expect(g.bankBooks.houses['bank-of-indiana']).toBeUndefined();
    Object.assign(g, { year: 1857, month: 1 });
    const news: RailNews[] = [];
    housesMonth(g, news);
    expect(g.bankBooks.houses['state-bank-indiana']).toBeUndefined();
    expect(g.bankBooks.houses['bank-of-indiana']).toBeDefined();
    expect(news.some((n) => /charter has run out/.test(n.text))).toBe(true);
    setEra(TRUNK);
  });

  it('lend to a man on his shares, and lose what he never pays', () => {
    const g = game();
    purseFor(g, 'vanderbilt').loan = 1_500_000;
    housesMonth(g, []);
    const lenders = lendersTo(g, 'vanderbilt');
    expect(lenders.reduce((s, x) => s + x.owed, 0)).toBeCloseTo(1_500_000, -1);
    // The Commodore goes first to the Union Trust.
    expect(book(g, 'union-trust').lent.vanderbilt).toBeGreaterThan(500_000);

    const twin = structuredClone(g);
    Object.assign(twin.baronPurse!.vanderbilt!, { loan: 0 });
    housesMonth(twin, []);
    Object.assign(g.baronPurse!.vanderbilt!, { loan: 0, left: 900_000 });
    const news: RailNews[] = [];
    housesMonth(g, news);
    const own = (x: RailGameState) => openHouses(x).reduce((s, { h, b }) => s + assetsOf(x, h, b) - b.deposits, 0);
    expect(Math.abs(own(twin) - own(g) - 900_000)).toBeLessThan(20_000);
    expect(news.some((n) => /had lent on shares to Cornelius Vanderbilt, and will not see about/.test(n.text))).toBe(true);
    expect(g.baronPurse!.vanderbilt!.left).toBeUndefined();
    expect(lendersTo(g, 'vanderbilt')).toHaveLength(0);
  });

  it('fall with a road that stops paying', () => {
    const g = game();
    const road = Object.keys(book(g, 'brown').paper)[0]!;
    const before = ownPart(g, bankHouse('brown')!, book(g, 'brown'));
    const quote = bondQuote(g, road);
    g.companies[road]!.receivership = 12;
    expect(bondQuote(g, road)).toBeLessThan(quote);
    expect(ownPart(g, bankHouse('brown')!, book(g, 'brown'))).toBeLessThan(before);
  });

  it('are drawn up from history for a game saved before there were any, and are saved', () => {
    const old = structuredClone(opening);
    expect(houseShut(old, 'cooke')).toBeNull();
    Object.assign(old, { year: 1875, month: 6 });
    expect(old.bankBooks).toBeUndefined();
    expect(houseShut(old, 'cooke')).toMatchObject({ at: 1873 * 12 + 8 });
    expect(houseShut(old, 'fisk')).toBeNull();
    expect(old.bankBooks).toBeUndefined();
    housesMonth(old, []);
    old.marginPressed = 'cooke';
    purseFor(old, 'gould').pressed = 'cooke';
    const back = parseSave(stringifySave(old));
    expect(back.bankBooks).toEqual(old.bankBooks);
    expect(back.marginPressed).toBe('cooke');
    expect(back.baronPurse!.gould!.pressed).toBe('cooke');
  });

  it('do without railroads', () => {
    let g = newRailGame(TRUNK, 3, { sandbox: { roads: 0 } });
    for (let i = 0; i < 3; i++) g = railStep(g, { type: 'endTurn' });
    expect(openHouses(g).length).toBeGreaterThan(8);
  });
});

describe('a run on the houses', () => {
  it('is met by sound houses, and nobody shuts', () => {
    const g = game(1873, 9);
    sound(g);
    const market = g.market;
    expect(runOn(g, 0.3)).toEqual([]);
    expect(g.market).toBe(market);
    expect(scarcePremium(g)).toBe(0);
  });

  it('begins at the weakest and tests the next one', () => {
    const g = game(1873, 9);
    sound(g);
    for (const id of ['cooke', 'fisk', 'union-trust']) sink(g, id, 0.6);
    const alone = structuredClone(g);
    sound(alone);
    sink(alone, 'cooke', 0.6);
    const till = book(g, 'winslow').cash;
    const market = g.market;
    const rate = callRate(g);
    expect(runOn(alone, 0.2)).toEqual(['cooke']);
    const shut = runOn(g, 0.2);
    expect(shut).toEqual(expect.arrayContaining(['cooke', 'fisk', 'union-trust']));
    expect(g.bankBooks!.run).toMatchObject({ at: 1873 * 12 + 8, shut });
    expect(g.bankBooks!.run!.part).toBeGreaterThan(alone.bankBooks!.run!.part);
    // The others were short of their balances, the brokers sold, and money is scarce.
    expect(book(g, 'winslow').cash).toBeLessThan(till);
    expect(g.market).toBeLessThan(market);
    g.creditCrunch = 0;
    expect(callRate(g)).toBeGreaterThan(rate);
  });

  it('carries a house that a small press would not have shut', () => {
    // Press for press, a house with weak neighbors is worse off than the same house without them.
    let spread = 0;
    for (let k = 1; k <= 20; k++) {
      const g = game(1873, 9);
      sound(g);
      sink(g, 'clews', 0.6, k * 0.02);
      const alone = structuredClone(g);
      for (const id of ['cooke', 'fisk']) sink(g, id, 0.6, 0.02);
      const a = runOn(alone, 0.12).includes('clews');
      const b = runOn(g, 0.12).includes('clews');
      if (b && !a) spread++;
      expect(a && !b).toBe(false);
    }
    expect(spread).toBeGreaterThan(0);
  });

  it('closes a house to new business, and opens one that can pay everyone again', () => {
    const g = game(1873, 9);
    const fisk = book(g, 'fisk');
    Object.assign(fisk, { cash: fisk.deposits * 0.01, calls: fisk.deposits * 0.05, sunk: 0, paper: {}, lent: { drew: fisk.deposits * 1.1 } });
    expect(runOn(g, 0.2)).toContain('fisk');
    expect(fisk.shut).toMatchObject({ pays: 1 });
    expect(standing(g, bankHouse('fisk')!, fisk).word).toBe('Shut');
    expect(houseOpen(g, BROKERS['fisk-hatch' as keyof typeof BROKERS] ?? BROKERS.fisk)).toBe(false);
    expect(bankOffers(g, 'hudson-river', 100_000).find((o) => o.bank.id === 'fisk')?.offer ?? null).toBeNull();
    Object.assign(g, { year: Math.floor(fisk.shut!.back! / 12), month: (fisk.shut!.back! % 12) + 1 });
    delete g.bankBooks!.run;
    const news: RailNews[] = [];
    housesMonth(g, news);
    expect(fisk.shut).toBeUndefined();
    expect(news.some((n) => /Fisk and Hatch opens its doors again/.test(n.text))).toBe(true);
  });

  it('comes from London too, by what Overend has sunk', () => {
    const deep = game(1866, 5);
    sink(deep, 'overend', 0.7);
    expect(runAbroad(deep, 'overend', 0.3)).toBe(true);
    const light = game(1866, 5);
    Object.assign(book(light, 'overend'), { cash: book(light, 'overend').deposits * 0.4, calls: book(light, 'overend').deposits * 0.75, sunk: 0 });
    expect(runAbroad(light, 'overend', 0.3)).toBe(false);
  });
});

describe('the panic of 1873', () => {
  it('takes Jay Cooke in most games, and in the rest he is carried through the day', () => {
    // In a game whose history has him fall.
    const deep = game(1873, 9, Array.from({ length: 50 }, (_, i) => i + 1).find((seed) => storyFalls(game(1873, 9, seed), '1873'))!);
    sink(deep, 'cooke', 1);
    const news: RailNews[] = [];
    autumn1873(deep, news);
    expect(book(deep, 'cooke').shut).toBeDefined();
    expect(news[0]!.text).toMatch(/Jay Cooke and Company closes its doors/);
    expect(news[0]!.pop).toBe('panic');

    // In a game whose history has him stand.
    const calmSeed = Array.from({ length: 50 }, (_, i) => i + 1).find((seed) => !storyFalls(game(1873, 9, seed), '1873'))!;
    const light = game(1873, 9, calmSeed);
    sound(light);
    const calm: RailNews[] = [];
    autumn1873(light, calm);
    expect(book(light, 'cooke').shut).toBeUndefined();
    expect(calm[0]!.text).toMatch(/Jay Cooke and Company pays whoever asks/);
    // Hard times come either way, and are harder when the houses go.
    expect(light.market).toBeLessThan(1.2);
    expect(light.creditCrunch).toBeGreaterThan(0);
    expect(deep.creditCrunch).toBeGreaterThan(light.creditCrunch);
    expect(deep.market).toBeLessThan(light.market);
  });

  it('comes on the days other countries had, and takes the bank history remembers more often than not', () => {
    const days: [scenario: string, day: string, year: number, month: number, house: string][] = [
      ['railway-mania-1844', 'panic-1847', 1847, 10, 'royal-liverpool'], ['railway-interest-1848', 'gb-overend', 1866, 5, 'overend'], ['railway-interest-1848', 'gb-city-of-glasgow', 1878, 10, 'city-glasgow'],
      ['ny-central-1853', 'ohio-life', 1857, 8, 'ny53-ohio-life'], ['indiana-1840', 'in-panic-1857', 1857, 8, 'ohio-life'], ['germany-1844', 'de-krach', 1873, 10, 'de-quistorp'], ['japan-1881', 'jp-bank-runs', 1901, 4, 'jp-79'],
    ];
    for (const [scenario, day, year, month, house] of days) {
      const start = newRailGame(scenario, 1);
      let went = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const g = structuredClone(start);
        const [back, at] = [year * 12 + month - 1 - 30, year * 12 + month - 1];
        Object.assign(g, { seed: seed * 7919, year: Math.floor(back / 12), month: (back % 12) + 1 });
        for (let m = back; m < at; m++) {
          Object.assign(g, { year: Math.floor(m / 12), month: (m % 12) + 1 });
          housesMonth(g, []);
        }
        Object.assign(g, { year, month });
        const early = !!g.bankBooks!.houses[house]!.shut;
        const news: RailNews[] = [];
        const market = g.market;
        const depth = houseDay(g, day, news);
        const shut = !!g.bankBooks!.houses[house]!.shut;
        went += Number(shut);
        expect(g.market).toBeLessThan(market);
        expect(depth >= 0.99, `${day} ${seed}`).toBe(shut);
        // The papers have the day, and what the houses that shut will pay.
        if (shut && !early) expect(news.length, day).toBe(2);
      }
      expect(went, day).toBeGreaterThan(5);
    }
    setEra(TRUNK);
  }, 60_000);

  it('shuts a bank by name where the month\'s story is about it', () => {
    const g = structuredClone(newRailGame('japan-1881', 1));
    Object.assign(g, { year: 1927, month: 2 });
    g.bankBooks = structuredClone(booksOf(g));
    g.month = 4;
    const news: RailNews[] = [];
    shutByName(g, ['jp-taiwan', 'jp-fifteenth-bank'], news);
    expect(g.bankBooks!.houses['jp-taiwan']!.shut?.back).toBeGreaterThan(1927 * 12 + 3);
    expect(news[0]!.text).toMatch(/the Bank of Taiwan/i);
    setEra(TRUNK);
  });

  it('is not the same in every game', () => {
    const counts = new Set<number>();
    let cooke = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const g = game(1873, 9, seed);
      if (seed % 2) sound(g);
      autumn1873(g, []);
      counts.add(Object.values(g.bankBooks!.houses).filter((b) => b.shut?.at === 1873 * 12 + 8).length);
      if (book(g, 'cooke').shut) cooke++;
    }
    expect(counts.size).toBeGreaterThan(2);
    expect(cooke).toBeGreaterThan(6);
    expect(cooke).toBeLessThan(24);
  });

  it('takes the house of the story on its day in about four games of five, whatever its books', () => {
    let cooke = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const g = game(1873, 9, seed);
      if (seed % 2) sound(g);
      else sink(g, 'cooke', 1);
      autumn1873(g, []);
      if (book(g, 'cooke').shut) cooke++;
      expect(!!book(g, 'cooke').shut).toBe(storyFalls(g, '1873'));
    }
    expect(cooke).toBeGreaterThan(40 * STORY - 8);
    expect(cooke).toBeLessThan(40 * STORY + 8);
  });

  it('starts at the weakest house when it is the boom that breaks', () => {
    const g = game(1870, 6);
    sound(g);
    Object.assign(book(g, 'marine'), { cash: 10_000, calls: 100_000, sunk: 0 });
    const weakest = openHouses(g).filter((x) => !x.h.abroad).sort((a, z) => leftIn(g, a.h, a.b) - leftIn(g, z.h, z.b))[0]!.h.id;
    expect(weakest).toBe('marine');
    expect(boomBreaks(g, 0.5)).toMatchObject({ first: 'the Marine National Bank' });
  });
});

describe('what of yours is with a house that shuts', () => {
  const borrow = (): RailGameState => {
    const g = game(1870, 6);
    g.cash = 40_000;
    g.holdings['hudson-river'] = 4_000;
    const worth = 4_000 * g.companies['hudson-river']!.price;
    // Two-thirds of their value is borrowed, which is above the maintenance and under a full margin.
    g.marginLoan = worth * (1 - (MARGIN_DOWN + marginDown(g)) * 0.7);
    sound(g);
    for (const { h, b } of openHouses(g)) if (h.id !== 'fourth' && !h.abroad) Object.assign(b, { cash: 0.6 * b.deposits });
    housesMonth(g, []);
    return g;
  };

  it('is your margin loan, which is called to the full margin', () => {
    const g = borrow();
    const lender = lendersTo(g, PLAYER)[0]!.h.id;
    expect(yoursWith(g, lender).loan).toBeCloseTo(lendersTo(g, PLAYER)[0]!.owed, 0);
    const quiet = structuredClone(g);
    marginMonth(quiet, []);
    expect(quiet.holdings['hudson-river']).toBe(4_000);

    runOn(g, 0, lender);
    expect(g.marginPressed).toBe(lender);
    // Your own cash is not touched by it.
    expect(g.cash).toBe(40_000);
    expect(pressedFor(g)).toBeGreaterThan(0);
    const loan = marginLoan(g);
    const news: RailNews[] = [];
    marginMonth(g, news);
    expect(g.marginPressed).toBeUndefined();
    expect(marginLoan(g)).toBeLessThan(loan);
    expect(news.length).toBeGreaterThan(0);
  });

  it('is nothing if you owe nothing and keep no account there', () => {
    const g = game(1870, 6);
    const before = g.cash;
    runOn(g, 0, 'fourth');
    expect(g.marginPressed).toBeUndefined();
    expect(g.cash).toBe(before);
    expect(yoursWith(g, 'fourth')).toMatchObject({ loan: 0, account: 0 });
  });

  it('is the price of the bonds it sold', () => {
    const g = game(1870, 6);
    const road = 'pennsylvania';
    const quote = bondQuote(g, road);
    runOn(g, 0, 'drexel');
    expect(bondQuote(g, road)).toBeLessThan(quote);
  });
});
