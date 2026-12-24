import { describe, expect, it } from 'vitest';
import { baronFx, combine, fxLines, TRAIT_FX } from './baronFx';
import type { PlayerProfile } from './player';

const who = (p: Partial<PlayerProfile>) => ({ player: { traits: [], ...p } as PlayerProfile });

describe('baron effects table', () => {
  it('keeps the old sums for backgrounds and traits together, with their pairings on top', () => {
    expect(baronFx(who({ background: 'contractor', traits: ['builder'] }), 'build')).toBeCloseTo(0.81 * 0.95);
    expect(baronFx(who({ background: 'clerk', traits: ['builder', 'pennyPincher'] }), 'running')).toBeCloseTo(0.97 * 1.03 * 0.93);
    expect(baronFx(who({ background: 'broker', traits: ['railroader'] }), 'tradeEdge')).toBeCloseTo(0.0025);
    expect(baronFx(who({ background: 'speculator', traits: ['railroader'] }), 'tradeEdge')).toBeCloseTo(0.0025);
    expect(Math.min(0.2, baronFx(who({ background: 'broker', traits: ['speculator'] }), 'marginDown'))).toBeCloseTo(0.1);
    expect(Math.min(0.2, baronFx(who({ background: 'broker' }), 'marginDown'))).toBeCloseTo(0.15);
    expect(Math.min(0.2, baronFx(who({}), 'marginDown'))).toBeCloseTo(0.2);
    expect(baronFx(who({ traits: ['upright', 'politician', 'secretive'] }), 'fade')).toBeCloseTo(2 * 0.5 * 0.75);
    expect(baronFx(who({ background: 'foreign', traits: ['politician'] }), 'lobby')).toBeCloseTo(1.2 * 1.15);
  });
  it('is neutral with no baron', () => {
    expect(baronFx({}, 'build')).toBe(1);
    expect(baronFx({}, 'bond')).toBe(0);
    expect(combine([], 'marginDown')).toBe(Infinity);
  });
  it('writes a line for every effect', () => {
    for (const fx of Object.values(TRAIT_FX)) for (const l of fxLines(fx)) expect(l).toMatch(/^[A-Z][^:;]+$/);
  });
});
