import { describe, expect, it } from 'vitest';
import { historyOf } from './history';
import { indiana1840 } from './scenarios/indiana1840';
import { gateway1847 } from './scenarios/gateway1847';
import { south1865 } from './scenarios/south1865';
import { nyCentral1853 } from './scenarios/nyCentral1853';
import { pacificRace1864 } from './scenarios/pacificRace1864';
import { railwayMania1844 } from './scenarios/railwayMania1844';
import { trunkLines1865 } from './scenarios/trunkLines1865';

describe('company histories', () => {
  const scenarios = [indiana1840, gateway1847, south1865, nyCentral1853, pacificRace1864, railwayMania1844, trunkLines1865];

  it('gives every historical road in every scenario a history, in order of date', () => {
    for (const sc of scenarios) {
      for (const rr of sc.railroads) {
        const h = historyOf(rr.id, rr.name);
        expect(h, `${sc.id}: ${rr.id}`).toBeDefined();
        expect(h!.milestones.length, rr.id).toBeGreaterThanOrEqual(2);
        const years = h!.milestones.map(([y]) => y);
        expect([...years].sort((a, b) => a - b), rr.id).toEqual(years);
        for (const [, text] of h!.milestones) expect(text.trim().length, rr.id).toBeGreaterThan(0);
      }
    }
  });

  it('follows the New York Central under its new name', () => {
    expect(historyOf('utica-schenectady', 'New York Central Railroad')).toBe(historyOf('ny-central'));
    expect(historyOf('utica-schenectady')).not.toBe(historyOf('ny-central'));
  });

  it('has nothing for a road the player founds', () => {
    expect(historyOf('player-1', 'Lake Shore Line')).toBeUndefined();
  });
});
