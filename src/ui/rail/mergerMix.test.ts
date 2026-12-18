import { describe, expect, it } from 'vitest';
import { moveMix, mixTotal, wholeMix, type MixPart } from './MixSliders';
import { mixProblem, rawMix } from './ContractTerms';

const free = () => false;

describe('the payment sliders of a merger offer and a construction contract', () => {
  it('move one part at a time and leave the others where they are', () => {
    let m = { cash: 1, bonds: 0, stock: 0 };
    m = moveMix(m, 'bonds', 0.3, free);
    expect(m).toEqual({ cash: 1, bonds: 0.3, stock: 0 });
    expect(mixTotal(m)).toBe(130);
    expect(wholeMix(m)).toBe(false);
    m = moveMix(m, 'cash', 0.7, free);
    expect(wholeMix(m)).toBe(true);
    expect(moveMix(m, 'stock', 1.4, free).stock).toBe(1);
  });

  it('leave a locked part where it is', () => {
    const lockedBonds = (p: MixPart) => p === 'bonds';
    const m = { cash: 0.2, bonds: 0.3, stock: 0.5 };
    expect(moveMix(m, 'bonds', 0.9, lockedBonds)).toBe(m);
    expect(moveMix(m, 'cash', 0.4, lockedBonds)).toEqual({ cash: 0.4, bonds: 0.3, stock: 0.5 });
  });

  it('show the contract as set, and refuse to let it until it comes to 100%', () => {
    const t = { contractor: 'local', mix: { cash: 1, bonds: 0.2, stock: 0 } };
    expect(rawMix(t)).toEqual({ cash: 1, bonds: 0.2, stock: 0 });
    expect(mixProblem(t)).toMatch(/100%/);
    expect(mixProblem({ mix: { cash: 0.8, bonds: 0.2, stock: 0 } })).toBeNull();
    expect(mixProblem({})).toBeNull();
  });
});
