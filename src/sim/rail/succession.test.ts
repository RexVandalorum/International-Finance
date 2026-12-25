import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { germany1844 } from './scenarios/germany1844';
import { adoptProblem, deathOdds, die, estateDuty, heirOf, lifeMonth } from './succession';
import { priceIndex } from './prices';
import { frontier, generationAt } from './technology';
import { setEra } from './era';

const fresh = (oldAge = true): RailGameState => newRailGame(trunkLines1865.id, 11, { name: 'Amos Tester', born: 1820, traits: ['builder', 'upright'], oldAge });

describe('old age and heirs', () => {
  it('is off unless the new game asks for it', () => {
    expect(fresh(false).oldAge).toBeUndefined();
    expect(fresh().oldAge).toBe(true);
  });

  it('makes death likelier with every year after forty-five', () => {
    expect(deathOdds(30)).toBeLessThan(0.01);
    expect(deathOdds(60)).toBeCloseTo(0.02, 3);
    expect(deathOdds(76)).toBeCloseTo(0.08, 3);
    expect(deathOdds(150)).toBe(0.6);
  });

  it('passes the house to the eldest son, or the child you name', () => {
    const g = fresh();
    g.personal!.children = [{ name: 'Florence', born: 1845, daughter: true }, { name: 'George', born: 1848 }, { name: 'Henry', born: 1850 }];
    expect(heirOf(g)!.name).toBe('George');
    g.personal!.heir = 'Henry|1850';
    expect(heirOf(g)!.name).toBe('Henry');
  });

  it('makes the heir the player, with the fortune less the portions', () => {
    const g = fresh();
    g.cash = 1_000_000;
    g.notoriety = 50;
    g.personal!.spouse = { name: 'Clara Jerome', match: 'love' };
    g.personal!.children = [{ name: 'George', born: 1848 }, { name: 'Emily', born: 1850, daughter: true }];
    const held = { ...g.holdings };
    const news: RailGameState['news'] = [];
    die(g, news, 'age');
    expect(g.finished).toBe(false);
    expect(g.player!.name).toBe('George Tester');
    expect(g.player!.born).toBe(1848);
    expect(g.player!.traits[0]).toBe('builder');
    expect(g.player!.traits).toHaveLength(2);
    expect(g.personal!.children).toEqual([]);
    expect(g.personal!.spouse).toBeUndefined();
    expect(g.cash).toBeLessThan(1_000_000);
    expect(g.cash).toBeGreaterThan(800_000);
    expect(g.notoriety).toBe(20);
    expect(g.holdings).toEqual(held);
    expect(g.lineage).toEqual([expect.objectContaining({ name: 'Amos Tester', born: 1820, died: g.year })]);
    expect(news.at(-1)!.pop).toBe('death');
  });

  it('gives a daughter\'s house to her husband, under the family name', () => {
    const g = fresh();
    g.personal!.children = [{ name: 'Emily', born: 1844, daughter: true }];
    die(g, [], 'age');
    expect(g.player!.name.endsWith(' Tester')).toBe(true);
    expect(g.personal!.spouse!.name).toBe('Emily Tester');
  });

  it('ends the game with no heir, and lets an old man adopt one', () => {
    const g = fresh();
    g.player!.born = 1840;
    expect(adoptProblem(g)).toBeTruthy();
    g.player!.born = 1820;
    expect(adoptProblem(g)).toBeNull();
    const after = railStep(g, { type: 'adopt' });
    expect(after.personal!.children).toHaveLength(1);
    expect(heirOf(after)!.adopted).toBe(true);
    const lone = fresh();
    die(lone, [], 'age');
    expect(lone.finished).toBe(true);
    expect(lone.died).toBe(true);
  });

  it('takes a very old man within the year, and his heir carries on', () => {
    const g = fresh();
    g.player!.born = 1700;
    g.personal!.children = [{ name: 'George', born: 1830 }];
    const news: RailGameState['news'] = [];
    for (let m = 1; m <= 48 && !g.lineage; m++) {
      g.month = ((m - 1) % 12) + 1;
      g.year = 1866 + Math.floor((m - 1) / 12);
      lifeMonth(g, news);
    }
    expect(g.lineage).toHaveLength(1);
    expect(g.player!.name).toBe('George Tester');
  });

  it('leaves a game without old age alone', () => {
    const g = fresh(false);
    g.player!.born = 1700;
    for (let m = 1; m <= 12; m++) { g.month = m; lifeMonth(g, []); }
    expect(g.lineage).toBeUndefined();
  });

  it('plays on through a death and saves it', () => {
    let g = fresh();
    g.personal!.children = [{ name: 'George', born: 1840 }];
    die(g, [], 'shot');
    for (let i = 0; i < 3; i++) g = railStep(g, { type: 'endTurn' });
    const back = parseSave(stringifySave(g));
    expect(back.lineage).toHaveLength(1);
    expect(back.oldAge).toBe(true);
  });

  it('charges death duties where the law had them', () => {
    expect(estateDuty('us', 1895)).toBe(0);
    expect(estateDuty('us', 1936)).toBe(0.5);
    expect(estateDuty('gb', 1920)).toBe(0.3);
    expect(estateDuty('de', 1910)).toBe(0);
    expect(estateDuty('jp', 1900)).toBe(0);
    expect(estateDuty('jp', 1910)).toBe(0.02);
  });
});

describe('the years after 1930', () => {
  it('carries prices on through the slump and the war', () => {
    expect(priceIndex('us', 1932)).toBeLessThan(priceIndex('us', 1929));
    expect(priceIndex('us', 1945)).toBeGreaterThan(priceIndex('us', 1932));
    expect(priceIndex('gb', 1945)).toBeGreaterThan(priceIndex('gb', 1933));
    expect(priceIndex('de', 1935)).toBeLessThan(priceIndex('de', 1920));
  });

  it('brings new plant out to the 1940s, engines held to what steel rail bears', () => {
    setEra(trunkLines1865.id);
    expect(frontier('cars', 1940)).toBe(6);
    expect(frontier('shops', 1945)).toBe(6.25);
    expect(frontier('engines', 1945)).toBe(5.5);
    expect(generationAt('engines', 5.5, 1912).name).toBe('Superheated Mikados');
    expect(generationAt('engines', 5.5, 1945).name).toBe('Freight diesels');
    expect(generationAt('engines', 5.5).name).toBe('Superheated Mikados');
    setEra(germany1844.id);
    expect(frontier('cars', 1940)).toBe(6);
    setEra(trunkLines1865.id);
  });
});
