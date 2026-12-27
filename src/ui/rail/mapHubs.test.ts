import { describe, expect, it } from 'vitest';
import { layoutHubApproaches, type HubTrack } from './mapHubs';
import type { Point } from './mapCorridors';

const center = (id: string): Point | undefined => id === 'hub' ? [0, 0] : undefined;
const track = (key: string, to: string, points: Point[]): HubTrack => ({ key, from: 'hub', to, points });
const east = track('a', 'east', [[0, 0], [20, 0], [80, 0]]);
const east2 = track('b', 'east2', [[0, 0], [20, 0], [80, 0]]);
const west = track('c', 'west', [[0, 0], [-20, 0], [-80, 0]]);
const sample = (points: Point[], x: number) => points.find(p => Math.abs(p[0] - x) < 1e-6)!;

describe('M3 localized station approaches', () => {
  it('fans coincident approaches apart and returns to their original paths', () => {
    const tracks = [east, east2, west];
    const before = JSON.stringify(tracks);
    const result = layoutHubApproaches(tracks, center);
    const a = result.get('a')!, b = result.get('b')!;
    expect(a[0]).toEqual([0, 0]);
    expect(b[0]).toEqual([0, 0]);
    expect(sample(b, 17)[1] - sample(a, 17)[1]).toBeCloseTo(5.5);
    expect(sample(a, 32)).toEqual([32, 0]);
    expect(a.at(-1)).toEqual([80, 0]);
    expect(result.get('c')).toEqual(west.points);
    expect(JSON.stringify(tracks)).toBe(before);
    expect(layoutHubApproaches([west, east2, east], center)).toEqual(result);
  });

  it('joins both ends of a short line without modifying their middle course', () => {
    const main = track('m', 'other', [[0, 2], [10, 2], [20, 2]]);
    const otherTracks = [
      east, west, main,
      { key: 'd', from: 'other', to: 'north', points: [[20, 0], [20, -40]] as Point[] },
      { key: 'e', from: 'other', to: 'south', points: [[20, 0], [20, 40]] as Point[] },
    ];
    const result = layoutHubApproaches(otherTracks, id => id === 'other' ? [20, 0] : center(id));
    const line = result.get('m')!;
    expect(line[0]).toEqual([0, 0]);
    expect(line.at(-1)).toEqual([20, 0]);
    expect(line).toContainEqual([10, 2]);
    expect(line.every(p => p.every(Number.isFinite))).toBe(true);
  });

  it('leaves ordinary corridor pairs and locked or protected stations unchanged', () => {
    expect(layoutHubApproaches([east, east2], center).get('a')).toEqual(east.points);
    expect(layoutHubApproaches([east, { ...east2, locked: true }, west], center).get('b')).toEqual(east2.points);
    expect(layoutHubApproaches([east, east2, west], () => undefined).get('a')).toEqual(east.points);
  });

  it('groups bearings across the angle wrap and handles reversed path direction', () => {
    const one = track('a', 'west1', [[0, 0], [-30, .1], [-80, .1]]);
    const two = { key: 'b', from: 'west2', to: 'hub', points: [[-80, -.1], [-30, -.1], [0, 0]] as Point[] };
    const result = layoutHubApproaches([one, two, { ...east2, key: 'c' }], center);
    expect(result.get('a')!.length).toBeGreaterThan(one.points.length);
    expect(result.get('b')!.length).toBeGreaterThan(two.points.length);
    expect(result.get('b')!.at(-1)).toEqual([0, 0]);
    expect(result.get('b')![0]).toEqual([-80, -.1]);
  });

  it('reduces a fan rather than moving a dry route into water', () => {
    const wet = (p: Point) => p[0] > 0 && p[1] > 1;
    const result = layoutHubApproaches([east, east2, west], center, wet);
    const line = result.get('b')!;
    expect(line.every(p => !wet(p))).toBe(true);
    expect(sample(line, 17)[1]).toBeGreaterThan(0);
    expect(sample(line, 17)[1]).toBeLessThanOrEqual(1);
  });

  it('uses the existing local shore router when the center correction alone crosses water', () => {
    const shifted = track('a', 'east', [[0, 4], [20, 4], [80, 4]]);
    const wet = (p: Point) => p[0] > 2 && p[0] < 20 && p[1] < 3;
    let calls = 0;
    const result = layoutHubApproaches([shifted, east2, west], center, wet, points => {
      calls++;
      return [points[0]!, [1, 4], points.at(-1)!];
    });
    expect(calls).toBeGreaterThan(0);
    expect(result.get('a')![0]).toEqual([0, 0]);
    expect(result.get('a')!.at(-1)).toEqual([80, 4]);
  });
});
