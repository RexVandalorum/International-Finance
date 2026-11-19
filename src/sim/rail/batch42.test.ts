import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { eraScale } from './sandbox';
import { trunkLines1865 } from './scenarios/trunkLines1865';

/** A year's gross on the whole map, opened on the calendar given. */
const grossIn = (calendar?: number): { g: RailGameState; gross: number } => {
  let g = newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt', sandbox: calendar ? { calendar } : undefined });
  const before = Object.fromEntries(Object.entries(g.companies).map(([id, c]) => [id, c.results.length]));
  for (let m = 0; m < 12; m++) g = railStep(g, { type: 'endTurn' });
  let gross = 0;
  for (const [id, c] of Object.entries(g.companies)) for (const r of c.results.slice(before[id] ?? 0)) gross += r.gross;
  return { g, gross };
};

describe('traffic scaled to the year the game opens', () => {
  it('follows the census and the growth in trade per head', () => {
    expect(eraScale('us', 1865, 1865)).toBe(1);
    expect(eraScale('us', 1865, 1840)).toBeGreaterThan(0.25);
    expect(eraScale('us', 1865, 1840)).toBeLessThan(0.45);
    expect(eraScale('us', 1865, 1900)).toBeGreaterThan(1.5);
    expect(eraScale('us', 1865, 1930)).toBe(2);
  });

  it('leaves a game opened in its own year alone', () => {
    expect(newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt' }).eraScale).toBeUndefined();
  });

  it('carries less in 1840 and more in 1900, with the old roads\' debts to match', () => {
    const base = grossIn();
    const early = grossIn(1840);
    const late = grossIn(1900);
    expect(early.gross / base.gross).toBeLessThan(0.6);
    expect(late.gross / base.gross).toBeGreaterThan(1.4);
    const bonds = (g: RailGameState) => Object.values(g.companies).reduce((s, c) => s + c.bonds, 0);
    expect(bonds(newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt', sandbox: { calendar: 1840 } }))).toBeLessThan(bonds(newRailGame(trunkLines1865.id, 5, { baron: 'vanderbilt' })));
  });
});
