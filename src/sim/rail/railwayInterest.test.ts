import { describe, expect, it } from 'vitest';
import { BACKGROUND_IDS } from './backgrounds';
import { answerCommittee, committeeOn, committeesMonth, findings, repaySum } from './committees';
import { PLAYER } from './control';
import { eraOf } from './era';
import { BRITISH_TIMELINE } from './eventsBritain';
import { historyOf } from './history';
import { actsForSale, actsHeld, moveAct } from './idleActs';
import { coin } from './money';
import { lastMonth } from './privateAge';
import { newRailGame, PAR, railStep, worldOf, type RailGameState } from './railGame';
import { seaBetween } from './rivers';
import { makeSave, readSave } from './saveGame';
import { BRITISH_FOUNDINGS, BRITISH_MERGERS, BRITISH_NAMES, BRITISH_OPENINGS, IDLE_ACTS } from './scenarios/britishCalendar';
import { answerCall, callsMonth, callSum, unpaidEach } from './shareCalls';

const ID = 'railway-interest-1848';
const game = (pick: Parameters<typeof newRailGame>[2] = { name: 'John Smith' }) => newRailGame(ID, 5, pick);
const on = (g: RailGameState, id: string, from: string, to: string) => worldOf(g).network.railroads.get(id)!.segments.some((s) => [s.from, s.to].includes(from) && [s.from, s.to].includes(to));

describe('The Railway Interest, 1848', () => {
  it('opens in January 1848 with its money in pounds and most companies still calling on their shareholders', () => {
    const g = game();
    expect([g.year, g.month, eraOf()]).toEqual([1848, 1, ID]);
    expect(coin(100)).toContain('£');
    expect(unpaidEach(g, 'great-northern')).toBeGreaterThan(PAR / 2);
    expect(unpaidEach(g, 'midland')).toBe(0);
  });

  it('has a town and a company behind every line, founding, merger, name and idle Act', () => {
    const { network } = worldOf(game());
    const roads = new Set([...network.railroads.keys(), ...BRITISH_FOUNDINGS.map((f) => f.id)]);
    for (const [id, from, to] of BRITISH_OPENINGS) {
      expect(roads.has(id), id).toBe(true);
      expect(network.cities.has(from) && network.cities.has(to), `${from} to ${to}`).toBe(true);
    }
    for (const m of BRITISH_MERGERS) expect(roads.has(m.buyer) && roads.has(m.target), `${m.buyer}, ${m.target}`).toBe(true);
    for (const n of BRITISH_NAMES) expect(roads.has(n.id), n.id).toBe(true);
    for (const a of IDLE_ACTS) expect(roads.has(a.road) && network.cities.has(a.from) && network.cities.has(a.to), a.road).toBe(true);
    for (const id of roads) expect(historyOf(id), id).toBeDefined();
  });

  it('lets no line across an open estuary, and none of history\'s lines need one', () => {
    const { network } = worldOf(game());
    const sea = (a: string, b: string) => seaBetween(network.cities.get(a)!, network.cities.get(b)!);
    for (const [a, b] of [['barry', 'bristol'], ['swansea', 'bristol'], ['southend', 'gravesend'], ['southend', 'canterbury'], ['hull', 'grimsby'], ['elgin', 'wick'], ['barrow', 'blackpool']] as const) expect(sea(a, b), `${a} to ${b}`).toBeTruthy();
    for (const [, a, b] of BRITISH_OPENINGS) expect(sea(a, b), `${a} to ${b}`).toBeNull();
    for (const a of IDLE_ACTS) expect(sea(a.from, a.to), `${a.from} to ${a.to}`).toBeNull();
  });

  it('dates its events inside the scenario', () => {
    const when = BRITISH_TIMELINE.map((e) => e.year * 12 + e.month);
    expect(when).toEqual([...when].sort((a, b) => a - b));
    expect(when[0]).toBeGreaterThanOrEqual(1848 * 12 + 1);
    expect(when.at(-1)).toBe(1914 * 12 + 8);
    expect(new Set(BRITISH_TIMELINE.map((e) => e.id)).size).toBe(BRITISH_TIMELINE.length);
    const opened = game();
    for (const e of BRITISH_TIMELINE) {
      const g = structuredClone(opened);
      // The tunnel and the bridge are news only where somebody has built them.
      g.built.push(
        { railroad: 'great-western', from: 'bristol', to: 'newport-wales', miles: 25, opened: 1886 },
        { railroad: 'north-british', from: 'edinburgh', to: 'dunfermline', miles: 17, opened: 1890 },
      );
      const news: RailGameState['news'] = [];
      e.run(g, news);
      // One thing told, and on a day when banks shut, what they will pay.
      expect(news.length, e.id).toBe(g.bankBooks?.run?.shut.length ? 2 : 1);
      if (news[1]) expect(news[1].text, e.id).toMatch(/pay|open again/);
      for (const n of news) expect(n.text, e.id).not.toMatch(/[:;—]/);
      if (news[0]!.railroad) expect(historyOf(news[0]!.railroad), e.id).toBeDefined();
    }
  });

  it('is summed up in August 1914', () => {
    const g = game();
    Object.assign(g, { year: 1914, month: 8 });
    expect(lastMonth(g)).toBe(true);
    g.month = 12;
    expect(lastMonth(g)).toBe(false);
  });

  it('starts every character', () => {
    game();
    const ids = [...BACKGROUND_IDS];
    expect(ids).toEqual(expect.arrayContaining(['financier', 'contractor', 'promoter']));
    for (const background of ids) {
      const g = game({ name: 'John Smith', background } as never);
      expect(g.cash, background).toBeGreaterThan(0);
      expect(readSave(JSON.parse(JSON.stringify(makeSave(g)))), background).toBeTruthy();
    }
  });
});

