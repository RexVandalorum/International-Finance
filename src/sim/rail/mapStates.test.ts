import { describe, expect, it } from 'vitest';
import { CONGRESS, LEGISLATURES, mapStates } from './politics';
import { newRailGame, RAIL_SCENARIOS, worldOf } from './railGame';
import { gateway1847 } from './scenarios/gateway1847';
import { indiana1840 } from './scenarios/indiana1840';
import { nyCentral1853 } from './scenarios/nyCentral1853';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const houses = () => Object.keys(LEGISLATURES).filter((k) => k !== CONGRESS).sort();

describe("each scenario's legislatures", () => {
  for (const s of RAIL_SCENARIOS) {
    for (const sandbox of [false, true]) {
      it(`${s.id}${sandbox ? ' sandbox' : ''}: only the states on its map sit, with ${s.id.startsWith('railway') ? 'Parliament' : 'Congress'}`, () => {
        const g = newRailGame(s.id, 3, sandbox ? { sandbox: { rivals: 4, roadKind: 'random', roads: 6 } } : undefined);
        const onMap = new Set([...worldOf(g).network.cities.values()].filter((c) => !c.edge).map((c) => c.state));
        expect(houses().length).toBeGreaterThan(0);
        for (const st of houses()) expect(onMap.has(st), `${st} is off the ${s.id} map`).toBe(true);
        expect(LEGISLATURES[CONGRESS]).toBeDefined();
        expect(Object.keys(g.legislatures).sort()).toEqual(Object.keys(LEGISLATURES).sort());
        expect(mapStates(s.id)).not.toBeNull();
      });
    }
  }

  it('Railroad Fever sits only Indiana and its neighbours', () => {
    newRailGame(indiana1840.id, 1);
    expect(houses()).toEqual(['Illinois', 'Indiana', 'Kentucky', 'Michigan', 'Ohio']);
  });

  it('the Gateway to Chicago leaves out the eastern seaboard and the off-map termini, and sits Canada West\'s parliament', () => {
    newRailGame(gateway1847.id, 1);
    expect(houses()).toEqual(['Canada', 'Illinois', 'Indiana', 'Iowa', 'Kentucky', 'Michigan', 'Missouri', 'New York', 'Ohio', 'Pennsylvania', 'Virginia', 'Wisconsin']);
  });

  it('the New York Central sits New Jersey, and has no western or southern houses', () => {
    newRailGame(nyCentral1853.id, 1);
    expect(LEGISLATURES['New Jersey']).toBeDefined();
    for (const st of ['Indiana', 'Illinois', 'Michigan', 'Kentucky', 'Virginia', 'Maryland', 'Maine', 'Wisconsin', 'Missouri']) expect(LEGISLATURES[st], st).toBeUndefined();
  });

  it('the trunk line wars stop at Wilmington and Trenton, so Delaware and New Jersey sit', () => {
    const g = newRailGame(trunkLines1865.id, 1);
    const w = worldOf(g).network;
    expect(w.cities.get('wilmington')?.state).toBe('Delaware');
    expect(w.railroads.get('pwb')!.segments.map((s) => [s.from, s.to])).toEqual([['philadelphia', 'wilmington'], ['wilmington', 'baltimore']]);
    expect(LEGISLATURES.Delaware).toBeDefined();
    expect(w.railroads.get('camden-amboy')!.segments.map((s) => [s.from, s.to])).toEqual([['philadelphia', 'trenton'], ['trenton', 'new-york']]);
    expect(LEGISLATURES['New Jersey']).toBeDefined();
  });
});
