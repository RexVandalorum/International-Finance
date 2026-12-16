import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { answer, fever, MAX_ANSWERS, REVIVALS } from './indiana';
import { newRailGame, worldOf, type RailNews } from './railGame';

const ID = 'indiana-1840';

describe('Railroad Fever in the hard years', () => {
  it('opens with the neighbours\' roads of the forties on the map and their routes in the record', () => {
    const g = newRailGame(ID, 1);
    const { network } = worldOf(g);
    for (const id of ['michigan-central', 'little-miami', 'mad-river']) expect(g.companies[id], id).toBeDefined();
    expect(network.railroads.get('michigan-central')!.segments.map((s) => s.to)).toEqual(['ypsilanti', 'ann-arbor']);
    // Every town on every revival's route is a town of the map.
    for (const r of REVIVALS) for (const c of r.route) expect(network.cities.has(c), `${r.id} ${c}`).toBe(true);
  });

  it('gets the fever up before the forties are out, still well short of the mania', () => {
    expect(fever(1843)).toBeGreaterThanOrEqual(0.3);
    expect(fever(1843)).toBeLessThan(fever(1850) / 2);
  });

  it('answers lines you open into towns with roads the towns get up themselves', () => {
    const g = newRailGame(ID, 4);
    const road = 'lawrenceburg-indianapolis';
    g.companies[road]!.controller = PLAYER;
    const { network } = worldOf(g);
    const towns = ['madison', 'new-albany', 'lafayette', 'richmond', 'fort-wayne', 'evansville', 'terre-haute', 'indianapolis'];
    for (const a of towns) {
      const at = network.cities.get(a)!;
      // The nearest town to it, which your line comes from.
      const b = [...network.cities.values()].filter((c) => c.id !== a).sort((x, y) => Math.hypot(x.lat - at.lat, x.lon - at.lon) - Math.hypot(y.lat - at.lat, y.lon - at.lon))[0]!;
      g.built.push({ railroad: road, from: b.id, to: a, miles: 20, opened: g.year + (g.month - 1) / 12 });
    }
    const news: RailNews[] = [];
    const before = Object.keys(g.companies).length;
    for (let m = 0; m < 30; m++) {
      answer(g, news);
      g.month += 1;
      if (g.month > 12) { g.month = 1; g.year += 1; }
    }
    const answers = news.filter((n) => /will not leave its trade to the/.test(n.text));
    expect(answers.length).toBeGreaterThan(0);
    expect(answers.length).toBeLessThanOrEqual(MAX_ANSWERS);
    expect(Object.keys(g.companies).length).toBe(before + answers.length);
    // No two answers within half a year of each other: 30 months leave room for five at most.
    expect(answers.length).toBeLessThanOrEqual(5);
  });
});
