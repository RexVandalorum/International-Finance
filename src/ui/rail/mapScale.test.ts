import { describe, expect, it } from 'vitest';
import { enterScenario } from '../../sim/rail/railGame';
import { MAP_SCALE } from './geography';
import { labelInk, mapSize } from './RailMap';

// Nick (Dec 29 2026): the Japan map was cramped. Its long, thin islands lie
// across a frame drawn the width of every other map, so it is drawn larger.
describe('the map of Japan is drawn larger than the others', () => {
  it('spreads its land half as wide again, and its names stay their usual size on screen', () => {
    enterScenario('germany-1844', 0);
    expect(MAP_SCALE.value).toBe(1);
    expect(mapSize().width).toBe(1300);
    enterScenario('japan-1881', 0);
    expect(MAP_SCALE.value).toBe(1.5);
    expect(mapSize().width).toBe(1950);
    // The whole map seen at once is zoom 1/1.5: names drawn 1.5 times larger in map units.
    expect(labelInk(1 / 1.5)).toBe(1.5);
    expect(labelInk(1)).toBe(1);
    enterScenario('germany-1844', 0);
    expect(labelInk(0.5)).toBe(1);
  });
});
