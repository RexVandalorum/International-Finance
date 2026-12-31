import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf, type RailGameState } from './railGame';
import { findRoute, routeMiles } from './network';
import { parseSave, stringifySave } from './saveGame';
import { endTurn } from './month';
import { boatsId, carFerryFactor, CAR_FERRY_YEAR, isBoats } from './lakeFerries';
import { siteProblem, workCost, workProblem, WORKS } from './works';
import { ferriedTo } from './bridges';

const BOATS = boatsId('detroit-milwaukee', { from: 'grand-haven', to: 'milwaukee' });
const yearRevenue = (g: RailGameState, id: string) => g.companies[id]!.results.slice(-12).reduce((t, r) => t + Object.values(r.revenue).reduce((a, b) => a + (b ?? 0), 0), 0);

describe('Grand Haven and the Lake Michigan boats', () => {
  it('end the Detroit and Milwaukee at Grand Haven, with its steamers across to Milwaukee', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    const { network } = worldOf(g);
    const dm = network.railroads.get('detroit-milwaukee')!;
    expect(dm.segments.map((s) => s.to)).toContain('grand-haven');
    expect(network.cities.get('grand-haven')?.port).toBe('lake');
    expect(g.facilities).toContainEqual({ railroad: 'detroit-milwaukee', city: 'grand-haven', kind: 'ferry' });
    const boats = network.beyond?.find((b) => b.id === BOATS);
    expect(isBoats(boats) && boats.boatsOf).toBe('detroit-milwaukee');
    // The boats are no track of the road's.
    expect(routeMiles(dm)).toBe(189);
    const route = findRoute(network, 'detroit', 'milwaukee')!;
    expect(route.legs.map((l) => l.railroad)).toEqual(['detroit-milwaukee', BOATS]);
  });

  it('earn for the road that runs them, and are kept in a saved game', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    const without: RailGameState = { ...g, facilities: (g.facilities ?? []).filter((f) => f.kind !== 'ferry') };
    let a: RailGameState = g, b: RailGameState = without;
    for (let i = 0; i < 6; i++) { a = endTurn(a); b = endTurn(b); }
    expect(yearRevenue(a, 'detroit-milwaukee')).toBeGreaterThan(yearRevenue(b, 'detroit-milwaukee'));
    const loaded = parseSave(stringifySave(a));
    expect(worldOf(loaded).network.beyond?.some((x) => x.id === BOATS)).toBe(true);
  });

  it('go only where there is a run across the lake, and a car ferry costs more before 1892', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    const { network } = worldOf(g);
    expect(siteProblem(network.cities.get('grand-haven')!, 'carferry')).toBeNull();
    expect(siteProblem(network.cities.get('chicago')!, 'ferry')).toMatch(/No run across the lake/);
    expect(siteProblem(network.cities.get('pittsburgh')!, 'ferry')).toMatch(/Not on a lake/);
    expect(workProblem(g, 'detroit-milwaukee', 'grand-haven', 'ferry')).toBe('Already built.');
    expect(workProblem(g, 'detroit-milwaukee', 'grand-haven', 'carferry')).toBeNull();
    expect(workCost(g, 'detroit-milwaukee', 'grand-haven', 'carferry')).toBeGreaterThan(WORKS.carferry.floor * 2 * g.costLevel);
    expect(carFerryFactor(CAR_FERRY_YEAR)).toBe(1);
  });

  it('put a car ferry in place of the steamers once it is built', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    const ferry = { ...g, facilities: [...(g.facilities ?? []), { railroad: 'detroit-milwaukee', city: 'grand-haven', kind: 'carferry' as const }] };
    const boats = worldOf(ferry).network.beyond?.filter((b) => isBoats(b)) ?? [];
    expect(boats.map((b) => isBoats(b) && b.kind)).toEqual(['carferry']);
    expect(workProblem(ferry, 'detroit-milwaukee', 'grand-haven', 'ferry')).toBe('Already built.');
  });
});

describe('yards where only a ferry reaches', () => {
  it('are refused on the far bank, and left alone on the road\'s own side', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    expect(ferriedTo(g, 'jeffersonville', 'louisville')).toBe(true);
    expect(ferriedTo(g, 'jeffersonville', 'indianapolis')).toBe(false);
    expect(workProblem(g, 'jeffersonville', 'louisville', 'yard')).toMatch(/only by ferry/);
    expect(workProblem(g, 'jeffersonville', 'indianapolis', 'yard') ?? '').not.toMatch(/only by ferry/);
    // Across the lake the road has no track at all, so it builds nothing at Milwaukee.
    expect(workProblem(g, 'detroit-milwaukee', 'milwaukee', 'yard')).toBe('The road does not reach that city.');
  });

  it('are allowed once a bridge carries the trains over', () => {
    const g = newRailGame('trunk-lines-1865', 5);
    g.crossings = [{ railroad: 'jeffersonville', from: 'indianapolis', to: 'louisville', river: 'Ohio River', type: 'iron', built: 1866 }];
    expect(ferriedTo(g, 'jeffersonville', 'louisville')).toBe(false);
  });
});
