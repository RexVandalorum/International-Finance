import { describe, expect, it } from 'vitest';
import { daysIn, urgentNews } from './Clock';

describe('the clock', () => {
  it('knows the length of each month', () => {
    expect(daysIn(1865, 2)).toBe(28);
    expect(daysIn(1868, 2)).toBe(29);
    expect(daysIn(1865, 4)).toBe(30);
    expect(daysIn(1865, 12)).toBe(31);
  });

  it('stops for big news and not for routine', () => {
    expect(urgentNews([{ kind: 'season', text: 'The ice is out.' }])).toBeNull();
    expect(urgentNews([{ kind: 'building', text: "Jay Gould's Erie applies for a charter to build from Buffalo." }])).toBeNull();
    expect(urgentNews([{ kind: 'rivals', text: 'Daniel Drew opens a rate war on the Erie.' }])).not.toBeNull();
    expect(urgentNews([{ kind: 'scandal', text: 'The Sun names you.' }])).not.toBeNull();
  });
});
