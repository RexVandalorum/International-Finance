import { describe, expect, it } from 'vitest';
import { assetsOf, booksOf, housesMonth, houseShut, leftIn, lendersTo, openHouses, ownPart, runAbroad, runOn, scarcePremium, standing, yoursWith } from './bankBooks';
import { bankHouse, housesHere } from './bankHouses';
import { BROKERS, houseOpen } from './broker';
import { PLAYER } from './control';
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

  it('are kept on the trunk lines only, and other maps are as they were', () => {
    for (const id of ['granger-1869', 'railway-mania-1844', 'south-1865']) {
      let g: RailGameState;
      try { g = newRailGame(id, 2); } catch { continue; }
      expect(housesHere(g)).toBe(false);
      g = railStep(g, { type: 'endTurn' });
      expect(g.bankBooks).toBeUndefined();
      expect(houseShut(g, 'cooke')).toBeUndefined();
      expect(scarcePremium(g)).toBe(0);
    }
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
  it('takes Jay Cooke if he is in too deep, and passes him by if he is not', () => {
    const deep = game(1873, 9);
    sink(deep, 'cooke', 1);
    const news: RailNews[] = [];
    autumn1873(deep, news);
    expect(book(deep, 'cooke').shut).toBeDefined();
    expect(news[0]!.text).toMatch(/Jay Cooke and Company closes its doors/);
    expect(news[0]!.pop).toBe('panic');

    const light = game(1873, 9);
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

  it('is not the same in every game', () => {
    const counts = new Set<number>();
    let cooke = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const g = game(1873, 9, seed);
      autumn1873(g, []);
      counts.add(Object.values(g.bankBooks!.houses).filter((b) => b.shut?.at === 1873 * 12 + 8).length);
      if (book(g, 'cooke').shut) cooke++;
    }
    expect(counts.size).toBeGreaterThan(2);
    expect(cooke).toBeGreaterThan(6);
    expect(cooke).toBeLessThan(24);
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
