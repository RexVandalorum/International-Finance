import { describe, expect, it } from 'vitest';
import { adviceMonth, ADVICE_SKILL, BUSY_DENSITY } from './advice';
import { densityKey } from './operations';
import { newRailGame, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { shellCost, strikesOf } from './shell';
import { LAWYERS_COST } from './shellFounding';
import { smoothPath } from '../../ui/rail/RailMap';

const SCENARIO = 'trunk-lines-1865';

function rich(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 3));
  g.cash = 5_000_000;
  return g;
}

describe('a second construction company', () => {
  it('can be organized after an exposé, at a higher price and a harder reckoning', () => {
    let g = railStep(rich(), { type: 'organizeShell', name: 'Crédit Lacustre' });
    g.shell!.exposed = true;
    g.shell!.closedYear = g.year;
    expect(strikesOf(g)).toBe(1);
    const first = shellCost(g);
    g.shell!.strikes = 0;
    // The straw man doubles the lawyers' bill.
    expect(first - shellCost({ ...g, pastShells: [], shell: undefined })).toBe(LAWYERS_COST);
    const next = railStep(g, { type: 'organizeShell', name: 'Straw Man & Co.' });
    expect(next.shell!.name).toBe('Straw Man & Co.');
    expect(next.shell!.strikes).toBe(1);
    expect(next.pastShells![0]!.name).toBe('Crédit Lacustre');
  });
});

describe('advice from your officers', () => {
  it('a capable chief engineer asks for double track on a busy stretch, a poor one says nothing', () => {
    const g = rich();
    const id = [...worldOf(g).network.railroads.values()].find((r) => r.segments.some((s) => !s.double))!.id;
    const c = g.companies[id]!;
    c.controller = 'player';
    c.treasury = 10_000_000;
    const seg = worldOf(g).network.railroads.get(id)!.segments.find((s) => !s.double)!;
    g.density[densityKey(id, seg.from, seg.to)] = BUSY_DENSITY * 2;
    const officer = { name: 'Herman Haupt', post: 'engineer' as const, temper: 'builder', salary: 8000, patience: 3, hired: 1865 };
    const good = structuredClone(g);
    good.companies[id]!.execs = { engineer: { ...officer, skill: 0.9 } };
    const news: RailNews[] = [];
    adviceMonth(good, news);
    expect(news.some((n) => n.kind === 'advice' && n.tab === 'construction' && /second track/.test(n.text))).toBe(true);
    // He does not write again next month.
    const again: RailNews[] = [];
    good.month += 1;
    adviceMonth(good, again);
    expect(again).toHaveLength(0);
    const poor = structuredClone(g);
    poor.companies[id]!.execs = { engineer: { ...officer, skill: ADVICE_SKILL - 0.1 } };
    const quiet: RailNews[] = [];
    adviceMonth(poor, quiet);
    expect(quiet).toHaveLength(0);
  });
});

describe('the map', () => {
  it('smooths a line without sharp turns', () => {
    const gentle = smoothPath([[0, 0], [10, 0], [20, 3], [30, 9]]);
    expect(gentle.startsWith('M0.0,0.0')).toBe(true);
    expect(gentle.split('L').length).toBeGreaterThan(6);
    // A zigzag is straightened rather than drawn as an S.
    expect(smoothPath([[0, 0], [10, 0], [10, 10], [20, 10]]).split('L')).toHaveLength(2);
  });
});
