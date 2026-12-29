import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { newRailGame, RAIL_SCENARIOS } from '../../sim/rail/railGame';
import { PoliticianFinder } from './PoliticianFinder';

describe('the politician finder', () => {
  it('draws in every scenario with a filter for the state, the title and how a man stands', () => {
    for (const sc of RAIL_SCENARIOS) {
      const html = renderToStaticMarkup(createElement(PoliticianFinder, { game: newRailGame(sc.id, 3), act: () => {}, onSelect: () => {} }));
      expect(html, sc.id).toContain('Any Title');
      expect(html, sc.id).toContain('Any Standing');
      expect(html.match(/pol-tile"/g)?.length, sc.id).toBe(8);
    }
  }, 60_000);
});
