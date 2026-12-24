import { beforeAll, describe, expect, it } from 'vitest';
import { ABROAD, abroadBuyAt, abroadHeld, abroadMost, abroadPays, abroadProblem, abroadQuote, abroadWorth, BANK_POINTS, termsOdds, TERMS } from './abroad';
import { canalBeaten, canalLean, canalLeaves, canalPassed, CANAL_LEAVES } from './canalBill';
import { PLAYER } from './control';
import { exploits } from './ending';
import { germanyMonth } from './germany';
import { REICHSTAG } from './germanPolitics';
import { depositVotes, houseDiscount, houseFee, houseOfRoad, houseProblem, HOUSES, PATIENCE } from './greatBanks';
import { estimateYear, foundProblem, foundWorks, worksOf, type Works } from './industry';
import { FIRST_CLAIM, LIGHT_AT_ONCE, lightAid, lightLines, lightProblem, lightQuote, lightSale, lightTrade, lightWorth } from './lightRailways';
import { houseOf, partiesMonth } from './parties';
import { inPrivateAge, lastMonth, privateAgeMonth, ventureWorth, yearbook, yearbookLine } from './privateAge';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { rivalsMonth } from './rivals';
import { readSave, stringifySave } from './saveGame';
import { callNow, cartelTerms, CARTELS, FIRST_QUOTA, LATE_QUOTA, leavesAt, membership, moreQuotaOdds, quotaOffered, yearly } from './syndicate';
import { SETTLED } from './theSale';
import { worthSnap } from './worthBook';
import { Rng } from '../rng';

const month = (g: RailGameState, year: number, m: number): RailNews[] => {
  Object.assign(g, { year, month: m });
  const news: RailNews[] = [];
  germanyMonth(g, news);
  privateAgeMonth(g, news);
  return news;
};
/** Runs the months from the one the game is in up to another. */
const until = (g: RailGameState, year: number, m: number): RailNews[] => {
  const news: RailNews[] = [];
  while (g.year * 12 + g.month < year * 12 + m) news.push(...month(g, g.month === 12 ? g.year + 1 : g.year, g.month === 12 ? 1 : g.month + 1));
  return news;
};

// Track of history up to 1890, with the purchase beaten: the roads the state had by then are private still.
let laid: RailGameState;
beforeAll(() => {
  laid = newRailGame('germany-1844', 5, { name: 'Karl Weber' });
  for (const y of [1868, 1874, 1879]) month(laid, y, 1);
  month(laid, 1879, 6);
  laid.germany!.sale!.miles = 1;
  Object.assign(laid, { year: 1889, month: 12, cash: 50_000_000, notoriety: 10, economy: 1, market: 1 });
}, 60_000);
const start = (): RailGameState => structuredClone(laid);
const STETTIN = 'berlin-stettin';
const lead = (g: RailGameState, id: string) => { g.companies[id]!.controller = PLAYER; g.holdings[id] = Math.round(g.companies[id]!.shares * 0.3); };
const pit = (g: RailGameState, city = 'essen'): Works => {
  expect(foundWorks(g, worldOf(g).network, 'colliery', city, `Pit ${city}`)).toBe(true);
  const w = worksOf(g).at(-1)!;
  w.building = 0;
  return w;
};
const mill = (g: RailGameState): Works => {
  const { network } = worldOf(g);
  const city = [...network.cities.keys()].find((c) => !foundProblem(g, network, 'rollingmill', c))!;
  expect(foundWorks(g, network, 'rollingmill', city, 'Mill')).toBe(true);
  const w = worksOf(g).at(-1)!;
  w.building = 0;
  return w;
};

