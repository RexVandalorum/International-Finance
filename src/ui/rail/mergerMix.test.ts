import { describe, expect, it } from 'vitest';
import { moveMix, type MixPart } from './MixSliders';

const free = () => false;
const sum = (m: { cash: number; bonds: number; stock: number }) => m.cash + m.bonds + m.stock;

describe('the payment sliders of a merger offer and a construction contract', () => {
  it('always add to the whole, taking the difference from shares, then bonds, then cash', () => {
    let m = { cash: 0, bonds: 0, stock: 1 };
    m = moveMix(m, 'cash', 0.3, free);
    expect(m).toEqual({ cash: 0.3, bonds: 0, stock: 0.7 });
    m = moveMix(m, 'bonds', 0.2, free);
    expect(m.cash).toBeCloseTo(0.3);
    expect(m.bonds).toBeCloseTo(0.2);
    expect(m.stock).toBeCloseTo(0.5);
    // More than the shares can give up comes out of the bonds next.
    m = moveMix(m, 'cash', 0.9, free);
    expect(m.stock).toBeCloseTo(0);
    expect(m.bonds).toBeCloseTo(0.1);
    expect(sum(m)).toBeCloseTo(1);
    // Lowering one hands the difference to the shares.
    m = moveMix(m, 'cash', 0.4, free);
    expect(m.stock).toBeCloseTo(0.5);
    expect(sum(m)).toBeCloseTo(1);
  });

  it('leaves a locked part where it is and lets the others take only what it leaves', () => {
    const lockedBonds = (p: MixPart) => p === 'bonds';
    let m = moveMix({ cash: 0.2, bonds: 0.3, stock: 0.5 }, 'cash', 0.9, lockedBonds);
    expect(m.bonds).toBeCloseTo(0.3);
    expect(m.cash).toBeCloseTo(0.7);
    expect(m.stock).toBeCloseTo(0);
    m = moveMix(m, 'stock', 0.4, lockedBonds);
    expect(m.bonds).toBeCloseTo(0.3);
    expect(m.cash).toBeCloseTo(0.3);
    expect(sum(m)).toBeCloseTo(1);
  });

  it('will not move when every other part is locked', () => {
    const m = { cash: 0.2, bonds: 0.3, stock: 0.5 };
    expect(moveMix(m, 'cash', 0.6, (p) => p !== 'cash')).toBe(m);
  });
});
