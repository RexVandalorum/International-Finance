import { describe, expect, it } from 'vitest';
import { laneKey, laneOf } from './carriage';
import { PLAYER } from './control';
import { validAction } from './actionValidation';
import { bandsOf, type Band } from './officeBands';
import { OPENING_VIEW, type OfficeView, type Step } from './officeBooks';
import { MOST_PLATES, plateName, plateOf, toKeep } from './officePlates';
import { segmentDensity } from './operations';
import { newRailGame, railStep, worldOf, type RailAction, type RailGameState } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { carriedAt, officePage } from './statistician';

/** The Erie and the Harlem in hand for four months. The Erie hauls most of its long freight at a loss. */
const play = (): RailGameState => {
  let s = newRailGame('trunk-lines-1865', 7);
  const hold = () => { for (const id of ['erie', 'harlem']) { s.companies[id]!.controller = PLAYER; s.companies[id]!.receivership = 0; } };
  hold();
  for (let i = 0; i < 4; i++) { s = railStep(s, { type: 'endTurn' }); hold(); }
  return s;
};
const game = play();
const { network } = worldOf(game);
const erie: Step = { k: 'road', id: 'erie' };
const gross: Step = { k: 'gross' };
const view = (path: Step[], more: Partial<OfficeView> = {}): OfficeView => ({ ...OPENING_VIEW, path, period: { unit: 'month' }, ...more });
const bands = (path: Step[], more: Partial<OfficeView> = {}) => bandsOf(game, network, carriedAt(game, view(path, more)));
const total = (list: Band[]) => list.reduce((s, b) => s + b.size, 0);