describe('The two endings', () => {
  it('ends in December 1889 where the state has won, and in August 1914 where it has not', () => {
    const g = start();
    expect(g.year * 12 + g.month - 1).toBe(SETTLED);
    expect(lastMonth(g)).toBe(false);
    g.germany!.sale!.miles = 1_000_000;
    expect(lastMonth(g)).toBe(true);
    // To play on is to play to the war.
    g.continued = true;
    expect(lastMonth(g)).toBe(false);
    for (const played of [true, false]) {
      const w = start();
      if (played) w.continued = true;
      Object.assign(w, { year: 1914, month: 7 });
      expect(lastMonth(w)).toBe(false);
      w.month = 8;
      expect(lastMonth(w)).toBe(true);
    }
  });

  it('gives the railroads to the army in August 1914, and says where your fortune stands', () => {
    const g = start();
    lead(g, STETTIN);
    expect(inPrivateAge(g)).toBe(false);
    const news = month(g, 1914, 8);
    expect(inPrivateAge(g)).toBe(true);
    expect(news.filter((n) => /^War\./.test(n.text))).toHaveLength(1);
    expect(news.find((n) => /^War\./.test(n.text))!.text).toMatch(/Your own men/);
    expect(month(g, 1914, 8).some((n) => /^War\./.test(n.text))).toBe(false);
    // The books are in thalers, and the yearbook in marks.
    g.cash += 90_000_000 - railNetWorth(g);
    expect(yearbook(g)).toMatchObject({ place: 1, above: 'Bertha Krupp' });
    expect(yearbookLine(g)).toBe('Second, after Bertha Krupp and before Prince Henckel von Donnersmarck');
    expect(exploits(g).some((e) => /Yearbook/.test(e.label))).toBe(true);
    g.cash += 1_000_000 - railNetWorth(g);
    expect(yearbookLine(g)).toMatch(/^Listed/);
  });

  it('finds money for a baron that an older saved game has never heard of', () => {
    const g = start();
    Object.assign(g, { year: 1890, month: 1 });
    delete g.baronCash.thyssen;
    delete g.baronCash.stinnes;
    rivalsMonth(g, new Rng(1), [], () => 0);
    expect(g.baronCash.thyssen).toBeGreaterThan(1_000_000);
    // Stinnes is still at school.
    expect(g.baronCash.stinnes).toBeUndefined();
  });

  it('seats the chamber and the Reichstag by the elections of the time', () => {
    const g = start();
    Object.assign(g, { year: 1914, month: 1 });
    partiesMonth(g, []);
    // One voter in three is a Social Democrat in the last Reichstag before the war, and there are next to none in the chamber.
    const reichstag = houseOf(g, REICHSTAG)!.seats;
    expect(reichstag.dSD).toBeGreaterThan(80);
    expect(Object.values(reichstag).reduce((a, b) => a + b, 0)).toBe(397);
    expect(houseOf(g, 'Prussia')!.seats.dSD ?? 0).toBeLessThan(15);
    expect(canalLean(g)).toBeLessThan(0.35);
  });
});

