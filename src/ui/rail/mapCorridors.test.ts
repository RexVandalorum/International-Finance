import { describe, expect, it } from 'vitest';
import { layoutCorridorLanes, offsetCorridorPath, type Corridor, type Point } from './mapCorridors';

const corridor = (a: string, b: string, aAt: Point, bAt: Point, roads: string[], locked = false): Corridor =>
  ({ id: [a, b].sort().join('~'), a, b, aAt, bAt, roads, locked });

describe('M2 corridor lanes', () => {
  it('maintains order through a diagonal flip, independently of inputs or segment direction', () => {
    const ab = corridor('a', 'b', [0, 25], [20, 7], ['z', 'a']);
    const bc = corridor('b', 'c', [20, 7], [35, -15], ['a', 'z']);
    const lanes = layoutCorridorLanes([ab, bc]);
    const left = lanes.get(ab.id)!, right = lanes.get(bc.id)!;
    for (const road of ['a', 'z']) expect(left.get(road)!.b).toEqual(right.get(road)!.a);
    expect(left.get('a')!.b).not.toEqual(left.get('z')!.b);
    expect(left.get('a')!.offset[1] * right.get('a')!.offset[1]).toBeGreaterThan(0);
    expect(layoutCorridorLanes([{ ...bc, roads: ['z', 'a'] }, { ...ab, roads: ['a', 'z'] }])).toEqual(lanes);
    const reversed = layoutCorridorLanes([{ ...bc, a: bc.b, b: bc.a, aAt: bc.bAt, bAt: bc.aAt }, ab]);
    expect(reversed.get(bc.id)!.get('a')!.b).toEqual(left.get('a')!.b);
  });

  it('tapers a continuing road when another road joins or leaves', () => {
    const ab = corridor('a', 'b', [0, 0], [40, 0], ['a', 'b']);
    const bc = corridor('b', 'c', [40, 0], [80, 0], ['b']);
    const lanes = layoutCorridorLanes([ab, bc]);
    const shared = lanes.get(ab.id)!.get('b')!;
    const single = lanes.get(bc.id)!.get('b')!;
    expect(shared.b).toEqual(single.a);
    expect(single.a).toEqual([40, 1.75]);
    expect(single.b).toEqual([80, 0]);
    expect(lanes.get(ab.id)!.get('a')!.b).toEqual([40, -3.5]);
    const path = offsetCorridorPath([bc.aAt, bc.bAt], single, true);
    expect(path).toEqual([[40, 1.75], [48, 0], [80, 0]]);
    expect(offsetCorridorPath([bc.bAt, bc.aAt], single, false)).toEqual([...path].reverse());
  });

  it('leaves ambiguous branches, sharp reversals and protected stations unjoined', () => {
    const ab = corridor('a', 'b', [0, 0], [40, 0], ['a', 'b']);
    const bc = corridor('b', 'c', [40, 0], [80, 0], ['b']);
    const bd = corridor('b', 'd', [40, 0], [40, 40], ['b']);
    for (const lanes of [
      layoutCorridorLanes([ab, bc, bd]),
      layoutCorridorLanes([ab, { ...bc, locked: true }]),
      layoutCorridorLanes([ab, bc], id => id !== 'b'),
      layoutCorridorLanes([ab, { ...bc, bAt: [20, 10] }]),
    ]) {
      expect(lanes.get(ab.id)!.get('b')!.b).toEqual([40, 3.5]);
    }
  });

  it('can constrain an endpoint to dry land without breaking the join', () => {
    const ab = corridor('a', 'b', [0, 0], [40, 0], ['a', 'b']);
    const bc = corridor('b', 'c', [40, 0], [80, 0], ['b']);
    const lanes = layoutCorridorLanes([ab, bc], () => true, (_id, center) => center);
    expect(lanes.get(ab.id)!.get('b')!.b).toEqual([40, 0]);
    expect(lanes.get(bc.id)!.get('b')!.a).toEqual([40, 0]);
  });

  it('handles coincident points and bounds shoulders on short legs', () => {
    const ab = corridor('a', 'b', [0, 0], [0, 0], ['a', 'b']);
    expect(layoutCorridorLanes([ab]).get(ab.id)!.get('a')!.a.every(Number.isFinite)).toBe(true);
    expect(offsetCorridorPath([[0, 0], [1, 0]], { offset: [0, 0], a: [0, 2], b: [1, 2] }, true))
      .toEqual([[0, 2], [.4, 0], [.6, 0], [1, 2]]);
  });
});
