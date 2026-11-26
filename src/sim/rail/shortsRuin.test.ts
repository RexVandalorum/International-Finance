import { describe, expect, it } from 'vitest';
import { INSTRUMENTS, listed } from './exchange';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { anyAssets, checkRuin, closableShorts, overdrawn } from './shortfall';
import { shortEquity, shortOf } from './street';

const start = () => newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
const stock = (g: RailGameState) => INSTRUMENTS.find((i) => i.kind === 'stock' && listed(g, i))!;

/** Short of a stock, with no shares, possessions or banker left: only the short stands between you and ruin. */
function shortAndOverdrawn(): { g: RailGameState; id: string } {
  const g0 = start();
  const id = stock(g0).id;
  const g = structuredClone(railStep(g0, { type: 'sellShort', id, lots: 10 }));
  g.holdings = {};
  g.exchange!.held = {};
  if (g.personal) g.personal.owned = {};
  g.cash = -Math.floor(shortEquity(g.exchange!, id) / 4);
  return { g, id };
}

describe('bankruptcy with shorts open', () => {
  it('counts a short with money held against it as something to realise', () => {
    const { g, id } = shortAndOverdrawn();
    expect(overdrawn(g)).toBe(true);
    expect(closableShorts(g)).toEqual([id]);
    expect(anyAssets(g)).toBe(true);
    checkRuin(g, []);
    expect(g.ruined).toBeFalsy();
    expect(g.finished).toBe(false);
  });

  it('lets you buy in the short to square the account instead of going bankrupt', () => {
    const { g, id } = shortAndOverdrawn();
    const after = railStep(g, { type: 'coverShort', id, lots: shortOf(g, id)!.lots });
    expect(shortOf(after, id)).toBeUndefined();
    expect(after.cash).toBeGreaterThan(0);
    expect(after.finished).toBe(false);
    expect(after.ruined).toBeFalsy();
  });

  it('still ends the game when the short is underwater and there is nothing else', () => {
    const { g, id } = shortAndOverdrawn();
    // The price has run far against you: buying back costs more than the broker holds.
    g.exchange!.prices[id] = g.exchange!.prices[id]! * 3;
    expect(shortEquity(g.exchange!, id)).toBeLessThan(0);
    expect(closableShorts(g)).toEqual([]);
    checkRuin(g, []);
    expect(g.ruined).toBe(true);
  });
});
