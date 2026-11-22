import { describe, expect, it } from 'vitest';
import { avoidWater, type Shore } from './waterways';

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
});
