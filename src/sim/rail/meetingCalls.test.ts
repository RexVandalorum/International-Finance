import { describe, expect, it } from 'vitest';
import { callsYou } from './board';
import { newRailGame, railStep } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

describe('being called to annual meetings', () => {
  it('is set road by road, and an old save without the setting calls you to every road', () => {
    const g = structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
    delete g.uncalled;
    const [a, b] = Object.keys(g.companies) as [string, string];
    expect(callsYou(g, a)).toBe(true);
    expect(callsYou(g, b)).toBe(true);
    const off = railStep(g, { type: 'meetingCall', railroad: a, call: false });
    expect(callsYou(off, a)).toBe(false);
    expect(callsYou(off, b)).toBe(true);
    // Saying what is already so changes nothing.
    expect(railStep(off, { type: 'meetingCall', railroad: a, call: false })).toBe(off);
    expect(railStep(g, { type: 'meetingCall', railroad: b, call: true })).toBe(g);
    expect(railStep(g, { type: 'meetingCall', railroad: 'no-such-road', call: false })).toBe(g);
    const on = railStep(off, { type: 'meetingCall', railroad: a, call: true });
    expect(callsYou(on, a)).toBe(true);
    expect(on.uncalled).toEqual([]);
  });
});
