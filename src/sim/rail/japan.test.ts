import { describe, expect, it } from 'vitest';
import { BACKGROUND_IDS } from './backgrounds';
import { CONGRESS } from './politics';
import { PLAYER } from './control';
import { electricOf, sitesOf } from './electricRoads';
import { eraOf, stageOf } from './era';
import { JAPANESE_TIMELINE } from './eventsJapan';
import { gaugePlan } from './gaugeBill';
import { historyOf } from './history';
import { AID_MILES, aidOnOffer, aidProblem, askAid, DIVIDEND_AID, MILE_AID, treasuryPays } from './japan';
import { heldBack, keptForState, leaveOdds, leaveProblem, leavesMonth, WANTED_LINES, wantedLine } from './wantedLines';
import { warOf, warScore } from './germanWars';
import { japanGoals, PURCHASE_BOND, purchaseEach, purchaseOdds, purchaseOf } from './japanPurchase';
import { coin } from './money';
import { playableBarons } from './player';
import { newRailGame, railStep, routeProblem, worldOf, type RailGameState } from './railGame';
import { seaBetween } from './rivers';
import { makeSave, readSave } from './saveGame';
import { KANMON } from './scenarios/japaneseWar';
import { JAPANESE_FOUNDINGS, JAPANESE_MERGERS, JAPANESE_OPENINGS } from './scenarios/japaneseCalendar';
import { japan1881 } from './scenarios/japan1881';
import { breathe } from './testYield';

