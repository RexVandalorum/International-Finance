import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { endTurn } from './month';

describe('towns cut from the Railroad Fever map', () => {
  it('come back for a game saved with track to one of them', () => {
    const g = newRailGame('indiana-1840', 7);
    const road = worldOf(g).network.scenario.railroads[0]!;
    // A line built to Brownsburg before the town was cut, as a 0.1.0 save holds it.
    g.built = [...(g.built ?? []), { railroad: road.id, from: 'indianapolis', to: 'brownsburg', miles: 16 }];
    const loaded = parseSave(stringifySave(g));
    expect(loaded.promoted?.map((p) => p.id)).toEqual(['brownsburg']);
    const { network } = worldOf(loaded);
    expect(network.cities.get('brownsburg')?.name).toBe('Brownsburg');
    let next = loaded;
    for (let i = 0; i < 3; i++) next = endTurn(next);
    expect(next.year * 12 + next.month).toBeGreaterThan(loaded.year * 12 + loaded.month);
  });

  it('stay away from a new game', () => {
    const g = parseSave(stringifySave(newRailGame('indiana-1840', 7)));
    expect(g.promoted ?? []).toEqual([]);
  });
});
