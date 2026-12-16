import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf } from './railGame';

// worldOf hands back its last world while nothing it is made from has changed:
// a change made in place to the same state must still give a new one.
describe('the world kept between calls', () => {
  it('is the same world while nothing changes', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    expect(worldOf(g)).toBe(worldOf(g));
  });

  it('follows track, stops, names and mergers changed in place', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    const rr = worldOf(g).network.scenario.railroads.find((r) => r.segments.length)!;
    const seg = rr.segments[0]!;
    const before = worldOf(g);
    (g.built ??= []).push({ railroad: rr.id, from: seg.from, to: seg.to, miles: seg.miles + 1, opened: g.year });
    const built = worldOf(g);
    expect(built).not.toBe(before);
    g.built[0]!.stops = ['Somewhere'];
    const stopped = worldOf(g);
    expect(stopped).not.toBe(built);
    (g.renamed ??= {})[rr.id] = { name: 'The Renamed Road', short: 'Renamed' };
    const renamed = worldOf(g);
    expect(renamed).not.toBe(stopped);
    expect(renamed.network.railroads.get(rr.id)!.name).toBe('The Renamed Road');
    g.renamed[rr.id] = { name: 'Renamed Again', short: 'Again' };
    expect(worldOf(g).network.railroads.get(rr.id)!.name).toBe('Renamed Again');
    const other = worldOf(g).network.scenario.railroads.find((r) => r.id !== rr.id)!;
    (g.merged ??= {})[other.id] = rr.id;
    expect(worldOf(g).network.railroads.has(other.id)).toBe(false);
  });
});
