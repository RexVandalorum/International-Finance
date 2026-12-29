import { describe, expect, it } from 'vitest';
import { avoidWater, curveRail, longestWaterRun, roundRailCorners, type Shore } from './waterways';

type P = [number, number];

const inside = (p: P, ring: P[]) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/** Points every pixel along the polyline. */
const walk = (pts: P[]): P[] => pts.slice(1).flatMap((b, i) => {
  const a = pts[i]!;
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
  return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] as P);
});

describe('track round the water', () => {
  const lake: P[] = [[40, 40], [60, 40], [60, 60], [40, 60]];

  it('goes round a lake that lies across the straight line', () => {
    const shores: Shore[] = [{ ring: lake, waterInside: true }];
    const line = avoidWater([[0, 50], [100, 48]], shores);
    expect(line.length).toBeGreaterThan(2);
    expect(line[0]).toEqual([0, 50]);
    expect(line.at(-1)).toEqual([100, 48]);
    expect(walk(line).some((p) => inside(p, lake))).toBe(false);
  });

  it('leaves a line that misses the water alone', () => {
    expect(avoidWater([[0, 10], [100, 10]], [{ ring: lake, waterInside: true }])).toEqual([[0, 10], [100, 10]]);
  });

  it('keeps to the land of an island in a sea', () => {
    // A bay cut into the island's east side: the line from north to south goes round it on land.
    const island: P[] = [[0, 0], [100, 0], [100, 40], [30, 40], [30, 60], [100, 60], [100, 100], [0, 100]];
    const line = avoidWater([[80, 20], [80, 80]], [{ ring: island, waterInside: false }]);
    expect(line.length).toBeGreaterThan(2);
    expect(walk(line).every((p) => inside(p, island))).toBe(true);
  });

  it('bridges water too narrow to go round', () => {
    const river: P[] = [[48, 0], [52, 0], [52, 100], [48, 100]];
    expect(avoidWater([[0, 50], [100, 50]], [{ ring: river, waterInside: true }])).toHaveLength(2);
  });
  it('counts a continuous crossing even when it is split into many small pieces', () => {
    const shores: Shore[] = [{ ring: lake, waterInside: true }];
    const path: P[] = Array.from({ length: 51 }, (_, i) => [i * 2, 50]);
    expect(longestWaterRun(path, shores)).toBeCloseTo(20);
    const repaired = avoidWater(path, shores);
    expect(longestWaterRun(repaired, shores)).toBeLessThan(.03);
    expect(repaired[0]).toEqual(path[0]);
    expect(repaired.at(-1)).toEqual(path.at(-1));
  });

  it('does not cut a curve back over a lake after a dry detour', () => {
    const shores: Shore[] = [{ ring: lake, waterInside: true }];
    const path: P[] = [[30, 50], [39, 39], [61, 39], [70, 50]];
    expect(longestWaterRun(path, shores)).toBe(0);
    const rounded = roundRailCorners(path, shores);
    expect(longestWaterRun(rounded, shores)).toBeLessThan(.03);
    expect(rounded[0]).toEqual(path[0]);
    expect(rounded.at(-1)).toEqual(path.at(-1));
  });

  it('keeps water holes as land and avoids a bay inside an island', () => {
    const outer: P[] = [[-10, -10], [110, -10], [110, 110], [-10, 110]];
    const island: P[] = [[0, 0], [100, 0], [100, 40], [30, 40], [30, 60], [100, 60], [100, 100], [0, 100]];
    const shores: Shore[] = [{ ring: outer, holes: [island], waterInside: true }];
    const line = avoidWater([[80, 20], [80, 80]], shores);
    expect(longestWaterRun(line, shores)).toBeLessThan(.03);
    expect(line.length).toBeGreaterThan(2);
  });

  it('retains a possible ferry between separate islands instead of inventing a link', () => {
    const outer: P[] = [[-10, -10], [110, -10], [110, 110], [-10, 110]];
    const islandA: P[] = [[0, 0], [30, 0], [30, 80], [0, 80]];
    const islandB: P[] = [[60, 0], [90, 0], [90, 80], [60, 80]];
    const path: P[] = [[15, 40], [75, 40]];
    expect(avoidWater(path, [{ ring: outer, holes: [islandA, islandB], waterInside: true }])).toEqual(path);
  });

  it('retains an offshore shared endpoint and finds a nearby land approach', () => {
    const shores: Shore[] = [{ ring: lake, waterInside: true }];
    const path: P[] = [[42, 50], [82, 50]];
    const line = avoidWater(path, shores);
    expect(line[0]).toEqual(path[0]);
    expect(line.at(-1)).toEqual(path.at(-1));
    expect(longestWaterRun(line, shores)).toBeLessThan(6);
  });

  it('curves through a stop instead of turning a corner there', () => {
    const stop: P = [50, 20];
    const line = curveRail([[0, 50], stop, [100, 50]], [], (p) => p[0] === 50 && p[1] === 20);
    expect(line).toContainEqual(stop);
    const i = line.findIndex((p) => p[0] === 50 && p[1] === 20);
    const turn = (a: P, b: P, c: P) => {
      let d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
      return d > Math.PI ? 2 * Math.PI - d : d;
    };
    expect(turn(line[i - 1]!, line[i]!, line[i + 1]!)).toBeLessThan(0.2);
    for (let j = 1; j < line.length - 1; j++) expect(turn(line[j - 1]!, line[j]!, line[j + 1]!)).toBeLessThan(0.35);
  });
});
