import { describe, expect, it } from 'vitest';
import { buildNetwork } from '../../sim/rail/network';
import { enterScenario, RAIL_SCENARIOS } from '../../sim/rail/railGame';
import { labelInk, mapLabelInput, mapLabels } from './RailMap';
import { MAP_SCALE } from './geography';
import { dotBox, fontSize, markBoxes, overlaps, spotsAround, textBoxes, type Box, type LabelInput, type LabelLayout, type MapTown } from './mapLabels';

/** Zooms the map is seen at: whole map, towns' names in, villages' names in, and on to the deepest. */
const ZOOMS = [1, 1.2, 1.35, 1.6, 2, 2.4, 3, 4.5, 6];

interface Thing { kind: 'dot' | 'name' | 'mark' | 'fixed'; who: string; box: Box }

/** Everything drawn, rebuilt here from the layout's spots rather than taken from its own list. */
function drawn(input: LabelInput, layout: LabelLayout): Thing[] {
  const { ink } = input;
  const out: Thing[] = [];
  for (const t of input.towns) {
    out.push({ kind: 'dot', who: t.name, box: dotBox(t.x, t.y, (t.r + 1.5) * ink) });
    const at = layout.towns.get(t.id);
    if (at?.spot) for (const box of textBoxes(t.name, t.style, t.x + at.spot.dx * ink, t.y + at.spot.dy * ink, at.spot.anchor, ink)) out.push({ kind: 'name', who: t.name, box });
    for (const box of markBoxes(t, at?.marks ?? [], ink)) out.push({ kind: 'mark', who: `${t.name}'s mark`, box });
  }
  for (const p of input.places) {
    out.push({ kind: 'dot', who: p.name, box: dotBox(p.x, p.y, (p.tier === 1 ? 2 : 1.5) * ink) });
    const at = layout.places.get(p.key);
    if (at) for (const box of textBoxes(p.name, p.tier === 1 ? 'place' : 'village', p.x + at.dx * ink, p.y + at.dy * ink, at.anchor, ink)) out.push({ kind: 'name', who: p.name, box });
  }
  for (const f of input.fixed) {
    if (layout.hidden.has(f.key)) continue;
    const [dx, dy] = layout.moved.get(f.key) ?? [0, 0];
    for (const box of textBoxes(f.text, f.style, f.x + dx, f.y + dy, f.anchor, f.scale ?? 1, layout.turned.get(f.key) ?? f.rotate ?? 0)) out.push({ kind: 'fixed', who: f.text, box });
  }
  return out;
}

/** Names and marks lying on anything else drawn. Two pieces of hand-set text (states, water, rivers, hills) on each other are not counted. */
function clashes(things: Thing[]): string[] {
  const out = new Set<string>();
  const moving = things.filter((t) => t.kind === 'name' || t.kind === 'mark');
  for (const a of moving) {
    for (const b of things) {
      if (a === b || (a.who === b.who && a.kind === b.kind)) continue;
      // A dot under its own name is not possible, but a mark on its own dot would be.
      if (b.kind === 'dot' && (a.who === b.who || a.who === `${b.who}'s mark`)) { if (overlaps(a.box, b.box)) out.add(`${a.who} on its own dot`); continue; }
      if ((b.kind === 'name' || b.kind === 'mark') && moving.indexOf(b) < moving.indexOf(a)) continue;
      if (overlaps(a.box, b.box)) out.add(`${a.who} on ${b.who}`);
    }
  }
  return [...out];
}

/** Whether a town's name has any of its spots round its dot clear of the other dots and the larger towns' names. */
function roomFor(t: MapTown, dots: Thing[], ink = 1): boolean {
  const others = dots.filter((d) => d.who !== t.name);
  return spotsAround(t.r, fontSize(t.style)).some((s) => !textBoxes(t.name, t.style, t.x + s.dx * ink, t.y + s.dy * ink, s.anchor, ink).some((b) => others.some((d) => overlaps(b, d.box))));
}

describe('names and resource marks on the map never lie on one another', () => {
  for (const scenario of RAIL_SCENARIOS) {
    it(scenario.id, () => {
      enterScenario(scenario.id, 0);
      const network = buildNetwork(scenario);
      const found: string[] = [];
      // A map drawn larger is seen whole further out than zoom 1.
      for (const zoom of MAP_SCALE.value > 1 ? [1 / MAP_SCALE.value, ...ZOOMS] : ZOOMS) {
        const ink = labelInk(zoom);
        const layout = mapLabels(network, { ink, zoom });
        for (const c of clashes(drawn(mapLabelInput(network, { ink, zoom }), layout))) found.push(`zoom ${zoom}: ${c}`);
      }
      // As the towns grow through a game, their dots and names grow with them.
      const grown = Object.fromEntries(scenario.cities.map((c) => [c.id, 3]));
      for (const zoom of [1, 2.4, 6]) {
        const ink = labelInk(zoom);
        const layout = mapLabels(network, { ink, zoom, grown });
        for (const c of clashes(drawn(mapLabelInput(network, { ink, zoom, grown }), layout))) found.push(`grown, zoom ${zoom}: ${c}`);
      }
      expect(found).toEqual([]);
    });
  }
});

describe('every town name and mark shows once the map is zoomed in', () => {
  for (const scenario of RAIL_SCENARIOS) {
    it(scenario.id, () => {
      enterScenario(scenario.id, 0);
      const network = buildNetwork(scenario);
      const deepest = ZOOMS.at(-1)!;
      const input = mapLabelInput(network, { ink: labelInk(deepest), zoom: deepest });
      const layout = mapLabels(network, { ink: labelInk(deepest), zoom: deepest });
      const missing = input.towns.filter((t) => !layout.towns.get(t.id)?.spot || layout.towns.get(t.id)!.marks.length < t.marks).map((t) => t.name);
      expect(missing).toEqual([]);
      // The whole map: every great city named that has any room for it between the dots.
      // Their marks may wait for a closer look. Not on the sandbox world maps, whose whole map is a continent.
      if (scenario.id.startsWith('world-')) return;
      const all = 1 / MAP_SCALE.value;
      const whole = mapLabelInput(network, { ink: labelInk(all), zoom: all });
      const first = mapLabels(network, { ink: labelInk(all), zoom: all });
      const unnamed = whole.towns.filter((t) => t.style === 'big' && !first.towns.get(t.id)?.spot).filter((t) => {
        // A larger city may take the only room there is.
        const larger = new Map([...first.towns].filter(([id]) => (whole.towns.find((o) => o.id === id)?.people ?? 0) > t.people).map(([id, l]) => [id, { ...l, marks: [] }]));
        return roomFor(t, drawn(whole, { ...first, towns: larger, places: new Map(), hidden: new Set(whole.fixed.map((f) => f.key)) }), whole.ink);
      }).map((t) => `${t.name} at the whole map`);
      expect(unnamed).toEqual([]);
    });
  }
});
