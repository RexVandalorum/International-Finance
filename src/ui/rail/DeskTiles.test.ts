import { describe, expect, it } from 'vitest';
import { dropAt, type Tile } from './DeskTiles';

// Two tiles to a row, 100 wide and 50 tall, with the wealth tile across the top.
const box = (left: number, top: number, w = 100) => ({ left, right: left + w, top, bottom: top + 50 });
const order: Tile[] = ['wealth', 'spending', 'politics', 'staff', 'orders'];
const boxes = new Map<Tile, ReturnType<typeof box>>([
  ['wealth', box(0, 0, 200)], ['spending', box(0, 60)], ['politics', box(100, 60)], ['staff', box(0, 120)], ['orders', box(100, 120)],
]);

describe('dragging desk tiles', () => {
  it('moves a tile up a row onto the tile it is over', () => {
    expect(dropAt(order, 'orders', 50, 80, boxes)?.order).toEqual(['wealth', 'orders', 'spending', 'politics', 'staff']);
  });
  it('waits for the middle of a neighbour on the same row', () => {
    expect(dropAt(order, 'spending', 130, 80, boxes)).toBeNull();
    expect(dropAt(order, 'spending', 170, 80, boxes)?.order).toEqual(['wealth', 'politics', 'spending', 'staff', 'orders']);
  });
  it('can take the place of a wide tile', () => {
    expect(dropAt(order, 'staff', 150, 20, boxes)?.order).toEqual(['staff', 'wealth', 'spending', 'politics', 'orders']);
  });
  it('does not swap back with the tile it just passed', () => {
    expect(dropAt(order, 'orders', 50, 80, boxes, 'spending')).toBeNull();
  });
  it('leaves the order alone between tiles', () => {
    expect(dropAt(order, 'staff', 150, 55, boxes)).toBeNull();
  });
});
