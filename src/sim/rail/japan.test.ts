import { describe, expect, it } from 'vitest';
import { BACKGROUND_IDS } from './backgrounds';
import { CONGRESS } from './politics';
import { PLAYER } from './control';
import { eraOf, stageOf } from './era';
import { JAPANESE_TIMELINE } from './eventsJapan';
import { historyOf } from './history';
import { AID_MILES, aidOnOffer, aidProblem, askAid, DIVIDEND_AID, MILE_AID, treasuryPays } from './japan';
import { coin } from './money';
import { playableBarons } from './player';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { seaBetween } from './rivers';
import { makeSave, readSave } from './saveGame';
import { JAPANESE_FOUNDINGS, JAPANESE_MERGERS, JAPANESE_OPENINGS } from './scenarios/japaneseCalendar';
import { japan1881 } from './scenarios/japan1881';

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
      expect(seaBetween(network.cities.get(from)!, network.cities.get(to)!), `${from} to ${to}`).toBeNull();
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
    expect(when.at(-1)).toBeLessThanOrEqual(1892 * 12 + 12);
    expect(new Set(JAPANESE_TIMELINE.map((e) => e.id)).size).toBe(JAPANESE_TIMELINE.length);
    for (const e of JAPANESE_TIMELINE) {
      const news: RailGameState['news'] = [];
      e.run(game(), news);
      expect(news.length, e.id).toBe(1);
      expect(news[0]!.text, e.id).not.toMatch(/[:;—]/);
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

describe('from 1881 to the end of 1892', () => {
  it('builds history\'s lines, sells the Hokkaido coal road, opens the Diet and is summed up', () => {
    let g = run(game(), 1885, 3);
    expect(miles(g, 'jp-nippon')).toBeGreaterThan(60);
    expect(g.companies['jp-hankai']).toBeDefined();
    expect(g.market).toBeLessThan(1);
    g = run(g, 1889, 12);
    expect(miles(g, 'jp-state')).toBeGreaterThan(450);
    expect(g.companies['jp-horonai']?.crown).toBeUndefined();
    g = run(g, 1890, 12);
    expect([CONGRESS, stageOf(), g.japan!.diet]).toEqual(['the Diet', 1, true]);
    expect(g.legislatures!['the Cabinet']).toBeUndefined();
    const back = readSave(JSON.parse(JSON.stringify(makeSave(g))))!;
    expect(back).toBeTruthy();
    while (!g.finished && g.year < 1894) g = railStep(g, { type: 'endTurn' });
    expect(g.finished).toBeTruthy();
    expect([g.year, g.month]).toEqual([1892, 12]);
  }, 60_000);
});
