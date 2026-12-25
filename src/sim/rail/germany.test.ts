import { describe, expect, it } from 'vitest';
import { BACKGROUND_IDS, lobbyBackground } from './backgrounds';
import { CROWN, PLAYER, publicShares } from './control';
import { takeForCrown } from './crown';
import { eraOf } from './era';
import { GERMAN_TIMELINE } from './eventsGermany';
import { fundsTrack, linesToCome, unpaidShares, willOpen } from './datedHistory';
import { germanyMonth } from './germany';
import { GERMAN_HISTORIES } from './historyGermany';
import { coin } from './money';
import { LEGISLATURES } from './politics';
import { newRailGame, PAR, railStep, worldOf, type RailGameState } from './railGame';
import { makeSave, readSave } from './saveGame';
import { GERMAN_FOUNDINGS, GERMAN_OPENINGS, GERMAN_STATE_BUYS } from './scenarios/germanCalendar';
import { lotsOf } from './townLots';

const game = (pick: Parameters<typeof newRailGame>[2] = { name: 'Karl Weber' }) => newRailGame('germany-1844', 5, pick);
const month = (g: RailGameState, year: number, m: number) => { Object.assign(g, { year, month: m }); const news: RailGameState['news'] = []; germanyMonth(g, news); return news; };
const joined = (g: RailGameState, id: string, a: string, b: string) => worldOf(g).network.railroads.get(id)!.segments.some((s) => [s.from, s.to].includes(a) && [s.from, s.to].includes(b));

