import { describe, expect, it, vi } from 'vitest';
import { newRailGame } from './railGame';
import { parseSave, SaveError, stringifySave } from './saveGame';

// A fault none of the checks foresaw, thrown while a save is put right after reading.
vi.mock('./worksPlant', async (load) => ({ ...(await load<typeof import('./worksPlant')>()), withPlant: () => { throw new TypeError("Cannot read properties of undefined (reading 'lon')"); } }));

describe('a saved game that fails in a way no check foresaw', () => {
  it('gives a plain message instead of a crash', () => {
    const raw = stringifySave(newRailGame('trunk-lines-1865', 1));
    let err: unknown;
    try { parseSave(raw); } catch (e) { err = e; }
    expect(err).toBeInstanceOf(SaveError);
    expect((err as Error).message).toMatch(/^This saved game is damaged and could not be opened \(Cannot read properties/);
  });
});
