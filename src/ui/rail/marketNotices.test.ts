import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../sim/rail/control';
import { newRailGame, worldOf } from '../../sim/rail/railGame';
import { ordinaryPrice, readyMarkets } from '../../sim/rail/regionMarkets';
import { buildDeskModel } from './deskModel';
import { marketNotices } from './marketNotices';

const setUp = () => {
  const g = structuredClone(newRailGame('trunk-lines-1865', 31));
  readyMarkets(g);
  const c = g.companies.reading ?? g.companies.erie!;
  const id = g.companies.reading ? 'reading' : 'erie';
  c.controller = PLAYER;
  c.bulk = { coal: [10_000, 10_000, 0] };
  const { network } = worldOf(g);
  return { g, c, id, network, roads: [{ id, name: 'Your road' }] };
};

describe('the Desk on the markets', () => {
  it('is quiet in ordinary times, and for a man with no railroads', () => {
    const { g, network, roads } = setUp();
    expect(marketNotices(g, network, roads)).toEqual([]);
    expect(marketNotices(g, network, [])).toEqual([]);
  });

  it('tells of a price spike and a shortage only where your roads carry the good', () => {
    const { g, network, roads, c } = setUp();
    const m = g.regionMarkets!;
    const usual = ordinaryPrice(g, 'coal') * m.goods.coal.norm!['new-york']![m.month - 1]!;
    const row = m.goods.coal.rows['new-york']!;
    row.price = usual * 1.5;
    row.short = row.used * 0.5;
    const [n] = marketNotices(structuredClone(g), network, roads);
    if (network.railroads.get(roads[0]!.id)!.segments.some((s) => s.from === 'jersey-city' || s.to === 'jersey-city' || s.to === 'new-york' || s.from === 'new-york')) {
      expect(n).toMatchObject({ id: 'price:coal:new-york', title: 'Coal is short at New York', target: { drawer: 'markets', good: 'coal' } });
      expect(n!.detail).toMatch(/50% over the usual/);
      expect(n!.detail).toMatch(/33% of what was wanted/);
    }
    c.bulk = { grain: [10_000, 10_000, 0] };
    expect(marketNotices(structuredClone(g), network, roads)).toEqual([]);
  });

  it('tells of freight a road turned away, and the Desk lists it', () => {
    const { g, network, id, c } = setUp();
    c.bulk = { coal: [10_000, 7_000, 3_000] };
    const notice = buildDeskModel(g, network).notices.find((n) => n.id === `cars:${id}`)!;
    expect(notice.detail).toBe('Last month it could not take 3,000 tons of coal, 30% of what it was offered.');
    expect(notice.target).toEqual({ road: id, tab: 'traffic' });
  });
});