const ID = 'japan-1881';
const game = (pick: Parameters<typeof newRailGame>[2] = { name: 'Oda Nobuo' }) => newRailGame(ID, 5, pick);
const miles = (g: RailGameState, id: string) => (worldOf(g).network.railroads.get(id)?.segments ?? []).reduce((n, s) => n + s.miles, 0);
const run = (g: RailGameState, year: number, month: number) => {
  while (g.year < year || (g.year === year && g.month < month)) g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('Rails of the Rising Sun, 1881', () => {
  it('opens in November 1881 in yen, with ministers and no Diet', () => {
    const g = game();
    expect([g.year, g.month, eraOf(), stageOf(), CONGRESS]).toEqual([1881, 11, ID, 0, 'the Cabinet']);
    expect(coin(100)).toContain('¥');
    expect(g.companies['jp-state']!.crown).toBe('Japan');
    expect(g.companies['jp-nippon']!.guaranteed).toBe(0.08);
    expect(playableBarons(japan1881.barons).map((b) => b.id)).toEqual(['shibusawa', 'iwasaki', 'yasuda', 'fujita', 'matsumoto']);
  });

  it('has a town, a company and a history behind every line, founding and merger, and no line over the sea', () => {
    const { network } = worldOf(game());
    const roads = new Set([...network.railroads.keys(), ...JAPANESE_FOUNDINGS.map((f) => f.id)]);
    for (const [id, from, to] of JAPANESE_OPENINGS) {
      expect(roads.has(id), id).toBe(true);
      expect(network.cities.has(from) && network.cities.has(to), `${from} to ${to}`).toBe(true);
      if (`${id}|${from}|${to}` !== KANMON) expect(seaBetween(network.cities.get(from)!, network.cities.get(to)!), `${from} to ${to}`).toBeNull();
    }
    for (const m of JAPANESE_MERGERS) expect(roads.has(m.buyer) && roads.has(m.target), `${m.buyer}, ${m.target}`).toBe(true);
    for (const id of roads) expect(historyOf(id), id).toBeDefined();
    const sea = (a: string, b: string) => seaBetween(network.cities.get(a)!, network.cities.get(b)!);
    for (const [a, b] of [['jp-aomori', 'jp-hakodate'], ['jp-shimonoseki', 'jp-moji'], ['jp-okayama', 'jp-takamatsu'], ['jp-wakayama', 'jp-tokushima'], ['jp-hiroshima', 'jp-matsuyama']] as const) expect(sea(a, b), `${a} to ${b}`).not.toBeNull();
  });

  it('dates its events inside the scenario, each with one plain piece of news', () => {
    const when = JAPANESE_TIMELINE.map((e) => e.year * 12 + e.month);
    expect(when).toEqual([...when].sort((a, b) => a - b));
    expect(when[0]).toBeGreaterThanOrEqual(1881 * 12 + 11);
    expect(when.at(-1)).toBeLessThanOrEqual(1945 * 12 + 8);
    expect(new Set(JAPANESE_TIMELINE.map((e) => e.id)).size).toBe(JAPANESE_TIMELINE.length);
    const opened = game();
    for (const e of JAPANESE_TIMELINE) {
      const g = structuredClone(opened);
      const news: RailGameState['news'] = [];
      e.run(g, news);
      // One thing told, and on a day when banks shut, what they will pay.
      expect(news.length, e.id).toBe(g.bankBooks?.run?.shut.length ? 2 : 1);
      if (news[1]) expect(news[1].text, e.id).toMatch(/pay|open again/);
      for (const n of news) expect(n.text, e.id).not.toMatch(/[:;—]/);
    }
  });

  it('starts every character, and saves and loads', () => {
    game();
    const ids = [...BACKGROUND_IDS];
    expect(ids).toEqual(expect.arrayContaining(['daimyo', 'edoMerchant', 'cottonMan']));
    for (const background of ids) {
      const g = game({ name: 'Oda Nobuo', background } as never);
      expect(g.cash, background).toBeGreaterThan(0);
      expect(readSave(JSON.parse(JSON.stringify(makeSave(g)))), background).toBeTruthy();
    }
    expect(game({ name: 'Oda Nobuo', background: 'daimyo' } as never).exchange!.held['jp-pension-7']).toBeGreaterThan(0);
    expect(game({ name: 'Oda Nobuo', background: 'cottonMan' } as never).industries).toHaveLength(1);
  });
});

describe('the government\'s help', () => {
  const mine = (year: number) => {
    const g = game();
    const c = g.companies['jp-nippon']!;
    c.controller = PLAYER;
    delete c.guaranteed;
    g.japan!.aid = {};
    g.year = year;
    g.legislatures![CONGRESS]!.mood = 0.9;
    g.projects.push({ id: 'p-test', railroad: 'jp-nippon', owner: PLAYER, from: 'jp-tokyo', to: 'jp-kumagaya', miles: AID_MILES, cost: 1, spent: 0, stage: 'building', monthsLeft: 0 } as never);
    return g;
  };

  it('is a promised dividend at first, nothing in the deflation, and money by the mile after it', () => {
    expect(aidOnOffer(mine(1882))).toBe('dividend');
    expect(aidOnOffer(mine(1886))).toBeNull();
    expect(aidProblem(mine(1886), 'jp-nippon')).toMatch(/Matsukata/);
    expect(aidOnOffer(mine(1888))).toBe('mile');
  });

  it('can be asked for once by a main line', () => {
    const g = mine(1882);
    expect(aidProblem(g, 'jp-nippon')).toBeNull();
    askAid(g, 'jp-nippon', []);
    expect(g.companies['jp-nippon']!.guaranteed).toBe(DIVIDEND_AID);
    expect(aidProblem(g, 'jp-nippon')).toMatch(/already/);
    const later = mine(1888);
    askAid(later, 'jp-nippon', []);
    expect(later.japan!.aid['jp-nippon']!.perMile).toBe(MILE_AID);
    const small = mine(1882);
    small.projects = [];
    expect(aidProblem(small, 'jp-nippon')).toMatch(/main lines/);
  });

  it('pays only on a road with a promise', () => {
    const g = game();
    const c = g.companies['jp-nippon']!;
    const purse = c.treasury;
    expect(treasuryPays(g, 'jp-nippon', 0)).toBe(4);
    expect(c.treasury - purse).toBe(4 * c.shares);
    g.japan!.aid = {};
    expect(treasuryPays(g, 'jp-nippon', 0)).toBe(0);
  });
});

/** A game set down in a later year with the history between caught up, and one road of history yours. */
function later(year: number, month: number, id: string): RailGameState {
  let g = game();
  g.year = year - 1;
  g.month = 12;
  g = run(g, year, month);
  const c = g.companies[id]!;
  c.controller = PLAYER;
  c.shares = 100_000;
  c.stakes = {};
  c.price = 90;
  c.treasury = 3_000_000;
  c.receivership = 0;
  g.holdings[id] = 60_000;
  g.cash = 2_000_000;
  g.notoriety = 0;
  return g;
}
const news = (g: RailGameState) => g.news.map((n) => n.text).join('\n');

describe('the lines of the law of 1892', () => {
  it('keeps the state\'s lines from everyone until the Diet gives leave, and then leaves them alone', () => {
    const before = later(1892, 5, 'jp-kobu');
    expect(keptForState(before, 'jp-kobu', 'jp-hachioji', 'jp-kofu')).toBeNull();
    const g = later(1893, 1, 'jp-kobu');
    expect(keptForState(g, 'jp-kobu', 'jp-hachioji', 'jp-kofu')).toMatch(/Central Line/);
    expect(routeProblem(g, 'jp-kobu', ['jp-hachioji', 'jp-kofu'])).toMatch(/Central Line/);
    // The Sanyo had its charter for the west before the law.
    expect(keptForState(g, 'jp-sanyo', 'jp-onomichi', 'jp-hiroshima')).toBeNull();
    expect(keptForState(g, 'jp-kobu', 'jp-omiya', 'jp-kawagoe')).toBeNull();
    g.legislatures![CONGRESS]!.mood = 1;
    expect(leaveOdds(g, 'chuo')).toBeGreaterThan(0.6);
    let won: RailGameState | undefined;
    for (let seed = 1; seed < 40 && !won; seed++) {
      const t = railStep({ ...structuredClone(g), seed }, { type: 'askLeave', railroad: 'jp-kobu', line: 'chuo' });
      if (t.japan!.leaves?.chuo) won = t;
      else expect(leaveProblem(t, 'jp-kobu', 'chuo')).toMatch(/said no/);
    }
    expect(won).toBeDefined();
    expect(keptForState(won!, 'jp-kobu', 'jp-hachioji', 'jp-kofu')).toBeNull();
    expect(keptForState(won!, 'jp-sobu', 'jp-hachioji', 'jp-kofu')).not.toBeNull();
    const held = JAPANESE_OPENINGS.find((o) => o[1] === 'jp-hachioji' && o[2] === 'jp-kofu')!;
    expect(heldBack(won!, held)).toBe(true);
    // Three years and nothing begun.
    won!.year = 1896;
    leavesMonth(won!, []);
    expect(won!.japan!.leaves!.chuo).toBeUndefined();
    expect(heldBack(won!, held)).toBe(false);
  });

  it('names only towns on the map, and every new line of the state\'s that it covers has a place in it', () => {
    const { network } = worldOf(game());
    for (const l of WANTED_LINES) for (const row of l.towns) for (const c of row) expect(network.cities.has(c), `${l.id} ${c}`).toBe(true);
    for (const o of JAPANESE_OPENINGS) if (o[0] === 'jp-state' && o[4] * 12 + o[5] > 1893 * 12 + 6 && o[2] !== 'jp-kokubu' && o[2] !== 'jp-moji') expect(wantedLine(o[1], o[2]), `${o[1]} to ${o[2]}`).toBeDefined();
  });
});

describe('the wars', () => {
  it('runs the troop trains over a road of yours, pays for them, and remembers', () => {
    let g = later(1894, 7, 'jp-sanyo');
    expect(warOf(g)?.id).toBe('china');
    expect(warScore(g, 'jp-sanyo')).toBeGreaterThan(0.4);
    g = railStep(g, { type: 'warOrder', railroad: 'jp-sanyo', order: 'army' });
    g = run(g, 1894, 9);
    expect(g.news.some((n) => n.pop === 'mobilized')).toBe(true);
    g = run(g, 1894, 10);
    expect(g.japan!.served!.china).toBeDefined();
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g))))).toBeTruthy();
    g = run(g, 1895, 7);
    expect(warOf(g)).toBeUndefined();
  }, 30_000);

  it('opens the minister\'s book for the loan, once in each', () => {
    let g = later(1894, 10, 'jp-sanyo');
    expect(g.news.some((n) => n.pop === 'warLoan')).toBe(true);
    const mood = g.legislatures![CONGRESS]!.mood;
    const cash = g.cash;
    g = railStep(g, { type: 'warLoan', face: 100_000 });
    expect(g.cash).toBe(cash - 100_000);
    expect(g.exchange!.held['jp-war-1894']).toBe(100);
    expect(g.legislatures![CONGRESS]!.mood).toBeGreaterThan(mood);
    expect(railStep(g, { type: 'warLoan', face: 100_000 })).toBe(g);
  });

  it('puts the yen on gold in October 1897', () => {
    const g = later(1897, 11, 'jp-sanyo');
    expect(g.federal!.passed).toContain('resumption');
  });
});

