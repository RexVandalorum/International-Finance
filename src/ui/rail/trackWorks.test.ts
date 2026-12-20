import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { newRailGame, railStep, worldOf } from '../../sim/rail/railGame';
import { RailMap, upgradeDone } from './RailMap';

const SCENARIO = 'trunk-lines-1865';

describe('a second track or steel going down on a line already built', () => {
  it('is drawn over the line itself, not as a new line between the cities', () => {
    let g = newRailGame(SCENARIO, 5);
    g.companies['harlem']!.controller = 'player';
    g.companies['harlem']!.treasury = 5_000_000;
    g.companies['harlem']!.stakes = {};
    g.holdings['harlem'] = Math.round(g.companies['harlem']!.shares * 0.6);
    const seg = worldOf(g).network.railroads.get('harlem')!.segments[0]!;
    g = railStep(g, { type: 'upgrade', railroad: 'harlem', from: seg.from, to: seg.to, kind: 'double' });
    const p = g.projects.find((x) => x.upgrade === 'double')!;
    expect(p).toBeTruthy();
    const html = renderToStaticMarkup(createElement(RailMap, { network: worldOf(g).network, selection: null, route: null, onSelect: () => {}, projects: g.projects }));
    expect(html).toContain('works-double');
    expect(html).toContain('Laying a second track, 0% done');
    // No straight dashed project line for the upgrade.
    expect(html).not.toContain('class="project-line"');
  });

  it('measures progress from what has been spent', () => {
    expect(upgradeDone({ spent: 0, cost: 100, miles: 10 }, false)).toBe(0);
    expect(upgradeDone({ spent: 50, cost: 100, miles: 10 }, false)).toBe(0.5);
    expect(upgradeDone({ spent: 150, cost: 100, miles: 10 }, false)).toBe(1);
    expect(upgradeDone({ spent: 50, cost: 100, miles: 10, stalled: true }, true)).toBe(0.5);
    expect(upgradeDone({ spent: 50, cost: 100, miles: 10 }, true)).toBe(0.5);
    expect(upgradeDone({ spent: 0, cost: 100, miles: 10 }, true)).toBe(0);
  });
});
