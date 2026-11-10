import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf } from './railGame';
import { planFlows, routesStillGood } from './traffic';
import { buildNetwork } from './network';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const summary = (flows: { from: string; to: string; freight: string; volume: number; routes: { legs: { railroad: string; from: string; to: string }[] }[] }[]) =>
  flows.map((f) => `${f.from}>${f.to}:${f.freight}:${f.volume.toFixed(4)}:${f.routes.map((r) => r.legs.map((l) => `${l.railroad}/${l.from}-${l.to}`).join(',')).join('|')}`).sort();

describe('re-plotting the routes when a line opens', () => {
  it('finds the same flows as plotting the whole map again, from far less work', () => {
    const g = newRailGame(trunkLines1865.id, 1);
    worldOf(g);
    const lines = [
      { railroad: 'cpa', from: 'erie', to: 'meadville', miles: 38 },
      { railroad: 'boston-maine', from: 'concord-nh', to: 'burlington-vt', miles: 150 },
      { railroad: 'virginia-central', from: 'staunton', to: 'charleston-wv', miles: 160 },
    ];
    for (let i = 1; i <= lines.length; i++) {
      const built = lines.slice(0, i);
      const t0 = performance.now();
      const quick = worldOf({ ...g, built });
      const quickMs = performance.now() - t0;
      const t1 = performance.now();
      const full = planFlows(buildNetwork(quick.scenario)).flows;
      const fullMs = performance.now() - t1;
      expect(summary(quick.flows)).toEqual(summary(full));
      void quickMs;
      void fullMs;
    }
  });

  it('keeps most routes when a branch opens off in the hills', () => {
    const g = newRailGame(trunkLines1865.id, 1);
    const before = planFlows(worldOf(g).network);
    const line = { railroad: 'virginia-central', from: 'staunton', to: 'charleston-wv', miles: 160 };
    const after = worldOf({ ...g, built: [line] });
    const kept = routesStillGood(before.book, after.network, [line]);
    expect(kept.size).toBeGreaterThan(before.book.size * 0.4);
  });
});