describe('the purchase of 1906', () => {
  it('lists the roads in January, and takes one of yours for bonds if you let it', () => {
    let g = later(1906, 1, 'jp-kobu');
    // The list is drawn up at the end of the month, with yours on it.
    delete g.japan!.purchase;
    g.news = [];
    g = run(g, 1906, 2);
    expect(g.news.some((n) => n.pop === 'stateOffer' && n.railroad === 'jp-kobu')).toBe(true);
    expect(purchaseOf(g)!.bill).toBeDefined();
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g))))).toBeTruthy();
    const each = purchaseEach(g, 'jp-kobu');
    expect(each).toBeGreaterThan(0);
    g = run(g, 1906, 4);
    expect(purchaseOf(g)!.roads['jp-kobu']!.fate).toBe('bought');
    expect(purchaseOf(g)!.roads['jp-tobu']!.fate).toBe('peers');
    g = run(g, 1906, 11);
    expect(g.companies['jp-kobu']!.crown).toBe('Japan');
    expect(g.holdings['jp-kobu']).toBeUndefined();
    expect(g.exchange!.held[PURCHASE_BOND]).toBeGreaterThan(0);
    expect(purchaseOf(g)!.sold.find((x) => x.id === 'jp-kobu')?.mine).toBe(true);
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g))))).toBeTruthy();
  }, 60_000);

  it('leaves your roads out when you have turned the Diet against it, and buys the rest all the same', () => {
    let g = later(1906, 1, 'jp-kobu');
    delete g.japan!.purchase;
    g = run(g, 1906, 2);
    const at = purchaseOf(g)!.bill!.support;
    const pushed = railStep(g, { type: 'purchaseBill', move: 'press', side: -1 });
    expect(purchaseOf(pushed)!.bill!.support).toBeLessThan(at);
    g = pushed;
    g.japan!.purchase!.bill!.support = -0.2;
    g = run(g, 1906, 4);
    expect(purchaseOf(g)!.roads['jp-kobu']!.fate).toBe('yours');
    expect(purchaseOf(g)!.roads['jp-nippon']!.fate).toBe('bought');
    expect(g.news.some((n) => n.pop === 'leftOut') || /not in the act/.test(news(g))).toBe(true);
    expect(japanGoals(g)[0]!.value).toMatch(/^Yes/);
  }, 60_000);

  it('hears a plea for a short line sooner than for a trunk', () => {
    const g = later(1906, 2, 'jp-kobu');
    expect(purchaseOdds(g, 'jp-kobu', 'local')).toBeGreaterThan(purchaseOdds(g, 'jp-nippon', 'local'));
    const t = railStep(g, { type: 'purchasePlea', railroad: 'jp-kobu', plea: 'more' });
    expect(purchaseOf(t)!.roads['jp-kobu']!.asked).toBeDefined();
    expect(railStep(t, { type: 'purchasePlea', railroad: 'jp-kobu', plea: 'more' })).toBe(t);
  });
});

