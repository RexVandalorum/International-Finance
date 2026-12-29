import { describe, expect, it } from 'vitest';
import { newRailGame, RAIL_SCENARIOS } from './railGame';
import { fitMembers } from './members';
import { monthOf, politiciansIn, recordFor, standingOf } from './politicians';
import { everyPolitician, LEVELS, NO_SEARCH, searchPoliticians, titleOf } from './politicianSearch';
import { LEGISLATURES } from './politics';

const trunk = () => {
  const g = newRailGame('trunk-lines-1865', 5);
  for (const b of Object.keys(g.legislatures ?? {})) fitMembers(g, b);
  return g;
};

describe('searching the politicians', () => {
  it('lists every man of every state page once, in every scenario', () => {
    for (const sc of RAIL_SCENARIOS) {
      const g = newRailGame(sc.id, 3);
      const all = everyPolitician(g);
      const pages = Object.keys(g.legislatures ?? {}).filter((b) => LEGISLATURES[b]).flatMap((b) => politiciansIn(g, b).map((p) => `${b}|${p.key}`));
      expect(all.map((f) => `${f.body}|${f.p.key}`).sort(), sc.id).toEqual(pages.sort());
      expect(new Set(pages).size, sc.id).toBe(pages.length);
      expect(searchPoliticians(all, NO_SEARCH)).toHaveLength(all.length);
    }
  });

  it('narrows by state, title, party, bloc and nature together', () => {
    const all = everyPolitician(trunk());
    const ohio = searchPoliticians(all, { ...NO_SEARCH, state: 'Ohio' });
    expect(ohio.length).toBeGreaterThan(10);
    expect(ohio.every((f) => f.body === 'Ohio')).toBe(true);
    expect(searchPoliticians(all, { ...NO_SEARCH, state: 'Ohio', title: 'Governor' })).toHaveLength(1);
    const bosses = searchPoliticians(all, { ...NO_SEARCH, title: 'Boss' });
    expect(bosses.length).toBeGreaterThan(3);
    expect(bosses.every((f) => f.p.kind === 'boss')).toBe(true);
    const some = searchPoliticians(all, { ...NO_SEARCH, party: 'D', bloc: 'farm', temper: 'venal' });
    expect(some).toEqual(all.filter((f) => f.p.party === 'D' && f.p.bloc === 'farm' && f.p.temper === 'venal').sort((a, b) => LEVELS.findIndex((l) => l.id === a.standing.level) - LEVELS.findIndex((l) => l.id === b.standing.level)));
    expect(some.length).toBeGreaterThan(0);
  });

  it('finds a man by any part of his name, his state or his title', () => {
    const all = everyPolitician(trunk());
    const man = all.find((f) => f.p.title === 'Member')!;
    const family = man.p.name.split(' ').at(-1)!;
    expect(searchPoliticians(all, { ...NO_SEARCH, find: `  ${family.toUpperCase()} ${man.body.toLowerCase()}` })).toContain(man);
    expect(searchPoliticians(all, { ...NO_SEARCH, find: 'tammany' }).map((f) => titleOf(f.p))).toEqual(['Boss']);
    expect(searchPoliticians(all, { ...NO_SEARCH, find: 'zzzz' })).toEqual([]);
  });

  it('sorts by how he stands with you, and filters on it', () => {
    const g = trunk();
    const [paid, wronged] = everyPolitician(g).filter((f) => f.body === 'Ohio' && f.p.title === 'Member' && f.p.temper !== 'principled');
    recordFor(g, paid!.p.key).money = [{ at: monthOf(g), what: 'Cash', amount: 5000, by: 'player' }];
    recordFor(g, wronged!.p.key).money = [{ at: monthOf(g), what: 'Cash', amount: 5000, by: 'player', out: true }];
    const all = everyPolitician(g);
    expect(standingOf(g, 'Ohio', paid!.p).level).toBe('yours');
    expect(searchPoliticians(all, { ...NO_SEARCH, sort: 'warm' })[0]!.p.key).toBe(paid!.p.key);
    expect(searchPoliticians(all, { ...NO_SEARCH, sort: 'cold' })[0]!.p.key).toBe(wronged!.p.key);
    expect(searchPoliticians(all, { ...NO_SEARCH, level: 'yours' }).map((f) => f.p.key)).toEqual([paid!.p.key]);
    expect(searchPoliticians(all, { ...NO_SEARCH, level: 'grudge' }).map((f) => f.p.key)).toEqual([wronged!.p.key]);
  });
});
