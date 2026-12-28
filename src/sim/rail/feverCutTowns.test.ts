import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf } from './railGame';
import { parseSave, readSave, SAVE_FORMAT, SAVE_VERSION, stringifySave } from './saveGame';
import { packGame } from './savePack';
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

describe('towns cut from the Gateway map', () => {
  it('are gone from a new game, with Galion counted at Crestline', () => {
    const { network } = worldOf(newRailGame('gateway-1847', 7));
    for (const id of ['perrysburg', 'galion', 'shelby-oh', 'mishawaka', 'ypsilanti', 'canton']) expect(network.cities.has(id)).toBe(false);
    expect(network.cities.get('crestline')!.population).toBeGreaterThanOrEqual(800);
    expect(network.cities.get('fremont-oh')!.port).toBeUndefined();
    for (const id of ['grand-haven', 'muskegon', 'st-joseph-mi']) expect(network.cities.get(id)?.port).toBe('lake');
  });

  it('come back for a game saved with track to one of them', () => {
    const g = newRailGame('gateway-1847', 7);
    const road = worldOf(g).network.scenario.railroads[0]!;
    g.built = [...(g.built ?? []), { railroad: road.id, from: 'toledo', to: 'perrysburg', miles: 8 }];
    const loaded = parseSave(stringifySave(g));
    expect(loaded.promoted?.map((p) => p.id)).toContain('perrysburg');
    expect(worldOf(loaded).network.cities.get('perrysburg')?.name).toBe('Perrysburg');
    let next = loaded;
    for (let i = 0; i < 2; i++) next = endTurn(next);
    expect(next.year * 12 + next.month).toBeGreaterThan(loaded.year * 12 + loaded.month);
  });
});

describe('a Gateway game saved before the Grand Trunk joined the map', () => {
  it('opens, with the Grand Trunk left off its books', () => {
    const g = newRailGame('gateway-1847', 7);
    // As an older save holds it: no company for the road, and nothing that names it.
    const old = JSON.parse(JSON.stringify(g).replace(/"grand-trunk"/g, '"gone-road"')) as typeof g;
    delete (old.companies as Record<string, unknown>)['gone-road'];
    for (const book of [old.operatingAccrual?.roads, old.constructionAccrual?.roads] as (Record<string, unknown> | undefined)[]) if (book) delete book['gone-road'];
    // Written as the older version wrote it, without this version's checks.
    const loaded = readSave(JSON.parse(JSON.stringify({ format: SAVE_FORMAT, version: SAVE_VERSION, state: packGame(old) })));
    expect(loaded.wound).toContain('grand-trunk');
    expect(loaded.indiana?.done).toContain('revive-grand-trunk');
    expect(endTurn(loaded).companies['grand-trunk']).toBeUndefined();
  });
});
