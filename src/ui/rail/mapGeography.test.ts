import { describe, expect, it } from 'vitest';
import { RAIL_SCENARIOS, enterScenario } from '../../sim/rail/railGame';
import { RIVERS } from '../../sim/rail/rivers';
import { BOUNDS, LAKES, MINOR_RIVERS, PLACES, SEAS, VILLAGES } from './geography';
import { bankVector, evenly, inWater, mapShapes, nearestOnLine, type P } from './mapShapes';
import { RIVER_BANKS } from './riverBanks';

// The water of every map checked against its towns: rivers run somewhere,
// towns stand on dry land, on the bank of their river and not in it.

function shapesFor(id: string) {
  enterScenario(id);
  const cities = RAIL_SCENARIOS.find((s) => s.id === id)!.cities;
  const towns = [
    ...cities.map((c) => ({ at: [c.lon, c.lat] as P, banks: RIVER_BANKS[c.id], station: true })),
    ...[...PLACES, ...VILLAGES].map((p) => ({ at: p.at })),
  ];
  const m = mapShapes({ bounds: BOUNDS, width: 1300, seas: SEAS, lakes: LAKES, rivers: RIVERS, minor: MINOR_RIVERS, towns });
  return { m, cities };
}

/** How far p lies from the line toward the bank: negative when it is on the other side. */
const onBank = (p: P, line: P[], bank: P) => {
  const n = nearestOnLine(p, line);
  return (p[0] - n.at[0]) * bank[0] + (p[1] - n.at[1]) * bank[1];
};

describe.each(RAIL_SCENARIOS.map((s) => s.id))('the map of %s', (id) => {
  it('runs every river into its lake, the sea, a larger river or off the map', () => {
    const { m } = shapesFor(id);
    const off = (p: P) => p[0] < 3 || p[1] < 3 || p[0] > 1297 || p[1] > m.height - 3;
    const loose = [...m.rivers.filter((r) => !r.canal), ...m.minor].filter((r) => !r.mouth && !off(r.line[0]!) && !off(r.line.at(-1)!)).map((r) => r.name);
    expect(loose).toEqual([]);
  });

  it('keeps every town out of the water', () => {
    const { m, cities } = shapesFor(id);
    const water = m.water.map((w) => w.shape);
    // Edge towns are drawn at the border toward the real place, which may be over the sea.
    const wet = cities.filter((c) => !c.edge && inWater(m.project(c.lon, c.lat), water)).map((c) => c.id);
    const wetPlaces = [...PLACES, ...VILLAGES].filter((p) => inWater(m.project(...p.at), water)).map((p) => p.name);
    expect([...wet, ...wetPlaces]).toEqual([]);
  });

  it('puts no town in the middle of a river', () => {
    const { m, cities } = shapesFor(id);
    const wet: string[] = [];
    for (const c of cities.filter((t) => !t.edge)) {
      const p = m.project(c.lon, c.lat);
      // Twin towns facing each other over the river leave it less room.
      const twin = Math.min(...cities.filter((o) => o !== c).map((o) => Math.hypot(...m.project(o.lon, o.lat).map((v, i) => v - p[i]!) as P)));
      for (const r of [...m.rivers.filter((r) => !r.canal), ...m.minor]) {
        const d = nearestOnLine(p, r.line).d;
        if (d < Math.min(1.5, twin * 0.25)) wet.push(`${c.id} in the ${r.name} (${d.toFixed(1)}px)`);
      }
    }
    expect(wet).toEqual([]);
  });

  it('draws each river town on its own bank', () => {
    const { m, cities } = shapesFor(id);
    const wrong: string[] = [];
    for (const c of cities) {
      const p = m.project(c.lon, c.lat);
      for (const [river, bank] of Object.entries(RIVER_BANKS[c.id] ?? {})) {
        const drawn = [...m.rivers, ...m.minor].find((r) => r.name === river);
        if (!drawn || nearestOnLine(p, drawn.line).d > 16) continue;
        if (onBank(p, drawn.line, bankVector(bank)) <= 0.5) wrong.push(`${c.id} drawn off the ${bank} bank of the ${river}`);
        // Crossings are reckoned from the river's course: a town off its line must be on the same bank there.
        const course = RIVERS.find((r) => r.name === river && r.bridge > 0);
        if (!course) continue;
        const raw = course.points.map(([lon, lat]) => m.project(lon, lat));
        if (nearestOnLine(p, raw).d > 1 && onBank(p, raw, bankVector(bank)) < 0) wrong.push(`${c.id} reckoned on the far bank of the ${river}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('draws every river with no sharp corner, away from the towns that pinch it', () => {
    const { m, cities } = shapesFor(id);
    const towns = [...cities.map((c) => m.project(c.lon, c.lat)), ...[...PLACES, ...VILLAGES].map((p) => m.project(...p.at))];
    const sharp: string[] = [];
    for (const r of [...m.rivers.filter((r) => !r.canal), ...m.minor]) {
      const p = evenly(r.line, 1.5);
      for (let i = 2; i < p.length - 2; i++) {
        const a = Math.atan2(p[i]![1] - p[i - 2]![1], p[i]![0] - p[i - 2]![0]);
        const b = Math.atan2(p[i + 2]![1] - p[i]![1], p[i + 2]![0] - p[i]![0]);
        let turn = (Math.abs(b - a) * 180) / Math.PI;
        if (turn > 180) turn = 360 - turn;
        // The last few pixels at a mouth, and the reach beside a town, may bend hard to keep the town on its bank.
        if (turn < 75 || i < 8 || i > p.length - 9 || towns.some((t) => Math.hypot(t[0] - p[i]![0], t[1] - p[i]![1]) < 12)) continue;
        sharp.push(`${r.name} at ${p[i]![0].toFixed(0)},${p[i]![1].toFixed(0)} turns ${turn.toFixed(0)}°`);
        i += 6;
      }
    }
    expect(sharp).toEqual([]);
  });
});