describe('The syndicates', () => {
  it('asks your pits on the Ruhr in 1893, and holds each to its quota', () => {
    const g = start();
    const w = pit(g);
    until(g, 1893, 1);
    expect(membership(g, w)).toBeNull();
    const news = month(g, 1893, 2);
    expect(news.find((n) => n.pop === 'syndicate')).toMatchObject({ works: w.id });
    expect(quotaOffered(g, w)).toBe(Math.round(yearly(w) * FIRST_QUOTA));
    const out = cartelTerms(g)!.get(w.id)!;
    expect(out.tons).toBeUndefined();
    const inside = railStep(g, { type: 'cartel', id: w.id, answer: 'join' });
    const m = membership(inside, worksOf(inside)[0]!)!;
    expect(m.member!.quota).toBe(quotaOffered(g, w));
    const terms = cartelTerms(inside)!.get(w.id)!;
    expect(terms.price).toBeGreaterThan(out.price);
    expect(terms.tons).toBeCloseTo((m.member!.quota * m.cartel.call) / 12);
    // In a slump the office asks for less and holds the price.
    inside.economy = 0.85;
    expect(callNow(inside)).toBeLessThan(m.cartel.call);
    expect(cartelTerms(inside)!.get(w.id)!.price).toBeGreaterThan(terms.price);
    // Nobody leaves before the contract runs out.
    expect(railStep(inside, { type: 'cartel', id: w.id, answer: 'leave' })).toBe(inside);
    expect(leavesAt(inside, 'coal')).toBe(1904 * 12);
    Object.assign(inside, { year: 1904, month: 1 });
    expect(membership(railStep(inside, { type: 'cartel', id: w.id, answer: 'leave' }), w)!.member).toBeUndefined();
    // A new pit is reckoned at the office's price, and with what it would be allowed.
    const before = estimateYear(start(), worldOf(g), 'colliery', 'bochum');
    const after = estimateYear(g, worldOf(g), 'colliery', 'bochum');
    expect(before.cartel).toBeUndefined();
    expect(after.cartel).toBe('coal');
    expect(after.tons).toBeLessThan(before.tons);
    expect(after.price).toBeGreaterThan(before.price);
  });

  it('gives a late comer less, and hears a works on its quota once a year', () => {
    const g = start();
    const w = pit(g);
    until(g, 1896, 5);
    expect(quotaOffered(g, w)).toBe(Math.round(yearly(w) * LATE_QUOTA));
    let s = railStep(g, { type: 'cartel', id: w.id, answer: 'join' });
    expect(moreQuotaOdds(s, worksOf(s)[0]!)).toBeGreaterThan(0.05);
    s = railStep(s, { type: 'cartel', id: w.id, answer: 'more' });
    expect(membership(s, w)!.member!.asked).toBe(1896);
    expect(railStep(s, { type: 'cartel', id: w.id, answer: 'more' })).toBe(s);
  });

  it('leaves pits elsewhere alone, and takes the rolling mills in 1904', () => {
    const g = start();
    const far = pit(g, 'kattowitz');
    const m = mill(g);
    until(g, 1893, 3);
    expect(membership(g, far)).toBeNull();
    expect(membership(g, m)).toBeNull();
    const news = until(g, 1904, 3);
    expect(news.some((n) => n.pop === 'syndicate' && n.works === m.id)).toBe(true);
    expect(membership(g, m)!.id).toBe('steel');
    expect(CARTELS.steel.renews).toHaveLength(2);
  });
});

describe('Light railways', () => {
  it('waits for the law of 1892, and builds with the public\'s money in it', () => {
    const g = start();
    Object.assign(g, { year: 1892, month: 9 });
    expect(lightProblem(g, 'stettin')).toMatch(/no law/);
    g.month = 10;
    expect(lightProblem(g, 'stettin')).toBeNull();
    expect(lightProblem(g, 'munich')).toMatch(/Prussian/);
    const q = lightQuote(g, 'stettin', 16, 'standard');
    expect(q.cost).toBe(q.aid + q.yours);
    const s = railStep(g, { type: 'buildLight', city: 'stettin', miles: 16, gauge: 'standard' });
    expect(s.cash).toBe(g.cash - q.yours);
    expect(railStep(s, { type: 'buildLight', city: 'stettin', miles: 8, gauge: 'narrow' })).toBe(s);
    expect(lightWorth(s)).toBe(q.yours);
    // The state's own fund, from 1895.
    const before = lightAid(g).part;
    Object.assign(g, { year: 1895, month: 4 });
    expect(lightAid(g).part).toBeGreaterThan(before);
  });

  it('opens, pays its first four percent to you, and brings the main line trade in proportion to its cost', () => {
    const g = start();
    Object.assign(g, { year: 1893, month: 1 });
    const s = railStep(g, { type: 'buildLight', city: 'stettin', miles: 16, gauge: 'standard' });
    const l = lightLines(s)[0]!;
    const { network } = worldOf(s);
    s.companies[STETTIN]!.accounts = [1, 2].map((half) => ({ year: 1892, half: half as 1 | 2, gross: 1_000_000, expenses: 0, interest: 0, net: 0, earningsPerShare: 0, dividend: 0 }));
    expect(lightTrade(s, network, STETTIN)).toBe(1);
    const news = until(s, 1893, 1 + l.building);
    expect(news.some((n) => /opens with a band/.test(n.text))).toBe(true);
    const young = lightTrade(s, network, STETTIN);
    expect(young).toBeGreaterThan(1);
    until(s, 1897, 12);
    expect(lightTrade(s, network, STETTIN)).toBeGreaterThan(young);
    // It is a feeder, and not a fortune: less in a year than a fifth of its cost.
    expect((lightTrade(s, network, STETTIN) - 1) * 2_000_000).toBeLessThan(l.cost * 0.2);
    const year = lightLines(s)[0]!.last! * 12;
    expect(year / l.yours).toBeGreaterThan(FIRST_CLAIM * 0.7);
    expect(year / l.yours).toBeLessThan(0.09);
    const cash = s.cash;
    const sold = railStep(s, { type: 'sellLight', id: l.id });
    expect(sold.cash).toBe(cash + lightSale(lightLines(s)[0]!));
    expect(lightLines(sold)).toHaveLength(0);
  });

  it('builds no more than three at once', () => {
    let g = start();
    Object.assign(g, { year: 1893, month: 1 });
    const towns = [...worldOf(g).network.cities.keys()].filter((c) => lightProblem(g, c) === null);
    expect(towns.length).toBeGreaterThan(20);
    for (const city of towns.slice(0, LIGHT_AT_ONCE)) g = railStep(g, { type: 'buildLight', city, miles: 8, gauge: 'narrow' });
    expect(lightLines(g)).toHaveLength(LIGHT_AT_ONCE);
    expect(lightProblem(g, towns[LIGHT_AT_ONCE]!)).toMatch(/building already/);
  });
});