describe('from 1881 to August 1945', () => {
  it('builds history\'s lines, sells the Hokkaido coal road, opens the Diet, sells the seventeen roads to the state, runs its cars on wires, goes through the war and is summed up', async () => {
    // A year at a time, so that the test runner can get a word in.
    const on = async (s: RailGameState, year: number, month: number) => {
      while (s.year < year) {
        s = run(s, s.year + 1, 1);
        await breathe();
      }
      return run(s, year, month);
    };
    let g = await on(game(), 1885, 3);
    expect(miles(g, 'jp-nippon')).toBeGreaterThan(60);
    expect(g.companies['jp-hankai']).toBeDefined();
    expect(g.market).toBeLessThan(1);
    g = await on(g, 1889, 12);
    expect(miles(g, 'jp-state')).toBeGreaterThan(450);
    expect(g.companies['jp-horonai']?.crown).toBeUndefined();
    g = await on(g, 1890, 12);
    expect([CONGRESS, stageOf(), g.japan!.diet]).toEqual(['the Diet', 1, true]);
    expect(g.legislatures!['the Cabinet']).toBeUndefined();
    const back = readSave(JSON.parse(JSON.stringify(makeSave(g))))!;
    expect(back).toBeTruthy();
    g = await on(g, 1899, 1);
    expect(miles(g, 'jp-state')).toBeGreaterThan(650);
    expect(g.companies['jp-chikuho']).toBeUndefined();
    g = await on(g, 1907, 12);
    for (const id of ['jp-nippon', 'jp-sanyo', 'jp-kyushu', 'jp-kansai', 'jp-horonai']) expect(g.companies[id]!.crown, id).toBe('Japan');
    expect(g.companies['jp-tobu']!.crown).toBeUndefined();
    expect(electricOf(g, 'jp-hanshin')!.wired).toBeGreaterThan(15);
    g = await on(g, 1915, 1);
    expect(g.companies['jp-tojo']).toBeDefined();
    expect(sitesOf(g, 'jp-minoo').map((s) => [s.kind, !!s.opera])).toEqual([['houses', false], ['resort', true], ['ground', false]]);
    expect(electricOf(g, 'jp-minoo')!.lift).toBeGreaterThan(0);
    expect(gaugePlan(g)).toMatchObject({ went: { first: 'lost' } });
    g = await on(g, 1931, 10);
    expect(g.finished).toBeFalsy();
    expect(g.japan!.after).toBeGreaterThan(0);
    expect(worldOf(g).network.railroads.get('jp-minoo')!.short).toBe('Hankyu');
    for (const id of ['jp-minoo', 'jp-keisei', 'jp-daiki', 'jp-aichi', 'jp-musashino', 'jp-meguro', 'jp-hyogo', 'jp-odakyu', 'jp-toyoko', 'jp-hanwa', 'jp-sangu-express', 'jp-shonan']) expect(miles(g, id), id).toBeGreaterThan(0);
    // The neighbors keep to their own districts, as they did.
    for (const id of ['jp-hanshin', 'jp-minoo', 'jp-keihan']) expect(miles(g, id), id).toBeLessThan(90);
    for (const id of ['jp-tojo', 'jp-kobe-himeji', 'jp-keishin', 'jp-shin-keihan']) expect(g.companies[id], id).toBeUndefined();
    expect(worldOf(g).network.railroads.get('jp-keio')!.short).toBe('Keio');
    g = await on(g, 1943, 1);
    expect(miles(g, 'jp-sanshin')).toBeGreaterThan(70);
    for (const id of ['jp-toyoko', 'jp-keihin', 'jp-odakyu', 'jp-shonan', 'jp-sangu-express']) expect(g.companies[id], id).toBeUndefined();
    const called = (id: string) => worldOf(g).network.railroads.get(id)!.short;
    expect(['jp-meguro', 'jp-daiki', 'jp-aichi'].map(called)).toEqual(['Tokyu', 'Kansai Express', 'Meitetsu']);
    g = await on(g, 1945, 1);
    expect(['jp-daiki', 'jp-minoo'].map(called)).toEqual(['Kintetsu', 'Keihanshin']);
    for (const id of ['jp-sanshin', 'jp-ina-electric', 'jp-miyagi', 'jp-hanwa', 'jp-chugoku']) expect(g.companies[id]?.crown ?? 'Japan', id).toBe('Japan');
    while (!g.finished && g.year < 1947) g = railStep(g, { type: 'endTurn' });
    expect(g.finished).toBeTruthy();
    expect([g.year, g.month]).toEqual([1945, 8]);
    expect(g.news.some((n) => n.pop === 'surrender')).toBe(true);
    for (const [id, c] of Object.entries(g.companies)) expect(Number.isFinite(c.price) && Number.isFinite(c.treasury), id).toBe(true);
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g))))).toBeTruthy();
  }, 420_000);
});
