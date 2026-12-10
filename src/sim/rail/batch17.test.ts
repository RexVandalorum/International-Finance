import { describe, expect, it } from 'vitest';
import { passConsents } from './stateBills';
import { PLAYER, countVotes } from './control';
import { mergerNames, nameProblem, shortName } from './merger';
import { ITEMS, upkeep } from './personal';
import { BEAR_PRICE, BOOM_MONTHS, pressBoost, pressMonth, SMEAR_LOYALTY, STORIES, storyProblem } from './press';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { coverProblem, meetHousehold, saleProceeds } from './shortfall';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const fresh = (): RailGameState => ({ ...structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' })), agents: { press: 'daily' } });

describe('the newspaper man', () => {
  it('charges for a story, runs one a month, and a profile mends your name', () => {
    const g = fresh();
    g.cash = 500_000;
    g.notoriety = 40;
    const standing = g.personal!.standing;
    const after = railStep(g, { type: 'story', story: 'puff' });
    expect(after.cash).toBe(g.cash - STORIES.puff.cost);
    expect(after.personal!.standing).toBeGreaterThanOrEqual(standing - 3);
    expect(after.notoriety).toBeLessThan(g.notoriety + 5);
    expect(storyProblem(after, 'puff')).toMatch(/this month/);
    expect(railStep(after, { type: 'story', story: 'bear', target: 'erie' })).toBe(after);
    g.cash = 100;
    expect(storyProblem(g, 'puff')).toMatch(/15,000/);
  });

  it('breaks a road\'s shares with a rumour', () => {
    const g = fresh();
    g.cash = 500_000;
    const before = g.companies.erie!.price;
    const after = railStep(g, { type: 'story', story: 'bear', target: 'erie' });
    expect(after.companies.erie!.price).toBeLessThanOrEqual(before * (1 - BEAR_PRICE) + 0.125);
    expect(after.news.some((x) => x.railroad === 'erie' && /refused at two banks/.test(x.text))).toBe(true);
  });

  it('booms a road: more traffic for some months, then the boom ends', () => {
    const g = fresh();
    g.cash = 500_000;
    expect(storyProblem(g, 'boom')).toMatch(/Name the road/);
    const after = structuredClone(railStep(g, { type: 'story', story: 'boom', target: 'erie' }));
    expect(pressBoost(after, 'erie')).toBeCloseTo(1.1);
    expect(pressBoost(after, 'pennsylvania')).toBe(1);
    expect(storyProblem({ ...after, press: { ...after.press, last: undefined } }, 'boom', 'erie')).toMatch(/already/);
    const news: RailGameState['news'] = [];
    for (let m = 0; m < BOOM_MONTHS; m++) pressMonth(after, news);
    expect(pressBoost(after, 'erie')).toBe(1);
    expect(news.some((x) => /boom is over/.test(x.text))).toBe(true);
  });

  it('turns the public against a rival at his own meetings', () => {
    const g = fresh();
    g.cash = 500_000;
    const { scenario } = worldOf(g);
    const baron = scenario.barons.find((b) => Object.values(g.companies).some((c) => c.controller === b.id))!;
    const road = Object.keys(g.companies).find((id) => g.companies[id]!.controller === baron.id)!;
    const loyal = countVotes(g, road).loyalty;
    const after = railStep(g, { type: 'story', story: 'smear', target: baron.id });
    expect(countVotes(after, road).loyalty).toBeCloseTo(loyal - SMEAR_LOYALTY);
    expect(after.companies[road]!.price).toBeLessThan(g.companies[road]!.price);
    expect(storyProblem({ ...after, press: { ...after.press, last: undefined } }, 'smear', baron.id)).toMatch(/still running/);
  });
});

describe('a new name at a merger', () => {
  it('offers up to three names made from the two roads, and shortens them', () => {
    const g = fresh();
    const names = mergerNames(g, 'hudson-river', 'harlem');
    expect(names.length).toBeGreaterThan(0);
    expect(names.length).toBeLessThanOrEqual(3);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(nameProblem(g, 'hudson-river', n)).toBeNull();
    expect(shortName('Atlantic and Pacific Railroad')).toBe('Atlantic and Pacific');
    expect(shortName('New York Central and Hudson River Railroad').length).toBeLessThanOrEqual(22);
    expect(nameProblem(g, 'hudson-river', 'Erie Railway')).toMatch(/Another road/);
    expect(nameProblem(g, 'hudson-river', 'X')).not.toBeNull();
  });

  it('the joined road takes the name you give it', () => {
    const g = fresh();
    for (const id of ['hudson-river', 'harlem']) {
      g.companies[id]!.controller = PLAYER;
      g.holdings[id] = Math.round(g.companies[id]!.shares * 0.6);
    }
    const after = passConsents(railStep(g, { type: 'absorb', buyer: 'hudson-river', target: 'harlem', payment: 'shares', name: 'Empire State Railroad' }));
    expect(after.companies['harlem']).toBeUndefined();
    const rr = worldOf(after).network.railroads.get('hudson-river')!;
    expect(rr.name).toBe('Empire State Railroad');
    expect(rr.short).toBe('Empire State');
    expect(after.news.some((x) => /takes the name Empire State Railroad/.test(x.text))).toBe(true);
    const plain = passConsents(railStep(g, { type: 'absorb', buyer: 'hudson-river', target: 'harlem', payment: 'shares' }));
    expect(worldOf(plain).network.railroads.get('hudson-river')!.name).toBe(worldOf(g).network.railroads.get('hudson-river')!.name);
  });
});

describe('short of money for the household', () => {
  const keeping = (): RailGameState => {
    const g = fresh();
    g.personal!.owned = { mansion: true, yacht: true };
    g.personal!.standing = 30;
    g.cash = 100;
    g.holdings = {};
    return g;
  };

  it('signs a note for a year\'s expenses when the banker will lend', () => {
    const g = keeping();
    g.holdings = { erie: 20_000 };
    const news: RailGameState['news'] = [];
    const bill = upkeep(g);
    meetHousehold(g, news);
    expect(g.shortfall).toBeUndefined();
    expect(g.personalLoan).toBeGreaterThanOrEqual(bill * 12);
    expect(g.cash).toBeGreaterThanOrEqual(bill * 12);
    expect(news.some((x) => /sign a note/.test(x.text))).toBe(true);
  });

  it('asks what to sell when he will not, and marks down shares sold under pressure', () => {
    const g = keeping();
    g.holdings = { erie: 300 };
    g.legal = { ...(g.legal ?? { warrants: [] }), judgments: [{ contempt: true }] } as RailGameState['legal'];
    const news: RailGameState['news'] = [];
    const bill = upkeep(g);
    meetHousehold(g, news);
    expect(g.shortfall?.due).toBe(bill);
    expect(coverProblem(g, {})).toMatch(/would not meet/);
    const sale = { items: ['yacht' as const], shares: { erie: 300 } };
    expect(saleProceeds(g, sale)).toBeGreaterThan(ITEMS.yacht.cost * ITEMS.yacht.resale);
    const standing = g.personal!.standing;
    const price = g.companies.erie!.price;
    const after = railStep(g, { type: 'coverShortfall', ...sale });
    expect(after.shortfall).toBeUndefined();
    expect(after.personal!.owned.yacht).toBeUndefined();
    expect(after.holdings.erie).toBeUndefined();
    expect(after.personal!.standing).toBeLessThan(standing);
    expect(after.companies.erie!.price).toBeLessThan(price);
    expect(after.cash).toBeGreaterThan(0);
    expect(after.news.some((x) => /Street hears/.test(x.text))).toBe(true);
  });

  it('lets the tradesmen sue if the bills lie a month', () => {
    const g = keeping();
    g.legal = { ...(g.legal ?? { warrants: [] }), judgments: [{ contempt: true }] } as RailGameState['legal'];
    meetHousehold(g, []);
    expect(g.shortfall).toBeDefined();
    const standing = g.personal!.standing;
    const news: RailGameState['news'] = [];
    meetHousehold(g, news);
    expect(g.shortfall).toBeUndefined();
    expect(g.personal!.standing).toBeLessThan(standing);
    // Something is sold up; a house sold leaves rooms at the hotel.
    expect(g.personal!.owned.mansion && g.personal!.owned.yacht).toBeFalsy();
    expect(news.some((x) => /go to law/.test(x.text))).toBe(true);
  });
});