describe('traffic on the map', () => {
  it('lies along the road’s own line, and nowhere is there more of it than went over the line', () => {
    const freight = bands([erie])!;
    const riders = bands([erie, gross, { k: 'freight', id: 'passengers' }])!;
    expect(freight.unit).toBe('tons');
    expect(riders.unit).toBe('riders');
    let [drawn, real] = [0, 0];
    for (const s of network.railroads.get('erie')!.segments) {
      const of = (list: Band[]) => list.find((b) => b.road === 'erie' && b.from === s.from && b.to === s.to)?.size ?? 0;
      const went = segmentDensity(game.density, 'erie', s);
      expect(of(freight.bands) + of(riders.bands), `${s.from} to ${s.to}`).toBeLessThanOrEqual(went * 1.02 + 1);
      drawn += of(freight.bands) + of(riders.bands);
      real += went;
    }
    // The small lanes that are lumped together have no place on it, and the page says how much has.
    expect(drawn).toBeGreaterThan(real * 0.5);
    expect(freight.drawn).toBeGreaterThan(0.5);
    expect(freight.drawn).toBeLessThanOrEqual(1);
  });

  it('marks what cost more to haul than it paid, and names the largest lanes', () => {
    const { bands: list } = bands([erie])!;
    const [cell] = carriedAt(game, view([erie]));
    const losing = new Set(cell!.lanes.filter(([, x]) => x.c > x.r).map(([k]) => k));
    expect(losing.size).toBeGreaterThan(0);
    expect(list.some((b) => b.lost > 0)).toBe(true);
    for (const b of list) {
      expect(b.lost).toBeLessThanOrEqual(b.size + 1e-6);
      expect(b.top.length).toBeLessThanOrEqual(3);
      expect(b.top.reduce((s, t) => s + t.size, 0)).toBeLessThanOrEqual(b.size + 1e-6);
      if (b.top.every((t) => losing.has(t.lane))) expect(b.lost).toBeGreaterThan(0);
    }
  });

  it('shows the rest of a lane’s way on other roads, and both its ends', () => {
    const lane = game.companies['erie']!.topFlows.map((f) => ({ f, key: laneKey(f.from, f.to, f.freight) }))
      .find(({ f }) => f.freight !== 'passengers' && [f.from, f.to].some((c) => !network.railroads.get('erie')!.segments.some((s) => s.from === c || s.to === c)))!;
    const { freight } = laneOf(lane.key);
    const b = bands([erie, gross, { k: 'freight', id: freight }, { k: 'lane', id: lane.key }])!;
    expect(b.beyond.length).toBeGreaterThan(0);
    expect(b.beyond.every((x) => x.road !== 'erie')).toBe(true);
    expect(b.towns.map((t) => t.id)).toEqual(expect.arrayContaining([lane.f.from, lane.f.to]));
    expect(b.drawn).toBe(1);
    // A page of many lanes stays on the road's own.
    expect(bands([erie])!.beyond).toEqual([]);
  });

  it('has the local business by stretch, to the dollar', () => {
    const b = bands([erie, gross, { k: 'local' }])!;
    expect(b.unit).toBe('money');
    expect(total(b.bands)).toBe(game.companies['erie']!.results.at(-1)!.revenue.local);
    const one = b.bands[0]!;
    expect(bands([erie, gross, { k: 'local' }, { k: 'stretch', id: `${one.from}>${one.to}` }])!.bands).toEqual([one]);
  });

  it('has a road’s books on the shelf of whoever runs it, wherever they are looked for', () => {
    const at = officePage(game, network, view([{ k: 'road', id: 'pennsylvania' }]));
    expect(at.view.path).toEqual([{ k: 'rivals' }, { k: 'road', id: 'pennsylvania' }]);
    expect(officePage(game, network, view([{ k: 'rivals' }, erie])).view.path).toEqual([erie]);
  });

  it('is there only for traffic of your own, and is the first picture where the page is about nothing else', () => {
    const map = (path: Step[]) => officePage(game, network, view(path)).map;
    expect(map([])).toBe('also');
    expect(map([erie])).toBe('also');
    expect(map([erie, gross])).toBe('also');
    expect(map([erie, gross, { k: 'freight', id: 'coal' }])).toBe('first');
    expect(map([erie, gross, { k: 'local' }])).toBe('first');
    for (const path of [[erie, { k: 'interest' }], [erie, { k: 'expenses' }], [{ k: 'road', id: 'pennsylvania' }], [{ k: 'worth' }], [{ k: 'barons' }], [{ k: 'towns' }]] as Step[][]) {
      expect(map(path), JSON.stringify(path)).toBeUndefined();
      expect(carriedAt(game, view(path)), JSON.stringify(path)).toEqual([]);
    }
  });
});

const keep = (s: RailGameState, name: string, v: OfficeView) => railStep(s, { type: 'plate', do: 'keep', name, view: v });

