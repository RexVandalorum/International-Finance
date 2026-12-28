import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf } from './railGame';
import { RIVAL_ROUTES, rivalRoute, routeWorth, survey } from './building';

// Rival boards weigh the same three routes the Build track tiles offer and take the one that pays best.
describe('rivals choose their route', () => {
  it('take the route worth most a year, of the Air Line, Villages and Every Hamlet', () => {
    const g = newRailGame('gateway-1847', 1);
    const { network } = worldOf(g);
    const ids = [...network.cities.values()].filter((c) => !c.edge && !c.inset).map((c) => c.id);
    const seen = new Set<string>();
    let tried = 0;
    for (let i = 0; i < ids.length && tried < 40; i += 3) for (let j = i + 1; j < ids.length && tried < 40; j += 7) {
      const pick = rivalRoute(network, ids[i]!, ids[j]!, undefined, 1847);
      if (!pick) continue;
      tried++;
      seen.add(pick.spec.stops!);
      const worths = RIVAL_ROUTES.map((stops) => routeWorth(survey(network, ids[i]!, ids[j]!, { ...pick.spec, stops }, 1847)!));
      expect(routeWorth(pick.survey)).toBeGreaterThanOrEqual(Math.max(...worths) - 1);
    }
    // Some lines pay best straight, others through the villages.
    expect(seen.has('direct')).toBe(true);
    expect(seen.has('villages')).toBe(true);
  });

});