describe('Railroads abroad', () => {
  it('brings the Anatolian out in January 1890, pays its dividends, and sells at the Exchange\'s price', () => {
    const g = start();
    expect(abroadProblem(g, 'anatolian', 100_000)).toMatch(/not been brought out/);
    expect(month(g, 1890, 1).some((n) => n.pop === 'abroad' && n.abroad === 'anatolian')).toBe(true);
    const s = railStep(g, { type: 'tradeAbroad', id: 'anatolian', face: 200_000 });
    expect(s.cash).toBe(g.cash - 200_000 * ABROAD.anatolian.issue / 100);
    expect(abroadHeld(s, 'anatolian')).toBe(200_000);
    expect(ventureWorth(s)).toBe(abroadWorth(s));
    const cash = s.cash;
    month(s, 1890, 7);
    expect(s.cash).toBe(cash + 200_000 * abroadPays(s, 'anatolian') / 200);
    expect(railStep(s, { type: 'tradeAbroad', id: 'anatolian', face: -210_000 })).toBe(s);
    expect(abroadHeld(railStep(s, { type: 'tradeAbroad', id: 'anatolian', face: -200_000 }), 'anatolian')).toBe(0);
    expect(railStep(s, { type: 'tradeAbroad', id: 'anatolian', face: abroadMost(s, 'anatolian') })).toBe(s);
  });

  it('puts the Sultan\'s terms to a man with a voice, and signs for one who says nothing', () => {
    const quiet = start();
    month(quiet, 1890, 1);
    expect(until(quiet, 1893, 3).some((n) => n.pop === 'sultan')).toBe(false);
    const g = start();
    month(g, 1890, 1);
    const s = railStep(g, { type: 'tradeAbroad', id: 'anatolian', face: 200_000 });
    expect(until(s, 1893, 2).some((n) => n.pop === 'sultan')).toBe(true);
    expect(termsOdds(s, 'gift')).toBeGreaterThan(termsOdds(s, 'press'));
    const pressed = railStep(s, { type: 'concession', answer: 'press' });
    expect([TERMS.won, TERMS.lost]).toContain(pressed.germany!.abroad!.won.anatolian);
    until(s, 1893, 6);
    expect(s.germany!.abroad!.open).toBeUndefined();
    expect(s.germany!.abroad!.won.anatolian).toBe(TERMS.take);
  });

  it('sells the Venezuelan for much less than it was brought out at', () => {
    const g = start();
    Object.assign(g, { year: 1899, month: 11 });
    expect(abroadQuote(g, 'venezuela')).toBeLessThan(40);
    expect(abroadPays(g, 'venezuela')).toBe(0);
  });
});

