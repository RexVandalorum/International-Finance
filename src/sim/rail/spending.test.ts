import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from './railGame';
import { artMarket, giftsOf, ownedItem, paintingPrice, paintingsOf, possessionsValue, saleLots, standingTarget, tidyPersonal, upkeep, variantsOf } from './personal';
import { VARIANTS } from './spendingCatalog';

const SCENARIO = 'trunk-lines-1865';
const rich = () => {
  const g = newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' });
  g.cash = 20_000_000;
  return g;
};

describe('spending choices', () => {
  it('buys a cottage at the chosen resort, with its own price, upkeep and standing', () => {
    let g = rich();
    const cash = g.cash;
    const up = upkeep(g);
    g = railStep(g, { type: 'buyItem', item: 'newport', variant: 'saratoga' });
    const sar = VARIANTS.newport.find((v) => v.id === 'saratoga')!;
    expect(g.cash).toBe(cash - sar.cost);
    expect(g.personal!.variant?.newport).toBe('saratoga');
    expect(ownedItem(g.personal!, 'newport').label).toBe('A Summer Cottage at Saratoga Springs');
    expect(upkeep(g)).toBeGreaterThan(up);
    // Trading up to Newport sells the Saratoga cottage toward it.
    const before = g.cash;
    g = railStep(g, { type: 'buyItem', item: 'newport', variant: 'newport' });
    const np = VARIANTS.newport.find((v) => v.id === 'newport')!;
    expect(g.cash).toBe(before - (np.cost - sar.cost * sar.resale));
    expect(g.personal!.variant?.newport).toBe('newport');
    expect(railStep(g, { type: 'buyItem', item: 'newport', variant: 'newport' })).toBe(g);
  });

  it('keeps choices to their years', () => {
    const g = rich();
    expect(variantsOf('opera', g.year).some((v) => v.id === 'met')).toBe(false);
    expect(railStep(g, { type: 'buyItem', item: 'opera', variant: 'met' })).toBe(g);
    g.year = 1885;
    expect(variantsOf('opera', g.year).some((v) => v.id === 'met')).toBe(true);
  });

  it('gives each church once, and they add up', () => {
    let g = rich();
    const t0 = standingTarget(g);
    g = railStep(g, { type: 'buyItem', item: 'church', variant: 'parsonage' });
    g = railStep(g, { type: 'buyItem', item: 'church', variant: 'cathedral' });
    expect(giftsOf(g.personal!)).toEqual(['church:parsonage', 'church:cathedral']);
    expect(railStep(g, { type: 'buyItem', item: 'church', variant: 'cathedral' })).toBe(g);
    expect(standingTarget(g)).toBeGreaterThan(t0 + 15);
  });

  it('collects Old Masters one at a time, and sells them back', () => {
    let g = rich();
    const market = artMarket(g);
    expect(market.length).toBe(4);
    for (const pt of market.slice(0, 2)) g = railStep(g, { type: 'buyPainting', painting: pt.id });
    expect(paintingsOf(g.personal!).length).toBe(2);
    expect(artMarket(g).some((x) => x.id === market[0]!.id)).toBe(false);
    expect(possessionsValue(g)).toBeGreaterThanOrEqual(market[0]!.cost + market[1]!.cost);
    const cash = g.cash;
    g = railStep(g, { type: 'sellItem', item: `art:${market[0]!.id}` });
    expect(g.cash).toBe(cash + market[0]!.cost);
    expect(saleLots(g).some((l) => l.key === `art:${market[1]!.id}`)).toBe(true);
  });

  it('a tour of Europe gets the dealers\' price; one season away a year', () => {
    let g = rich();
    const pt = artMarket(g)[0]!;
    const full = paintingPrice(g, pt);
    g = railStep(g, { type: 'trip', trip: 'europe' });
    expect(paintingPrice(g, pt)).toBeLessThan(full);
    expect(railStep(g, { type: 'trip', trip: 'saratoga' })).toBe(g);
  });

  it('gives to charity once a year at the chosen size', () => {
    let g = rich();
    const cash = g.cash;
    g = railStep(g, { type: 'charity', level: 'alms' });
    expect(g.cash).toBe(cash - 5_000);
    expect(railStep(g, { type: 'charity', level: 'asylum' })).toBe(g);
  });

  it('brings old games up to date', () => {
    const g = rich();
    g.personal!.owned = { townhouse: true, yacht: true, church: true, art: true };
    const t = standingTarget(g);
    expect(ownedItem(g.personal!, 'yacht').label).toBe('A Coastal Steam Yacht');
    tidyPersonal(g.personal!);
    expect(g.personal!.owned.church).toBeUndefined();
    expect(g.personal!.gifts).toEqual(['church:brownstone']);
    expect(g.personal!.paintings).toEqual(['europa']);
    expect(standingTarget(g)).toBe(t);
  });
});
