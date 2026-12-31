import { afterEach, describe, expect, it } from 'vitest';
import { BANKS } from '../banks';
import { houseMarket } from '../bankHouses';
import { BROKERS } from '../broker';
import { familyName, isWorldMap, worldExchange } from '../era';
import { instrumentsOf } from '../exchange';
import { endTurn } from '../month';
import { coin, localSums, setCurrency } from '../money';
import { officerIdentity, officerName } from '../officerNames';
import { enterScenario, newRailGame, RAIL_SCENARIOS } from '../railGame';
import { validateGame } from '../saveGame';
import { WORLD_MAPS } from '.';

// The five maps of the wider world each have their own money, market, banks and men.

const WORLD = WORLD_MAPS.filter((m) => isWorldMap(m.id)).map((m) => m.id);

afterEach(() => setCurrency(undefined));

describe('money of the wider world', () => {
  it('writes each map in its own coin, from books kept in dollars', () => {
    const want: Record<string, string> = { 'world-south-america': '£2,055', 'world-europe': '51,800 francs', 'world-russia': '15,000 rubles', 'world-india': 'Rs 25,000', 'world-china': 'Tls 15,000' };
    for (const id of WORLD) {
      enterScenario(id);
      expect(coin(10_000), id).toBe(want[id]);
    }
  });

  it('turns the dollar sums of old texts into the coin of the map', () => {
    enterScenario('world-europe');
    expect(localSums('It cost $2 million and $400.')).toBe('It cost 10.4 million francs and 2,072 francs.');
  });
});

describe.each(WORLD)('the market of %s', (id) => {
  it('has an exchange, brokers, lenders and banking houses of its own', () => {
    const state = { scenarioId: id };
    const listed = instrumentsOf(state);
    expect(listed.length).toBeGreaterThan(5);
    expect(listed.some((i) => /New York|Wall Street|Chicago/.test(i.name))).toBe(false);
    expect(Object.values(BROKERS).filter((b) => b.scenario === id).length).toBeGreaterThanOrEqual(3);
    expect(BANKS.filter((b) => b.scenario === id).length).toBeGreaterThanOrEqual(4);
    expect(houseMarket(id).houses.length).toBeGreaterThan(4);
    expect(worldExchange(id)).toBeDefined();
  });

  it('has men of its own history at the start', () => {
    const scenario = RAIL_SCENARIOS.find((s) => s.id === id)!;
    expect(scenario.barons.length).toBeGreaterThanOrEqual(5);
    const roads = new Set(scenario.railroads.map((r) => r.id));
    for (const r of scenario.railroads) if (r.baron) expect(scenario.barons.some((b) => b.id === r.baron), r.id).toBe(true);
    for (const b of scenario.barons) for (const [road] of b.aims?.plans ?? []) expect(roads.has(road), `${b.id} ${road}`).toBe(true);
  });
});

it('names men of the country, family first in China', () => {
  enterScenario('world-china');
  const names = Array.from({ length: 12 }, (_, i) => officerName('world-china', 'test', i, 1910));
  const chinese = names.filter((n) => /-/.test(n));
  expect(chinese.length).toBeGreaterThan(6);
  for (const n of chinese) expect(familyName(n)).toBe(n.split(' ')[0]);
  const indian = Array.from({ length: 12 }, (_, i) => officerIdentity('world-india', 'test', i, 1890).origin);
  expect(indian.filter((o) => o === 'indian' || o === 'parsi' || o === 'indianMuslim').length).toBeGreaterThan(6);
});

describe.each(WORLD)('a sandbox game on %s', (id) => {
  it('plays four years with its own barons and words', { timeout: 120_000 }, () => {
    let state = newRailGame(id, 3, { sandbox: { rivals: 8, history: true } });
    for (let i = 0; i < 48; i++) state = endTurn(state);
    expect(() => validateGame(JSON.parse(JSON.stringify(state)))).not.toThrow();
    const text = state.news.map((n) => n.text).join('\n');
    expect(text).not.toMatch(/Wall Street|\$\d/);
  });
});

it('gives an old world-map save the banking houses of its own map', async () => {
  const { readSave, makeSave } = await import('../saveGame');
  const { booksOf } = await import('../bankBooks');
  const state = newRailGame('world-india', 2);
  const books = structuredClone(booksOf(state));
  const old = structuredClone(state);
  old.bankBooks = { ...books, houses: Object.fromEntries(Object.entries(books.houses).map(([k, v]) => [`trunk-${k}`, v])) };
  const back = readSave(JSON.parse(JSON.stringify(makeSave(old))));
  expect(back.bankBooks).toBeUndefined();
  expect(Object.keys(booksOf(back).houses)).toEqual(Object.keys(books.houses));
});