describe('calls on shares', () => {
  const holder = () => {
    const g = game();
    g.cash = 1_000_000;
    const c = g.companies['great-northern']!;
    c.controller = 'denison';
    return railStep(g, { type: 'buy', railroad: 'great-northern', shares: 500 });
  };
  const called = (g: RailGameState) => {
    const news: RailGameState['news'] = [];
    for (let m = 3; m <= 12 && !g.interest!.due.length; m += 3) { g.month = m; callsMonth(g, news); }
    return news;
  };

  it('are made on what you hold, and paying them puts the money into the line', () => {
    const g = holder();
    expect(called(g).some((n) => n.pop === 'call')).toBe(true);
    const due = g.interest!.due[0]!;
    const cash = g.cash, purse = g.companies['great-northern']!.treasury, owed = unpaidEach(g, 'great-northern');
    const sum = callSum(g, due);
    expect(sum).toBe(500 * due.each);
    answerCall(g, 'great-northern', 'pay', []);
    expect(cash - g.cash).toBe(sum);
    expect(g.companies['great-northern']!.treasury - purse).toBe(sum);
    expect(unpaidEach(g, 'great-northern')).toBeLessThan(owed);
  });

  it('cost you the shares if you let them go by', () => {
    const g = holder();
    called(g);
    const shares = g.companies['great-northern']!.shares;
    answerCall(g, 'great-northern', 'forfeit', []);
    expect(g.holdings['great-northern'] ?? 0).toBe(0);
    expect(g.companies['great-northern']!.shares).toBe(shares - 500);
  });
});

describe('Acts nobody has used', () => {
  it('can be bought from the company that has them, and given up under the Act of 1850', () => {
    const g = game();
    const c = g.companies['south-western']!;
    c.controller = PLAYER;
    c.treasury = 5_000_000;
    const act = actsForSale(g, 'south-western')[0]!;
    expect(act).toBeDefined();
    moveAct(g, 'south-western', act.key, 'buy', []);
    expect(actsHeld(g, 'south-western').some((a) => a.key === act.key)).toBe(true);
    expect(c.treasury).toBeLessThan(5_000_000);
    Object.assign(g, { year: 1850, month: 10 });
    const purse = c.treasury;
    moveAct(g, 'south-western', act.key, 'abandon', []);
    expect(c.treasury).toBeGreaterThan(purse);
    expect(actsHeld(g, 'south-western').some((a) => a.key === act.key)).toBe(false);
  });
});

describe('committees of inquiry', () => {
  it('find the dividends nobody earned, and are satisfied when you pay', () => {
    const g = game();
    const c = g.companies['midland']!;
    c.controller = PLAYER;
    c.looted = 400_000;
    Object.assign(g, { year: 1849, month: 5, cash: 2_000_000 });
    expect(findings(g, 'midland').taken).toBe(400_000);
    committeesMonth(g, []);
    const q = committeeOn(g, 'midland')!;
    expect(q).toBeDefined();
    const cash = g.cash;
    answerCommittee(g, 'midland', 'repay', []);
    expect(cash - g.cash).toBe(repaySum(q));
    expect(committeeOn(g, 'midland')).toBeUndefined();
  });
});

describe('the first two years', () => {
  it('open history\'s lines, bring Hudson down and save and load', () => {
    let g = game();
    for (let i = 0; i < 20; i++) g = railStep(g, { type: 'endTurn' });
    expect(on(g, 'chester-holyhead', 'chester', 'bangor')).toBe(true);
    expect(g.companies['midland']!.controller).not.toBe('hudson');
    const back = readSave(JSON.parse(JSON.stringify(makeSave(g))));
    expect(back).toBeTruthy();
    expect(railStep(g, { type: 'endTurn' }).market).toBeCloseTo(railStep(structuredClone(g), { type: 'endTurn' }).market, 9);
  }, 60_000);
});