describe('The great banks', () => {
  const banked = () => {
    const g = start();
    lead(g, STETTIN);
    Object.assign(g, { year: 1890, month: 2 });
    g.companies[STETTIN]!.accounts = [{ year: 1889, half: 2, gross: 1e6, expenses: 5e5, interest: 0, net: 5e5, earningsPerShare: 3, dividend: 3 }];
    return g;
  };

  it('takes a fee and lends for less, with its customers\' votes on your side', () => {
    const g = banked();
    expect(houseProblem(g, STETTIN, 'deutsche')).toBeNull();
    const s = railStep(g, { type: 'houseBank', railroad: STETTIN, bank: 'deutsche' });
    expect(houseOfRoad(s, STETTIN)!.id).toBe('deutsche');
    expect(houseDiscount(s, STETTIN)).toBe(HOUSES.deutsche.rate);
    expect(depositVotes(s, STETTIN)).toEqual({ part: HOUSES.deutsche.votes, friendly: true });
    const till = s.companies[STETTIN]!.treasury;
    const news: RailNews[] = [];
    s.month = 3;
    privateAgeMonth(s, news);
    expect(s.companies[STETTIN]!.treasury).toBe(till - Math.round(houseFee(s, STETTIN, 'deutsche') / 12));
    // It leads the Anatolian, and has shares to spare for its friends.
    expect(abroadBuyAt(s, 'anatolian')).toBe(ABROAD.anatolian.issue - BANK_POINTS);
    // Another house will not look at the road for two years.
    const left = railStep(s, { type: 'houseBank', railroad: STETTIN, bank: null });
    expect(houseOfRoad(left, STETTIN)).toBeUndefined();
    expect(houseProblem(left, STETTIN, 'dresdner')).toMatch(/No bank will take it up before/);
  });

  it('gives up a road that pays nothing, and votes against you', () => {
    const g = railStep(banked(), { type: 'houseBank', railroad: STETTIN, bank: 'deutsche' });
    g.companies[STETTIN]!.accounts.at(-1)!.dividend = 0;
    const news = until(g, 1890 + Math.ceil(PATIENCE / 2) + 1, 1);
    expect(news.some((n) => n.pop === 'bankLeaves' && n.railroad === STETTIN)).toBe(true);
    const h = railStep(banked(), { type: 'houseBank', railroad: STETTIN, bank: 'handels' });
    h.notoriety = 80;
    month(h, 1890, 3);
    expect(depositVotes(h, STETTIN)).toEqual({ part: HOUSES.handels.votes, friendly: false });
  });
});

describe('The canal', () => {
  it('takes coal and grain from a road that runs beside it, once boats run', () => {
    const g = start();
    Object.assign(g, { year: 1899, month: 8 });
    const news: RailNews[] = [];
    canalBeaten(g, news);
    expect(news[0]!.text).toMatch(/dismissed by telegram/);
    canalPassed(g, news);
    expect(g.germany!.canal).toEqual({ kind: 'whole', opens: 1906 * 12 + 7 });
    const { network } = worldOf(g);
    expect(canalLeaves(g, network, 'cologne-minden')).toBeNull();
    Object.assign(g, { year: 1909, month: 1 });
    expect(canalLeaves(g, network, 'cologne-minden')).toEqual({ coal: expect.closeTo(CANAL_LEAVES.coal), grain: expect.closeTo(CANAL_LEAVES.grain) });
    expect(canalLeaves(g, network, 'upper-silesian')).toBeNull();
  });
});

describe('The books', () => {
  it('counts every part of the new age in your net worth, and the save keeps it', () => {
    let g = start();
    lead(g, STETTIN);
    const w = pit(g);
    until(g, 1893, 2);
    g = railStep(g, { type: 'cartel', id: w.id, answer: 'join' });
    g = railStep(g, { type: 'buildLight', city: 'stettin', miles: 8, gauge: 'narrow' });
    g = railStep(g, { type: 'tradeAbroad', id: 'anatolian', face: 150_000 });
    g = railStep(g, { type: 'houseBank', railroad: STETTIN, bank: 'dresdner' });
    const snap = worthSnap(g);
    expect(snap.parts.light).toBe(lightWorth(g));
    expect(snap.parts.abroad).toBeCloseTo(abroadWorth(g));
    expect(Object.values(snap.parts).reduce((a, b) => a + b, 0)).toBeCloseTo(railNetWorth(g), 0);
    const kept = readSave(JSON.parse(stringifySave(g))) as RailGameState;
    expect(kept.germany).toEqual(g.germany);
    expect(kept.germany!.cartels!.coal!.members[w.id]).toBeDefined();
  });
});
