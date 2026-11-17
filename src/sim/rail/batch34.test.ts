import { describe, expect, it } from 'vitest';
import { freeDigit } from '../../ui/rail/Dock';
import { park, parkedNow, unpark } from '../../ui/rail/parked';

describe('the dock', () => {
  it('pins a dropped road to the first number key that is free, 1 to 9 and then 0', () => {
    expect(freeDigit({})).toBe('1');
    expect(freeDigit({ 1: { kind: 'railroad', id: 'a' }, 2: { kind: 'view', id: 'b' } })).toBe('3');
    const all = Object.fromEntries(['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => [d, { kind: 'railroad' as const, id: d }]));
    expect(freeDigit(all)).toBe('0');
    expect(freeDigit({ ...all, 0: { kind: 'railroad', id: 'z' } })).toBe('');
  });

  it('keeps one chip for each parked window, and lets it go when restored', () => {
    const restore = () => {};
    park({ key: 'w', title: 'Erie', restore });
    park({ key: 'w', title: 'Erie Railroad', restore });
    park({ key: 'm', title: 'Grain', restore });
    expect(parkedNow().map((p) => p.title)).toEqual(['Erie Railroad', 'Grain']);
    unpark('w');
    unpark('w');
    expect(parkedNow().map((p) => p.key)).toEqual(['m']);
    unpark('m');
  });
});
