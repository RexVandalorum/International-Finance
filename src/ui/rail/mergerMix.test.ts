import { describe, expect, it } from 'vitest';
import { setPart, togglePart } from './MergerMix';

const ALL = { cash: true, bonds: true, stock: true };
const sum = (m: { cash: number; bonds: number; stock: number }) => m.cash + m.bonds + m.stock;

describe('the sliders of a merger offer', () => {
  it('always add to the whole price, and leave alone the parts already set', () => {
    let m = { cash: 0, bonds: 0, stock: 1 };
    m = setPart(m, 'cash', 0.3, ALL);
    expect(m).toEqual({ cash: 0.3, bonds: 0, stock: 0.7 });
    m = setPart(m, 'bonds', 0.2, ALL);
    expect(m.cash).toBeCloseTo(0.3);
    expect(m.bonds).toBeCloseTo(0.2);
    expect(m.stock).toBeCloseTo(0.5);
    // More than the shares can give up comes out of the bonds next.
    m = setPart(m, 'cash', 0.9, ALL);
    expect(m.stock).toBeCloseTo(0);
    expect(m.bonds).toBeCloseTo(0.1);
    expect(sum(m)).toBeCloseTo(1);
    // Lowering one hands the difference to the shares.
    m = setPart(m, 'cash', 0.4, ALL);
    expect(m.stock).toBeCloseTo(0.5);
    expect(sum(m)).toBeCloseTo(1);
  });

  it('gives an unticked part to the others', () => {
    const m = togglePart({ cash: 0.3, bonds: 0.2, stock: 0.5 }, 'bonds', false);
    expect(m.bonds).toBe(0);
    expect(sum(m)).toBeCloseTo(1);
    expect(setPart({ cash: 0, bonds: 0, stock: 1 }, 'stock', 0.4, { cash: false, bonds: false, stock: true })).toEqual({ cash: 0, bonds: 0, stock: 1 });
  });
});
