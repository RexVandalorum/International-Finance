import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { calendarNow, monthAt } from './datedHistory';
import { electionsMonth, GENERAL_ELECTIONS } from './elections';
import { gaugesFor, gaugeUpkeep, regaugeProblem, regaugeQuote } from './gauge';
import { interestMonth } from './interest';
import { absorb } from './merger';
import { gaugesMeet, pathOn, railroadsAt } from './network';
import { houseOf, PARTIES } from './parties';
import { newRailGame, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { benchTilt, railwayMembers } from './railwayMembers';
import { answerAsk, billOdds, endPower, inClearing, powerOwners, powersMonth, powersOf, powerProblem, powerTerms, powerWays, seekPower, tollRates } from './runningPowers';
import { makeSave, readSave } from './saveGame';
import { BRITISH_FOUNDINGS, BRITISH_GAUGE_CHANGES } from './scenarios/britishCalendar';
import { ELECTION_NOTES, INTEREST_PARLIAMENT } from './scenarios/britishParliament';
import { BRITISH_POWERS, BRITISH_TREATIES } from './scenarios/britishTreaties';
import { allied, breakTreaty, moveTreaty, signTreaty, slighted, treatiesMonth, treatiesOf, treatyOffer, treatyPartners, treatyProblem } from './treaties';
import { Rng } from '../rng';

const ID = 'railway-interest-1848';
const game = () => newRailGame(ID, 5, { name: 'John Smith' });
const month = (g: RailGameState) => railStep(g, { type: 'endTurn' });
/** Put you in the chair of a company with money in it. */
const chair = (g: RailGameState, id: string) => {
  const c = g.companies[id]!;
  c.controller = PLAYER;
  c.treasury = Math.max(c.treasury, 2_000_000);
  g.holdings[id] = Math.round(c.shares * 0.6);
};
/** The game at the end of 1850, with the Great Northern open to London. The years before it are skipped, and their lines open together. */
let opened: RailGameState | undefined;
const in1850 = () => {
  if (!opened) {
    opened = game();
    opened.year = 1850;
    opened.month = 6;
    while (calendarNow(opened) < monthAt(1850, 11)) opened = month(opened);
  }
  return structuredClone(opened);
};
const plain = (text: string) => expect(text, text).not.toMatch(/[;:—–]/);

describe('Treaties and running powers in the Railway Interest', () => {
  it('has a company behind every treaty and power, dated in order, in plain prose', () => {
    const { network } = worldOf(game());
    const known = new Set([...network.railroads.keys(), ...BRITISH_FOUNDINGS.map((f) => f.id)]);
    for (const t of BRITISH_TREATIES) {
      expect(monthAt(...t.at)).toBeLessThan(monthAt(...t.until));
      expect(t.members.length).toBeGreaterThan(1);
      for (const m of [...t.members, ...(t.shut ? [t.shut] : [])]) expect(known.has(m), m).toBe(true);
      plain(t.text);
      if (t.endText) plain(t.endText);
    }
    for (const p of BRITISH_POWERS) {
      expect(known.has(p.road) && known.has(p.over), `${p.road} over ${p.over}`).toBe(true);
      expect(network.cities.has(p.from) && network.cities.has(p.to), `${p.from} to ${p.to}`).toBe(true);
      if (p.text) plain(p.text);
    }
    for (const n of BRITISH_GAUGE_CHANGES) if (n.text) plain(n.text);
    for (const [k, n] of Object.entries(ELECTION_NOTES)) {
      plain(n);
      expect(GENERAL_ELECTIONS.some(([y, m]) => `${y}-${m}` === k), k).toBe(true);
    }
  });

  it('starts most companies in the Clearing House, and the Great Western outside it', () => {
    const g = game();
    expect(inClearing(g, 'midland')).toBe(true);
    expect(inClearing(g, 'great-western')).toBe(false);
  });

  it('signs the Euston Square Confederacy in 1850 against the Great Northern, and runs the Great Northern to York', () => {
    const g = in1850();
    const t = treatiesOf(g).find((x) => x.dated === 'euston')!;
    expect(t.members).toContain('london-north-western');
    expect(t.shut).toBe('great-northern');
    expect(Object.values(t.parts).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(Object.keys(g.interest!.pairs!).length).toBe(t.members.length);
    // What some pay in is what the others are paid.
    expect(Math.abs(Object.values(t.last).reduce((a, l) => a + l.paid, 0))).toBeLessThan(10);
    const p = powersOf(g).find((x) => x.road === 'great-northern' && x.to === 'york')!;
    expect(p).toBeDefined();
    const { network } = worldOf(g);
    expect(network.edges.get('york')!.some((e) => e.railroad.id === 'great-northern' && e.over === p.over)).toBe(true);
    // The line is still the owner's alone.
    expect(network.railroads.get('great-northern')!.segments.some((s) => s.from === 'york' || s.to === 'york')).toBe(false);
    expect(p.paid!.at(-1)).toBeGreaterThan(0);
  });

  it('survives a save with its treaties and powers in it', () => {
    const g = in1850();
    const back = readSave(JSON.parse(JSON.stringify(makeSave(g))));
    expect(back.interest).toEqual(g.interest);
  });

  it('lets you sign for no more than the other will give, and cuts against you when you break it', () => {
    const g = in1850();
    const free = (x: string) => treatyPartners(g, x).find((o) => !allied(g, x, o) && !treatiesOf(g).some((t) => t.shut === o || t.shut === x));
    const id = Object.keys(g.companies).find((x) => free(x))!;
    chair(g, id);
    const other = free(id)!;
    const offer = treatyOffer(g, id, other);
    expect(treatyProblem(g, id, other, offer.most + 0.02, 5)).toBeTruthy();
    expect(treatyProblem(g, id, other, offer.most, 5)).toBeNull();
    const news: RailNews[] = [];
    signTreaty(g, id, other, offer.most, 5, undefined, news);
    expect(allied(g, id, other)).toBe(true);
    const t = treatiesOf(g).find((x) => x.members.includes(id) && x.members.includes(other) && !x.dated)!;
    treatiesMonth(g, news);
    expect(Object.values(t.last).reduce((a, l) => a + l.paid, 0)).toBeLessThan(5);
    const before = g.companies[other]!.rateIndex;
    breakTreaty(g, t, id, 'Your company will not be bound any longer.', news);
    expect(allied(g, id, other)).toBe(false);
    if (g.companies[other]!.controller !== PLAYER) expect(g.companies[other]!.rateIndex).toBeLessThan(before);
    expect(treatyProblem(g, id, other, 0.05, 5)).toBeTruthy();
    for (const n of news) plain(n.text);
  });

  it('gives notice without a quarrel', () => {
    const g = in1850();
    const id = 'manchester-sheffield';
    chair(g, id);
    const t = treatiesOf(g).find((x) => x.members.includes(id))!;
    const news: RailNews[] = [];
    moveTreaty(g, id, t.id, 'notice', news);
    t.leaving![id] = calendarNow(g);
    treatiesMonth(g, news);
    expect(t.members).not.toContain(id);
    expect(g.interest!.slighted ?? {}).toEqual({});
  });

  it('sells you running powers, tolls them, and takes them back when you give them up', () => {
    const g = in1850();
    const id = 'midland';
    chair(g, id);
    const over = powerOwners(g, id).find((o) => powerWays(g, id, o).some((w) => powerProblem(g, id, o, w.from, w.to, 'agree') === null))!;
    const way = powerWays(g, id, over).find((w) => powerProblem(g, id, over, w.from, w.to, 'agree') === null)!;
    const terms = powerTerms(g, id, over, way.from, way.to)!;
    expect(terms.toll).toBeGreaterThanOrEqual(0.4);
    const news: RailNews[] = [];
    seekPower(g, id, over, way.from, way.to, 'agree', news);
    expect(Object.keys(tollRates(g)!)).toContain(`${id}>${over}`);
    expect(powerWays(g, id, over).some((w) => w.to === way.to)).toBe(false);
    const { network } = worldOf(g);
    expect(network.edges.get(way.to)!.some((e) => e.railroad.id === id && e.over === over)).toBe(true);
    endPower(g, powersOf(g).find((p) => p.road === id && p.over === over)!.id, news);
    expect(worldOf(g).network.edges.get(way.to)!.some((e) => e.railroad.id === id && e.over === over)).toBe(false);
    for (const n of news) plain(n.text);
  });

  it('takes a bill to Parliament when the owner refuses, and men of yours in the House help it', () => {
    const g = in1850();
    const id = 'midland';
    chair(g, id);
    const odds = billOdds(g, id);
    g.interest!.seats = 3;
    expect(billOdds(g, id)).toBeGreaterThan(odds);
    const over = powerOwners(g, id).find((o) => powerWays(g, id, o).length)!;
    const w = powerWays(g, id, over)[0]!;
    const news: RailNews[] = [];
    const had = g.companies[id]!.treasury;
    seekPower(g, id, over, w.from, w.to, 'act', news);
    expect(g.companies[id]!.treasury).toBeLessThan(had);
    g.interest!.bills![0]!.until = calendarNow(g);
    powersMonth(g, news);
    expect(g.interest!.bills).toBeUndefined();
    expect(news.some((n) => n.pop === 'charter' || n.pop === 'charterLost')).toBe(true);
    for (const n of news) plain(n.text);
  });

  it('raises the price of running powers each time they are renewed', () => {
    const g = in1850();
    chair(g, 'midland');
    const over = powerOwners(g, 'midland').find((o) => powerWays(g, 'midland', o).length)!;
    const w = powerWays(g, 'midland', over)[0]!;
    g.interest!.powers = [...powersOf(g), { id: 'x', road: 'midland', over, from: w.from, to: w.to, toll: 0.5, least: 100_000, since: 0, until: calendarNow(g) }];
    const news: RailNews[] = [];
    powersMonth(g, news);
    const p = powersOf(g).find((x) => x.id === 'x')!;
    expect(p.toll).toBeCloseTo(0.58);
    expect(p.least).toBe(130_000);
    expect(news.some((n) => n.pop === 'toll')).toBe(true);
  });

  it('brings a neighbor to ask for your line, and lets you answer', () => {
    const g = in1850();
    chair(g, 'london-north-western');
    g.interest!.askedAt = 0;
    const news: RailNews[] = [];
    for (let i = 0; i < 80 && !g.interest!.asks; i++) {
      g.year = 1900 + i;
      powersMonth(g, news);
    }
    const a = g.interest!.asks![0]!;
    expect(a.over).toBe('london-north-western');
    expect(news.some((n) => n.pop === 'powers')).toBe(true);
    answerAsk(g, a.id, true, news);
    expect(g.interest!.asks).toEqual([]);
    expect(powersOf(g).some((p) => p.road === a.road && p.over === a.over && p.to === a.to)).toBe(true);
    for (const n of news) plain(n.text);
  });

  it('counts a line of yours into another company\'s only town as an invasion, once', () => {
    const g = in1850();
    chair(g, 'midland');
    const { network } = worldOf(g);
    const mine = new Set(network.railroads.get('midland')!.segments.flatMap((s) => [s.from, s.to]));
    const alone = [...network.cities.values()].map((c) => ({ c, by: railroadsAt(network, c.id) })).find(({ c, by }) => c.population > 60_000 && by.length === 1 && !mine.has(c.id) && g.companies[by[0]!.id]?.controller !== PLAYER)!;
    const owner = alone.by[0]!.id;
    const news: RailNews[] = [];
    powersMonth(g, []);
    g.built = [...g.built, { railroad: 'midland', from: [...mine][0]!, to: alone.c.id, miles: 30, opened: 1850 }];
    powersMonth(g, news);
    const said = news.filter((n) => n.railroad === owner || n.railroad === 'midland');
    expect(said.length).toBe(1);
    expect(slighted(g, 'midland', owner)).toBe(true);
    plain(said[0]!.text);
    powersMonth(g, news);
    expect(news.filter((n) => n.railroad === owner || n.railroad === 'midland').length).toBe(1);
  });

  it('carries treaties and powers over when one company takes another', () => {
    const g = in1850();
    absorb(g, 'york-newcastle-berwick', 'york-north-midland', 'shares', []);
    const p = powersOf(g).find((x) => x.road === 'great-northern')!;
    expect(p.over).toBe('york-newcastle-berwick');
    expect(pathOn(worldOf(g).network.railroads.get(p.over)!, p.from, p.to)).toBeTruthy();
    expect(inClearing(g, 'york-north-midland')).toBe(false);
  });
});

describe('The gauge and the House in the Railway Interest', () => {
  it('lays a third rail for less than a change, and lets both kinds of train through', () => {
    const g = game();
    chair(g, 'great-western');
    expect(gaugesFor(ID)).toContain('mixed');
    expect(gaugesFor('trunk-lines-1853')).not.toContain('mixed');
    expect(regaugeProblem(g, 'great-western', 'mixed')).toBeNull();
    expect(regaugeQuote(g, 'great-western', 'mixed')).toBeLessThan(regaugeQuote(g, 'great-western', 'standard'));
    expect(gaugesMeet('mixed', 'broad') && gaugesMeet('mixed', 'standard')).toBe(true);
    expect(gaugesMeet('broad', 'standard')).toBe(false);
    expect(gaugeUpkeep({ ...g, year: 1890 }, 'broad')).toBeGreaterThan(gaugeUpkeep({ ...g, year: 1890 }, 'mixed'));
    expect(gaugeUpkeep(g, 'standard')).toBe(1);
  });

  it('gives up the broad gauge on its dates, and leaves yours to you', () => {
    const g = game();
    const news: RailNews[] = [];
    chair(g, 'south-devon');
    g.year = 1892;
    g.month = 6;
    interestMonth(g, news);
    expect(g.gauges!['great-western']).toBe('standard');
    expect(g.gauges!['south-devon']).toBeUndefined();
  });

  it('seats the parties of the time, the Liberal Unionists among them', () => {
    const g = game();
    for (const text of Object.values(INTEREST_PARLIAMENT)) for (const [, k] of text.matchAll(/ ([A-Za-z]+)\d+/g)) expect(PARTIES[k!], k).toBeDefined();
    g.year = 1886;
    g.month = 9;
    delete g.houses;
    expect(houseOf(g, 'Parliament')!.seats.UL).toBeGreaterThan(50);
    g.year = 1906;
    expect(houseOf(g, 'Parliament')!.seats.LB).toBeGreaterThan(20);
  });

  it('counts more railway directors in 1870 than in 1905', () => {
    const at = (year: number) => ({ ...game(), year });
    expect(railwayMembers(at(1872))).toBeGreaterThan(railwayMembers(at(1905)));
    expect(benchTilt(at(1872))).toBeGreaterThan(benchTilt(at(1905)));
  });

  it('puts up railway men three months before a general election and counts yours after it', () => {
    const g = in1850();
    chair(g, 'midland');
    g.year = 1852;
    g.month = 4;
    electionsMonth(g, new Rng(3), []);
    expect(g.races!.length).toBeGreaterThan(0);
    for (const r of g.races!) r.backed = true;
    g.month = 7;
    const news: RailNews[] = [];
    electionsMonth(g, new Rng(3), news);
    expect(g.races).toEqual([]);
    expect(g.interest!.seats).toBeGreaterThanOrEqual(0);
    expect(news[0]!.text).toContain('Lord Derby');
    plain(news[0]!.text);
  });
});
