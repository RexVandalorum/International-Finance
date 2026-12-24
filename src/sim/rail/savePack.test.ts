import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from './railGame';
import { makeSave, parseSave, readSave, stringifySave, SAVE_FORMAT, SAVE_VERSION } from './saveGame';
import { packRows, unpackRows } from './savePack';

describe('smaller saves', () => {
  it('gives back the rows it was given, with a field missing where it was missing', () => {
    const rows = [{ year: 1890, revenue: { coal: 5, grain: 0 }, net: -2.25 }, { year: 1891, revenue: { coal: 7 }, net: 3, renewal: 4 }];
    const packed = packRows(rows);
    expect(packed.fields).toEqual(['year', 'revenue.coal', 'revenue.grain', 'net', 'renewal']);
    expect(unpackRows(JSON.parse(JSON.stringify(packed)))).toEqual(rows);
    expect(unpackRows(rows)).toBe(rows);
  });

  it('names the fields of the accounts once, and reads saves made before it did', () => {
    let g = newRailGame('gateway-1847', 3, { name: 'A' });
    for (let i = 0; i < 14; i++) g = railStep(g, { type: 'endTurn' });
    const before = structuredClone(g);
    const raw = stringifySave(g);
    expect(g).toEqual(before);
    const plain = JSON.stringify({ format: SAVE_FORMAT, version: SAVE_VERSION, state: g });
    expect(raw.length).toBeLessThan(plain.length * 0.9);
    expect(parseSave(raw).companies).toEqual(g.companies);
    expect(parseSave(plain).companies).toEqual(g.companies);
    expect(readSave(makeSave(g)).companies).toEqual(g.companies);
  });

  it('turns away accounts that do not unpack into accounts', () => {
    const save = JSON.parse(stringifySave(railStep(newRailGame('gateway-1847', 3, { name: 'A' }), { type: 'endTurn' })));
    const id = Object.keys(save.state.companies)[0]!;
    save.state.companies[id].accounts = { fields: ['year', '__proto__'], rows: [[1890, 1]] };
    expect(() => readSave(save)).toThrow(/damaged/);
    save.state.companies[id].accounts = { fields: ['year', 'half'], rows: ['x'] };
    expect(() => readSave(save)).toThrow(/damaged/);
  });
});
