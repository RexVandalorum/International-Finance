import { describe, expect, it } from 'vitest';
import { buildNetwork } from '../../sim/rail/network';
import { enterScenario, RAIL_SCENARIOS } from '../../sim/rail/railGame';
import { townByName, townsOnRoute } from '../../sim/rail/towns';

import { drawnLines, lineKey, project } from './RailMap';

/** Map units a drawn line may pass a stop by: rounding the bend, and its lane beside a shared corridor's other roads. */
const NEAR = 6;

/** How far a point lies from a drawn path. */
function offPath(d: string, [x, y]: [number, number]): number {
  const pts = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1]!;
    const [qx, qy] = pts[i]!;
    const dx = qx - px, dy = qy - py;
    const f = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px + f * dx - x, py + f * dy - y));
  }
  return best;
}

/** Every stop a line's drawing passes too far from. */
function misses(scenario: (typeof RAIL_SCENARIOS)[number]): string[] {
      const network = buildNetwork(scenario);
      const drawn = new Map(drawnLines(network).map((l) => [l.key, l.d]));
      const misses: string[] = [];
      for (const road of scenario.railroads) {
        for (const s of road.segments) {
          const d = drawn.get(lineKey(road.id, s.from, s.to));
          const a = network.cities.get(s.from), b = network.cities.get(s.to);
          if (!d || !a || !b || a.inset || a.edge || b.edge) continue;
          for (const name of s.stops ?? []) {
            const town = townByName(name, [s.junction?.at ?? [a.lon, a.lat], [b.lon, b.lat]]);
            if (!town) continue;
            const off = offPath(d, project(town.at[0], town.at[1]));
            if (off > NEAR) misses.push(`${road.id} ${s.from}-${s.to} passes ${name} ${off.toFixed(1)} away`);
          }
        }
      }
      return misses;
}

describe('the map draws each line through the villages the game stops it at', () => {
  for (const scenario of RAIL_SCENARIOS) {
    it(scenario.id, () => {
      enterScenario(scenario.id, 0);
      expect(misses(scenario)).toEqual([]);
    });
    it(scenario.id + ', with every line stopping at the villages on its way', () => {
      enterScenario(scenario.id, 0);
      const plain = buildNetwork(scenario);
      // As a line built through the villages would be, with the villages the game picks for it.
      const railroads = scenario.railroads.map((r) => ({ ...r, segments: r.segments.map((s) => s.junction || s.stops ? s
        : { ...s, stops: townsOnRoute(plain, s.from, s.to, 'villages').map(({ town }) => town.name) }) }));
      expect(misses({ ...scenario, railroads })).toEqual([]);
    });
  }
});
