import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { steelTrainGain } from './steelGain';
import { trunkLines1865 } from './scenarios/trunkLines1865';

/** A few months into the trunk-line game, so the roads have traffic on the books. */
function running(): RailGameState {
  let g = newRailGame(trunkLines1865.id, 3);
  for (let i = 0; i < 4; i++) g = railStep(g, { type: 'endTurn' });
  return g;
}

describe('what heavier trains on steel are worth', () => {
  it('is nothing while the engines are light enough for iron', () => {
    const g = running();
    const id = 'erie';
    g.companies[id]!.tech = { ...g.companies[id]!.tech!, engines: 3.4 };
    expect(steelTrainGain(g, id)(100)).toBe(0);
  });

  it('pays when heavy engines are held back by iron, more for more miles, until they run unhindered', () => {
    const g = running();
    const id = 'erie';
    g.companies[id]!.tech = { engines: 4.5, cars: 4, shops: 4 };
    const t0 = performance.now();
    const gain = steelTrainGain(g, id);
    const ms = performance.now() - t0;
    const rr = worldOf(g).network.railroads.get(id)!;
    const miles = rr.segments.reduce((s, x) => s + x.miles, 0);
    console.log(`gain on 100 miles ${Math.round(gain(100))}, whole road ${Math.round(gain(miles))}, ${Math.round(ms)} ms`);
    expect(gain(100)).toBeGreaterThan(0);
    expect(gain(200)).toBeGreaterThan(gain(100));
    expect(gain(miles)).toBe(gain(miles * 2));
  });
});