describe('your atlas', () => {
  it('keeps a page under a name, once, and moves, renames and drops it', () => {
    let s = keep(game, '  The   Erie ', view([erie]));
    expect(s.plates).toEqual([{ id: 1, name: 'The Erie', view: view([erie]) }]);
    expect(keep(s, 'Again', view([erie]))).toBe(s);
    expect(keep(s, '   ', view([]))).toBe(s);
    s = keep(s, 'Both', view([]));
    s = keep(s, 'Both, on the map', view([], { picture: 'map' }));
    const names = () => s.plates!.map((p) => p.name);
    s = railStep(s, { type: 'plate', do: 'move', id: 3, by: -1 });
    expect(names()).toEqual(['The Erie', 'Both, on the map', 'Both']);
    expect(railStep(s, { type: 'plate', do: 'move', id: 1, by: -1 })).toBe(s);
    s = railStep(s, { type: 'plate', do: 'rename', id: 1, name: 'My road' });
    s = railStep(s, { type: 'plate', do: 'drop', id: 3 });
    expect(names()).toEqual(['My road', 'Both']);
    expect(plateOf(s, view([erie]))?.name).toBe('My road');
    // A new one never takes the number of another.
    s = keep(s, 'Worth', view([{ k: 'worth' }]));
    expect(new Set(s.plates!.map((p) => p.id)).size).toBe(3);
    for (let i = 0; i < 40; i++) s = keep(s, `Plate ${i}`, view([erie], { period: { unit: 'one', year: 1800 + i } }));
    expect(s.plates).toHaveLength(MOST_PLATES);
  });

  it('is no move in the game, and can be done when the game is over', () => {
    const s = keep(game, 'The Erie', view([erie]));
    const { plates, ...rest } = s;
    expect(plates).toHaveLength(1);
    expect(rest).toEqual({ ...game, plates: undefined } as unknown as typeof rest);
    const { plates: after, ...next } = railStep(s, { type: 'endTurn' });
    expect(after).toEqual(plates);
    expect(JSON.stringify(next)).toBe(JSON.stringify(railStep(game, { type: 'endTurn' })));
    expect(keep({ ...game, finished: true }, 'At the end', view([])).plates).toHaveLength(1);
  });

  it('goes with the save, and a damaged one is turned away', () => {
    const s = keep(keep(game, 'The Erie', view([erie], { split: 'account', beside: { road: 'harlem' } })), 'All years', view([], { picture: 'map', period: { unit: 'one', year: 1865 } }));
    expect(parseSave(stringifySave(s)).plates).toEqual(s.plates);
    expect(parseSave(stringifySave(game)).plates).toBeUndefined();
    const raw = JSON.parse(stringifySave(s)) as { state?: RailGameState } & RailGameState;
    const held = raw.state ?? raw;
    for (const bad of [{ id: 1, name: 'x' }, { id: 1, name: 7, view: view([]) }, { id: 1, name: 'x', view: { ...view([]), path: 'erie' } }, { id: 1, name: 'x', view: { ...view([]), period: { unit: 'week' } } }]) {
      held.plates = [bad] as unknown as RailGameState['plates'];
      expect(() => parseSave(JSON.stringify(raw)), JSON.stringify(bad)).toThrow(/damaged/);
    }
  });

  it('refuses an order it cannot read', () => {
    const say = (a: unknown) => validAction(a as RailAction);
    expect(say({ type: 'plate', do: 'keep', name: 'x', view: view([erie]) })).toBe(true);
    expect(say({ type: 'plate', do: 'drop', id: 2 })).toBe(true);
    for (const bad of [{ do: 'keep', name: 'x' }, { do: 'keep', name: 3, view: view([]) }, { do: 'keep', name: 'x', view: { path: [{ id: 'erie' }], period: { unit: 'month' }, beside: 'none' } }, { do: 'drop' }, { do: 'move', id: 1, by: 2 }, { do: 'burn', id: 1 }]) expect(say({ type: 'plate', ...bad }), JSON.stringify(bad)).toBe(false);
  });

  it('goes on with the months when it was kept at the last of them, and stays where it was when it was not', () => {
    const last = officePage(game, network, view([erie]));
    const end = last.trend.filter((t) => t.within).at(-1)!.month;
    const now = toKeep(officePage(game, network, view([erie], { period: { unit: 'month', end } })));
    expect(now.period).toEqual({ unit: 'month' });
    const then = toKeep(officePage(game, network, view([erie], { period: { unit: 'month', end: end - 1 } })));
    expect(then.period).toEqual({ unit: 'month', end: end - 1 });
    const later = railStep(game, { type: 'endTurn' });
    expect(officePage(later, network, now).period).not.toBe(last.period);
    expect(officePage(later, network, then).main).toBe(officePage(game, network, then).main);
  });

  it('is named for what it is about', () => {
    const name = (path: Step[]) => plateName(officePage(game, network, view(path)));
    expect(name([])).toBe('Your roads');
    expect(name([erie])).toBe('Erie');
    expect(name([erie, gross, { k: 'freight', id: 'coal' }])).toBe('Erie, Coal');
    expect(name([{ k: 'worth' }, { k: 'part', id: 'cash' }])).toBe('Cash');
  });
});
