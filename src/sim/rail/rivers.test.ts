import { describe, expect, it } from 'vitest';
import { bridgesFor, survey } from './building';
import { worldOf } from './railGame';

const { network } = worldOf({ scenarioId: 'trunk-lines-1865' });
const city = (id: string) => network.cities.get(id)!;

describe('rivers and towns', () => {
  it('makes a new line pay to bridge a river', () => {
    expect(bridgesFor(city('pittsburgh'), city('columbus')).map((b) => b.name)).toContain('Ohio River');
    expect(bridgesFor(city('indianapolis'), city('st-louis')).map((b) => b.name)).toContain('Mississippi River');
    expect(bridgesFor(city('cleveland'), city('columbus'))).toEqual([]);
    expect(bridgesFor(city('chicago'), city('fort-wayne'))).toEqual([]);
  });

  it('adds the bridge to the bid', () => {
    const s = survey(network, 'indianapolis', 'st-louis')!;
    expect(s.bridges).toContain('Mississippi River');
    const plain = survey(network, 'indianapolis', 'springfield')!;
    expect(plain.bridges).toEqual([]);
    expect(s.cost).toBeGreaterThan(4_000_000);
  });

  it('puts industry towns on the map to build to', () => {
    expect(city('titusville').industry).toBe('oil');
    expect(city('titusville').town).toBe(true);
    expect(survey(network, 'erie', 'titusville')).not.toBeNull();
  });
});
