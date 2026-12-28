import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { endTurn } from './month';
import { parseSave, SaveError, stringifySave } from './saveGame';
import { marketsFit } from './saveReferences';

const TRUNK = 'trunk-lines-1865';

/** A game with works of your own and of others, saved and ready to be spoiled. */
function withWorks(): RailGameState {
  let g = newRailGame(TRUNK, 2);
  g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
  g = endTurn(endTurn(g));
  expect(g.industries).toHaveLength(1);
  expect(g.rivalWorks?.length).toBeGreaterThan(0);
  return g;
}

/** Save the game, let `spoil` change the saved state, and read it back. */
function reload(g: RailGameState, spoil: (state: Record<string, any>) => void): RailGameState {
  const raw = JSON.parse(stringifySave(g));
  spoil(raw.state);
  return parseSave(JSON.stringify(raw));
}

const refused = (g: RailGameState, spoil: (state: Record<string, any>) => void): string => {
  try { reload(g, spoil); } catch (err) {
    expect(err).toBeInstanceOf(SaveError);
    return (err as Error).message;
  }
  throw new Error('the save opened');
};

describe('saved games that point at things this version lacks', () => {
  it('open as they are when nothing is wrong', () => {
    const g = withWorks();
    const back = reload(g, () => {});
    expect(back.industries).toEqual(g.industries);
    expect(back.regionMarkets).toEqual(g.regionMarkets);
  });

  it('turn away works of an unknown kind or size', () => {
    const g = withWorks();
    expect(refused(g, (s) => { s.industries[0].kind = 'zeppelin-yard'; })).toMatch(/works of a kind this version does not have/);
    expect(refused(g, (s) => { s.rivalWorks[0].kind = 'zeppelin-yard'; })).toMatch(/other owners' works of a kind/);
    expect(refused(g, (s) => { s.industries[0].size = 4; })).toMatch(/works of a size this version does not have/);
    expect(refused(g, (s) => { s.rivalWorks[0].size = 9; })).toMatch(/works of a size/);
  });

  it('turn away works in a town the map does not have', () => {
    const g = withWorks();
    expect(refused(g, (s) => { s.industries[0].city = 'atlantis'; })).toMatch(/works in a town this version's map does not have .*atlantis/);
    expect(refused(g, (s) => { s.rivalWorks[0].city = 'atlantis'; })).toMatch(/atlantis/);
  });

  it('turn away track or building to a town the map does not have', () => {
    const g = newRailGame(TRUNK, 4);
    const road = worldOf(g).network.scenario.railroads[0]!;
    g.built = [...g.built, { railroad: road.id, from: 'new-york', to: 'atlantis', miles: 40 }];
    expect(() => parseSave(stringifySave(g))).toThrow(/track to a town this version's map does not have \(atlantis\)/);
  });

  it('open a market ledger made for an older map afresh', () => {
    const g = endTurn(newRailGame(TRUNK, 5));
    expect(g.regionMarkets).toBeDefined();
    const back = reload(g, (s) => {
      for (const good of ['grain', 'coal', 'iron']) {
        const book = s.regionMarkets.goods[good];
        delete book.rows.chicago;
        book.rows.atlantis = book.rows.boston;
      }
    });
    expect(marketsFit(back)).toBe(true);
    expect(back.regionMarkets!.goods.coal.rows.chicago).toBeDefined();
    expect(back.regionMarkets!.goods.coal.rows.atlantis).toBeUndefined();
    const next = endTurn(back);
    expect(next.year * 12 + next.month).toBe(back.year * 12 + back.month + 1);
  });
});
