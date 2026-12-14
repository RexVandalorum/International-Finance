import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { buildPrice, priced, priceRatio, yearlyPriceChange } from './prices';
import { homeCost, MOVE_COST } from './personal';
import { quashCost } from './legal';
import { budgetAt } from './lobbyist';
import { populationNow } from './growth';
import { survey } from './building';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { indiana1840 } from './scenarios/indiana1840';

const ID = trunkLines1865.id;
const people = (g: RailGameState, id: string) => populationNow(g, worldOf(g).network.cities.get(id)!);

describe('prices over the century', () => {
  it('follow the war, the long fall and the Great War', () => {
    expect(priceRatio('us', 1860, 1865)).toBeGreaterThan(1.3);
    expect(priceRatio('us', 1865, 1880)).toBeCloseTo(0.735, 2);
    expect(priceRatio('us', 1880, 1896)).toBeLessThan(1);
    expect(priceRatio('us', 1914, 1920)).toBeGreaterThan(1.4);
    expect(priceRatio('gb', 1844, 1844)).toBe(1);
  });

  it('leave an ordinary game opening at the map\'s prices, then pass on each year', () => {
    const g = newRailGame(ID, 4);
    expect(g.costLevel).toBe(1);
    expect(g.priceDrift).toBe(1);
    expect(buildPrice(g)).toBe(1);
    const k = yearlyPriceChange({ ...g, year: 1866 }, 'us');
    expect(k).toBeCloseTo(priceRatio('us', 1865, 1866), 6);
  });

  it('carries the barons\' head start through the years\' prices', () => {
    const g = newRailGame(ID, 2, { name: 'Late Comer', background: 'speculator', sandbox: { startYear: 1867 } });
    expect(g.costLevel).toBeCloseTo(priceRatio('us', 1865, 1867), 3);
    expect(g.priceDrift).toBeCloseTo(g.costLevel, 3);
  });

  it('opens a moved calendar at that year\'s prices, tariffs and town sizes', () => {
    const early = newRailGame(ID, 3, { sandbox: { calendar: 1840 } });
    const usual = newRailGame(ID, 3);
    expect(early.costLevel).toBeCloseTo(priceRatio('us', 1865, 1840), 3);
    const id = Object.keys(usual.companies)[0]!;
    expect(early.companies[id]!.rateIndex / usual.companies[id]!.rateIndex).toBeCloseTo(early.costLevel, 3);
    // Chicago was a town of a few thousand; New York already large.
    expect(people(early, 'chicago')).toBeLessThan(15_000);
    expect(people(early, 'new-york') / people(usual, 'new-york')).toBeGreaterThan(0.3);
    const late = newRailGame(ID, 3, { sandbox: { calendar: 1900 } });
    expect(people(late, 'chicago')).toBeGreaterThan(600_000);
    expect(people(late, 'new-york')).toBeGreaterThan(2_000_000);
    // Building costs what the year's labour and iron cost.
    const net = worldOf(early).network;
    const base = survey(net, 'buffalo', 'erie', undefined, 1840)!.cost;
    expect(survey(net, 'buffalo', 'erie', undefined, 1840, buildPrice(early))!.cost).toBeCloseTo(base * early.costLevel, -4);
  });

  it('wanders back toward the opening when history is the dice\'s', () => {
    const g = newRailGame(ID, 9, { sandbox: { calendar: 1880, history: 'random' } });
    expect(g.sandbox?.chance).toBe(true);
    const ks = Array.from({ length: 40 }, (_, i) => yearlyPriceChange({ ...g, year: 1881 + i }, 'us'));
    expect(Math.min(...ks)).toBeGreaterThan(0.8);
    expect(Math.max(...ks)).toBeLessThan(1.25);
    expect(new Set(ks).size).toBeGreaterThan(30);
    // High prices are pulled back down.
    expect(yearlyPriceChange({ ...g, year: 1885, priceDrift: g.priceOpen! * 2 }, 'us')).toBeLessThan(yearlyPriceChange({ ...g, year: 1885 }, 'us'));
  });

  it('keeps Railroad Fever on its own prices', () => {
    const g = newRailGame(indiana1840.id, 1);
    expect(g.priceDrift).toBeUndefined();
    expect(buildPrice(g)).toBe(1);
  });

  it('moves costs and tariffs together at the turn of the year', () => {
    let g = newRailGame(ID, 5);
    const id = Object.keys(g.companies)[0]!;
    const rate = g.companies[id]!.rateIndex;
    while (g.year === 1865) g = railStep(g, { type: 'endTurn' });
    expect(g.costLevel).toBeCloseTo(priceRatio('us', 1865, 1866), 3);
    expect(g.companies[id]!.rateIndex).toBeLessThan(rate);
  });

  it('puts fixed sums at the year\'s prices: houses, moving, a judge, the lobby', () => {
    const usual = newRailGame(ID, 3, { name: 'A', background: 'speculator' });
    const early = newRailGame(ID, 3, { name: 'A', background: 'speculator', sandbox: { calendar: 1840 } });
    expect(priced(usual, MOVE_COST)).toBe(MOVE_COST);
    expect(priced(early, MOVE_COST)).toBeCloseTo(MOVE_COST * early.priceDrift!, -2);
    expect(homeCost(early, 'mansion') / homeCost(usual, 'mansion')).toBeCloseTo(early.priceDrift!, 1);
    expect(quashCost(early, 'Ohio') / quashCost(usual, 'Ohio')).toBeCloseTo(early.priceDrift!, 1);
    // A dollar of 1840 buys as much influence as its worth in 1865 dollars.
    expect(budgetAt(1_000 * early.priceDrift!, early.priceDrift!).odds).toBeCloseTo(budgetAt(1_000).odds, 6);
  });
});
