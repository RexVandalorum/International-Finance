import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildNetwork } from '../../sim/rail/network';
import { enterScenario, RAIL_SCENARIOS } from '../../sim/rail/railGame';
import { eraOf } from '../../sim/rail/era';
import { drawnLines, lineKey, mapSize, RailMap } from './RailMap';
import { FreightMap } from './officeMap';
import type { Bands } from '../../sim/rail/officeBands';

describe('M5 atlas-wide geometry review', () => {
  for (const scenario of RAIL_SCENARIOS) {
    it(scenario.id + ': finite projected rail paths retain their network identities', () => {
      enterScenario(scenario.id, 0);
      const network = buildNetwork(scenario);
      const expected = new Set(scenario.railroads.flatMap(r => r.segments.filter(s => network.cities.has(s.from) && network.cities.has(s.to))
        .map(s => lineKey(r.id, s.from, s.to))));
      const lines = drawnLines(network);
      expect(new Set(lines.map(s => s.key))).toEqual(expected);
      expect(mapSize().width).toBeGreaterThan(0);
      expect(mapSize().height).toBeGreaterThan(0);
      for (const line of lines) {
        expect(line.d, line.key).toMatch(/^M-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+(?:L-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+)+$/);
      }
    });
  }
  it('restores the appropriate country when direct map consumers switch scenarios', () => {
    const first = RAIL_SCENARIOS[0]!, second = RAIL_SCENARIOS[1]!;
    enterScenario(first.id, 0);
    const a = buildNetwork(first), b = buildNetwork(second);
    const aLines = drawnLines(a);
    const aSize = mapSize();
    enterScenario(second.id, 0);
    drawnLines(b);
    expect(eraOf()).toBe(second.id);
    expect(drawnLines(a)).toEqual(aLines);
    expect(eraOf()).toBe(first.id);
    expect(mapSize()).toEqual(aSize);
  });
  it('uses a finite full-country frame for an empty Statistician Office plate', () => {
    const scenario = RAIL_SCENARIOS[1]!;
    const network = buildNetwork(scenario);
    const bands: Bands = { unit: 'tons', bands: [], beyond: [], towns: [], drawn: 0 };
    const markup = renderToStaticMarkup(createElement(FreightMap, { network, bands, name: 'Empty freight' }));
    const view = markup.match(/viewBox="([^"]+)"/)?.[1]?.split(' ').map(Number) ?? [];
    expect(view).toHaveLength(4);
    expect(view.every(Number.isFinite)).toBe(true);
    expect(view[2]).toBeGreaterThan(0);
    expect(view[3]).toBeGreaterThan(0);
    expect(eraOf()).toBe(scenario.id);
  });
  it('labels a non-American map using its own region and places wide pick paths behind the painted rails', () => {
    const scenario = RAIL_SCENARIOS[1]!;
    const network = buildNetwork(scenario);
    const markup = renderToStaticMarkup(createElement(RailMap, { network, selection: null, route: null, onSelect: () => {} }));
    expect(markup).toContain('aria-label="Railroad map of ' + scenario.region + '"');
    const line = drawnLines(network)[0]!;
    const pick = markup.indexOf('data-pick-key="' + line.key + '"');
    const ink = markup.indexOf('data-track-key="' + line.key + '"');
    expect(pick).toBeGreaterThanOrEqual(0);
    expect(ink).toBeGreaterThan(pick);
    expect(markup.slice(pick, markup.indexOf('</path>', pick))).toContain('pointer-events="stroke"');
  });
});
