import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from './railGame';
import { PLAYER } from './control';
import { armyLotProblem, ruinOf } from './reconstruction';
import { lotsOf } from './townLots';
import { BACKGROUND_IDS } from './backgrounds';
import { STATE_FACTS } from './states';
import { LEGISLATURES } from './politics';
import { FREIGHT_LABEL } from './traffic';

describe('the Reconstruction South', () => {
  const game = () => newRailGame('south-1865', 11, { baron: 'mahone' });

  it('opens in May 1865 with the war\'s wreck on the roads and the Southern houses sitting', () => {
    const g = game();
    expect([g.year, g.month]).toEqual([1865, 5]);
    expect(g.news[0]!.text).toMatch(/^May 1865/);
    expect(ruinOf(g, 'charleston-savannah')).toBeGreaterThan(0.5);
    expect(ruinOf(g, 'louisville-nashville')).toBe(0);
    expect(LEGISLATURES.Georgia).toBeDefined();
    expect(LEGISLATURES.Texas).toBeDefined();
    expect(STATE_FACTS.Mississippi?.opposition).toBe('Conservative');
    expect(FREIGHT_LABEL.grain).toBe('Cotton and grain');
    expect(BACKGROUND_IDS).toContain('planter');
  });

  it('puts the wrecked lines back over the months, and keeps the roads alive while it does', () => {
    let g = game();
    const before = ruinOf(g, 'south-carolina-rr');
    for (let i = 0; i < 18 && !g.finished; i++) g = railStep(g, { type: 'endTurn' });
    expect(ruinOf(g, 'south-carolina-rr')).toBeLessThan(before);
    // No road is wound up while it is still rebuilding.
    expect(Object.keys(g.companies).length).toBeGreaterThan(45);
  });

  it('sells the army\'s engines and cars to a road you run, on a note it pays monthly', () => {
    let g = game();
    while (g.month < 8) g = railStep(g, { type: 'endTurn' });
    const road = Object.entries(g.companies).find(([, c]) => c.controller === PLAYER)![0];
    expect(armyLotProblem(g, road)).toBeNull();
    const engines = g.companies[road]!.tech!.engines;
    g = railStep(g, { type: 'armyLot', road });
    expect(g.companies[road]!.tech!.engines).toBeGreaterThan(engines);
    expect(g.companies[road]!.armyNotes).toHaveLength(1);
  });

  it('gives the planter land rather than money', () => {
    const g = newRailGame('south-1865', 3, { name: 'Wade Hampton Pryor', background: 'planter', home: 'charleston' });
    expect(g.cash).toBe(100_000);
    expect(lotsOf(g).some((h) => h.city === 'charleston')).toBe(true);
    expect(lotsOf(g).reduce((s, h) => s + h.paid, 0)).toBeGreaterThan(150_000);
  });

  it('lets you put every gang on a wrecked road you run', () => {
    let g = game();
    const road = Object.entries(g.companies).find(([id, c]) => c.controller === PLAYER && ruinOf(g, id) > 0)![0];
    g = railStep(g, { type: 'rushRebuild', road, on: true });
    expect(g.rushing).toContain(road);
  });
});
