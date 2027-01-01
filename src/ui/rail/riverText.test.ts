import { describe, expect, it } from 'vitest';
import { evenly, type P } from './mapShapes';
import { riverSpots } from './riverText';

// A river's name runs along its river and stands beside it, never on it.

const SIZE = 9;

/** How far the text's middle stands off the line, and whether any of the line runs through the letters. */
function clearOf(line: P[], s: { x: number; y: number; rotate: number }, width: number) {
  const r = (s.rotate * Math.PI) / 180;
  const along: P = [Math.cos(r), Math.sin(r)];
  const down: P = [-along[1], along[0]];
  return !evenly(line, 1).some(([x, y]) => {
    const u = (x - s.x) * along[0] + (y - s.y) * along[1];
    const v = (x - s.x) * down[0] + (y - s.y) * down[1];
    return Math.abs(u) < width / 2 && v > -0.72 * SIZE - 0.8 && v < 0.24 * SIZE + 0.8;
  });
}

describe('a river name', () => {
  it('lies along a level river, just above it where it was set above', () => {
    const line: P[] = [[0, 100], [300, 100]];
    const [s] = riverSpots(line, [150, 90], 60, SIZE);
    expect(s!.rotate).toBe(0);
    expect(s!.y).toBeLessThan(100);
    expect(s!.y).toBeGreaterThan(94);
    expect(Math.abs(s!.x - 150)).toBeLessThan(20);
    expect(clearOf(line, s!, 60)).toBe(true);
  });

  it('turns with a river running at a slant, and reads upright', () => {
    const line: P[] = [[0, 300], [300, 0]];
    const spots = riverSpots(line, [160, 160], 60, SIZE);
    expect(spots.length).toBeGreaterThan(0);
    for (const s of spots) {
      expect(s.rotate).toBeCloseTo(-45, 0);
      expect(clearOf(line, s, 60)).toBe(true);
    }
  });

  it('keeps off a winding river on every spot it offers', () => {
    const line: P[] = [...Array(60).keys()].map((i) => [i * 6, 150 + Math.sin(i / 5) * 25]);
    const spots = riverSpots(line, [180, 140], 50, SIZE);
    expect(spots.length).toBeGreaterThan(2);
    for (const s of spots) {
      expect(Math.abs(s.rotate)).toBeLessThanOrEqual(90);
      expect(clearOf(line, s, 50)).toBe(true);
    }
  });

  it('is not written where another river runs through it', () => {
    const line: P[] = [[0, 100], [300, 100]];
    const other = evenly([[150, 60], [150, 100]], 2);
    for (const s of riverSpots(line, [150, 90], 60, SIZE, [], other)) {
      expect(Math.abs(s.x - 150) > 30 || s.y > 100).toBe(true);
    }
  });
});