describe('Germany, 1844', () => {
  it('opens in January 1844 with many governments and its money in marks', () => {
    const g = game();
    expect([g.year, g.month, eraOf()]).toEqual([1844, 1, 'germany-1844']);
    expect(coin(100)).toBe('ℳ300');
    for (const st of ['Prussia', 'Saxony', 'Bavaria', 'Hanover', 'Baden']) expect(LEGISLATURES[st], st).toBeDefined();
  });

  it('has a town, a road and a history behind every line on the calendar', () => {
    const { network } = worldOf(game());
    const roads = new Set([...network.railroads.keys(), ...GERMAN_FOUNDINGS.map((f) => f.id)]);
    for (const [id, from, to] of GERMAN_OPENINGS) {
      expect(roads.has(id), id).toBe(true);
      expect(network.cities.has(from) && network.cities.has(to), `${from} to ${to}`).toBe(true);
    }
    for (const b of GERMAN_STATE_BUYS) expect(roads.has(b.railroad), b.railroad).toBe(true);
    for (const id of roads) if (!network.railroads.get(id)?.foreign) expect(GERMAN_HISTORIES[id], id).toBeDefined();
  });

  it('dates its events inside the scenario, in order', () => {
    const when = GERMAN_TIMELINE.map((e) => e.year * 12 + e.month);
    expect(when.every((t) => t >= 1844 * 12 + 1 && t <= 1914 * 12 + 8)).toBe(true);
    expect(new Set(GERMAN_TIMELINE.map((e) => e.id)).size).toBe(GERMAN_TIMELINE.length);
  });

  it('sells no shares in a state\'s own railroad', () => {
    let g = game();
    expect(g.companies['bavaria-state']).toMatchObject({ crown: 'Bavaria', controller: CROWN });
    expect(publicShares(g, 'bavaria-state')).toBe(0);
    g.cash = 50_000_000;
    g = railStep(g, { type: 'buy', railroad: 'bavaria-state', shares: 1 });
    expect(g.holdings['bavaria-state'] ?? 0).toBe(0);
  });

  it('opens history\'s lines on their dates, on every road but yours', () => {
    const g = game();
    expect(willOpen(g, 'cologne-minden', 'cologne', 'dusseldorf')).toBe(true);
    g.companies['berlin-hamburg']!.controller = PLAYER;
    month(g, 1847, 12);
    expect(joined(g, 'cologne-minden', 'cologne', 'dusseldorf')).toBe(true);
    expect(joined(g, 'berlin-hamburg', 'berlin', 'wittenberge')).toBe(false);
    expect(linesToCome(g, 'cologne-minden').every((o) => o[4] >= 1848)).toBe(true);
    // The subscribers' money goes into the line before any bond does.
    expect(unpaidShares(g, 'cologne-minden')).toBeLessThan(g.companies['cologne-minden']!.shares * PAR * 0.9);
  });

  it('calls the subscribers of a road you run only as the work needs it', () => {
    const g = game();
    const c = g.companies['cologne-minden']!;
    c.controller = PLAYER;
    c.treasury = 0;
    const owed = unpaidShares(g, 'cologne-minden');
    month(g, 1844, 2);
    expect(unpaidShares(g, 'cologne-minden')).toBe(owed);
    g.projects.push({ id: 'p', railroad: 'cologne-minden', from: 'cologne', to: 'dusseldorf', miles: 24, cost: 900_000, spent: 0, stage: 'building', monthsLeft: 0 });
    month(g, 1844, 3);
    expect(c.treasury).toBe(900_000);
    expect(unpaidShares(g, 'cologne-minden')).toBe(owed - 900_000);
  });

  it('pays you out when a state takes up a road you hold shares in', () => {
    const g = game();
    g.holdings['lower-silesian'] = 100;
    g.shareBasis = { ...g.shareBasis, 'lower-silesian': { shares: 100, cost: 9_000 } };
    const cash = g.cash;
    const news: RailGameState['news'] = [];
    takeForCrown(g, 'lower-silesian', 'Prussia', 95, news, '');
    expect(g.cash - cash).toBe(9_500);
    expect(g.holdings['lower-silesian']).toBeUndefined();
    expect(g.companies['lower-silesian']).toMatchObject({ crown: 'Prussia', controller: CROWN, bonds: 0 });
    expect(news[0]!.pop).toBe('crownBuy');
  });

  it('leaves alone a road you run when the state would have bought it', () => {
    const g = game();
    const buy = GERMAN_STATE_BUYS.find((b) => g.companies[b.railroad])!;
    g.companies[buy.railroad]!.controller = PLAYER;
    month(g, buy.at[0], buy.at[1]);
    expect(g.companies[buy.railroad]!.crown).toBeUndefined();
  });

  it('borrows for a second track on a company\'s road, and leaves a state to pay for its own', () => {
    const g = game();
    const c = g.companies['magdeburg-halberstadt']!;
    const [cash, bonds] = [c.treasury, c.bonds];
    expect(fundsTrack(g, 'magdeburg-halberstadt', 500_000)).toBe(true);
    expect([c.treasury - cash, c.bonds - bonds]).toEqual([500_000, 500_000]);
    expect(fundsTrack(g, 'magdeburg-halberstadt', 50_000_000)).toBe(false);
    const state = g.companies['baden-state']!;
    expect(fundsTrack(g, 'baden-state', 1_000_000)).toBe(true);
    expect(state.bonds).toBe(0);
    g.projects.push({ id: 'p', railroad: 'baden-state', from: 'mannheim', to: 'heidelberg', miles: 11, cost: 1_000_000, spent: 0, stage: 'building', monthsLeft: 0, upgrade: 'double' });
    month(g, 1844, 2);
    expect(state.treasury).toBeGreaterThan(1_000_000);
  });

  it('relays Baden\'s broad gauge by the spring of 1855', () => {
    const g = game();
    const gauge = () => g.gauges?.['baden-state'] ?? worldOf(g).network.railroads.get('baden-state')!.gauge;
    expect(gauge()).not.toBe('standard');
    month(g, 1855, 5);
    expect(gauge()).toBe('standard');
  });

  it('gives each of the three starts its own means', () => {
    game();
    for (const id of ['rhinelander', 'berlinBanker', 'junker']) expect(BACKGROUND_IDS).toContain(id);
    const of = (background: 'rhinelander' | 'berlinBanker' | 'junker', home: string) => game({ name: 'Karl Weber', background, home });
    const [rhine, bank, land] = [of('rhinelander', 'cologne'), of('berlinBanker', 'berlin'), of('junker', 'stettin')];
    expect(bank.cash).toBeGreaterThan(rhine.cash);
    expect(rhine.cash).toBeGreaterThan(land.cash);
    expect(lotsOf(land).length).toBeGreaterThan(0);
    expect(lobbyBackground(land)).toBeGreaterThan(lobbyBackground(bank));
    expect(land.personal!.standing).toBeGreaterThan(rhine.personal!.standing);
  });

  it('plays two years and comes back whole from a save', () => {
    let g = game();
    for (let i = 0; i < 24 && !g.finished; i++) g = railStep(g, { type: 'endTurn' });
    expect(g.finished).toBeFalsy();
    expect(joined(g, 'altona-kiel', 'altona', 'kiel')).toBe(true);
    const back = readSave(makeSave(g));
    expect(back).toEqual(JSON.parse(JSON.stringify(g)));
    expect(g.news.every((n) => !/[;:]/.test(n.text.replace(/\d:\d/g, '')))).toBe(true);
  }, 30_000);
});
