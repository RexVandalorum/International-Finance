import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailNews } from './railGame';
import { handsOf } from './industry';
import { townPeopleFromWorks } from './capitalists';
import { localWorksAt } from './localWorks';
import { censusRecord, governmentOf, occupationsOf, originsOf, wealthOf } from './cityPeople';
import { blockPrice, heldBlocks, houseRent, housesPrice, lotBlocks, lotPlaces, lotsMonth, lotValue, oneBlockValue, openBlocks } from './townLots';
import { parseSave, stringifySave } from './saveGame';

const TRUNK = 'trunk-lines-1865';
const sum = (rows: { share: number }[]) => rows.reduce((s, r) => s + r.share, 0);

describe('who lives in a town', () => {
  it('splits every town on every map into shares that add up', () => {
    for (const id of [TRUNK, 'railway-mania-1844', 'railway-interest-1848', 'germany-1844', 'south-1865', 'pacific-race-1864']) {
      const g = newRailGame(id, 3);
      for (const c of worldOf(g).network.cities.values()) {
        for (const rows of [originsOf(g, c), occupationsOf(g, c), wealthOf(g, c)]) {
          expect(Math.abs(sum(rows) - 1)).toBeLessThan(0.02);
          for (const r of rows) expect(r.share).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('makes the big cities more foreign than the country towns of their state', () => {
    const g = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    const born = (id: string) => originsOf(g, network.cities.get(id)!).find((r) => /Native/.test(r.label))!.share;
    expect(born('new-york')).toBeLessThan(born('elmira'));
  });

  it('shows only the censuses taken by now', () => {
    const g = newRailGame(TRUNK, 1);
    expect(censusRecord(g, 'new-york').map(([y]) => y)).toEqual([1860]);
  });

  it('puts the capitol in the capital', () => {
    const g = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    expect(governmentOf(network.cities.get('albany')!, 62_000).capital).toBe(true);
    expect(governmentOf(network.cities.get('syracuse')!, 28_000).capital).toBe(false);
  });
});

describe("a town's own works", () => {
  it('lists the works of a town\'s trade and sells them to you without bringing new people', () => {
    let g = newRailGame(TRUNK, 2);
    g = { ...g, cash: 5_000_000 };
    // Pittsburgh's furnaces belong to a company with its shares on the Exchange, and the rest are the town's own.
    expect(g.rivalWorks!.some((r) => r.city === 'pittsburgh' && r.kind === 'furnace' && r.co !== undefined)).toBe(true);
    const own = localWorksAt(g, 'pittsburgh')[0]!;
    const { kind } = own;
    expect(kind).not.toBe('furnace');
    const before = townPeopleFromWorks(g).pittsburgh ?? 0;
    g = railStep(g, { type: 'buyLocalWorks', city: 'pittsburgh', kind });
    const w = g.industries!.find((x) => x.kind === kind && x.city === 'pittsburgh')!;
    expect(w.localHands).toBe(handsOf(w));
    expect(g.cash).toBe(5_000_000 - own.price);
    expect(townPeopleFromWorks(g).pittsburgh ?? 0).toBe(before);
    expect(localWorksAt(g, 'pittsburgh').some((x) => x.kind === kind)).toBe(false);
    // Bought once, it cannot be bought again.
    expect(railStep(g, { type: 'buyLocalWorks', city: 'pittsburgh', kind })).toBe(g);
  });

  it('refuses what you cannot pay for', () => {
    let g = newRailGame(TRUNK, 2);
    g = { ...g, cash: 1000 };
    expect(railStep(g, { type: 'buyLocalWorks', city: 'pittsburgh', kind: localWorksAt(g, 'pittsburgh')[0]!.kind })).toBe(g);
  });
});

describe('lots by the block', () => {
  it('buys a block at a time, builds houses on it, and lets them', () => {
    let g = newRailGame(TRUNK, 4);
    g = { ...g, cash: 2_000_000 };
    const open = openBlocks(g, 'albany');
    expect(open).toBeGreaterThan(0);
    expect(open).toBeLessThanOrEqual(Math.ceil(lotBlocks(g, 'albany') / 4) + 1);
    const price = blockPrice(g, 'albany');
    g = railStep(g, { type: 'buyLot', city: 'albany' });
    let h = g.lots!.find((x) => x.city === 'albany')!;
    expect(heldBlocks(g, h)).toBe(1);
    expect(g.cash).toBe(2_000_000 - price);
    g = railStep(g, { type: 'buyLot', city: 'albany' });
    h = g.lots!.find((x) => x.city === 'albany')!;
    expect(heldBlocks(g, h)).toBe(2);
    const cost = housesPrice(g, 'albany');
    const worth = lotValue(g, h);
    g = railStep(g, { type: 'buildHouses', city: 'albany' });
    h = g.lots!.find((x) => x.city === 'albany')!;
    expect(h.houses).toBe(1);
    expect(lotValue(g, h)).toBeGreaterThan(worth + cost * 0.8);
    expect(houseRent(g, h)).toBeGreaterThan(0);
    g = railStep(g, { type: 'buildHouses', city: 'albany' });
    // Two blocks, two blocks of houses, and no more.
    expect(railStep(g, { type: 'buildHouses', city: 'albany' })).toBe(g);
    const cash = g.cash;
    const news: RailNews[] = [];
    const next = structuredClone(g);
    lotsMonth(next, news);
    expect(next.cash - cash).toBeGreaterThan(houseRent(g, g.lots![0]!));
  });

  it('puts a bought lot and its houses where the player clicked', () => {
    let g = newRailGame(TRUNK, 4);
    g = { ...g, cash: 2_000_000 };
    g = railStep(g, { type: 'buyLot', city: 'albany', spot: 3 });
    g = railStep(g, { type: 'buyLot', city: 'albany', spot: 1 });
    let h = g.lots!.find((x) => x.city === 'albany')!;
    expect(lotPlaces(heldBlocks(g, h), h.spots, 10)).toEqual([3, 1]);
    g = railStep(g, { type: 'buildHouses', city: 'albany', spot: 1 });
    h = g.lots!.find((x) => x.city === 'albany')!;
    // Houses stand on the first place, so the chosen lot comes first.
    expect(lotPlaces(heldBlocks(g, h), h.spots, 10)).toEqual([1, 3]);
    expect(h.houses).toBe(1);
    expect(parseSave(stringifySave(g)).lots).toEqual(g.lots);
  });

  it('sells one lot where the player clicked, with its houses, and keeps the rest in place', () => {
    let g = newRailGame(TRUNK, 4);
    g = { ...g, cash: 2_000_000 };
    for (const spot of [0, 1, 2]) g = railStep(g, { type: 'buyLot', city: 'albany', spot });
    g = railStep(g, { type: 'buildHouses', city: 'albany', spot: 1 });
    let h = g.lots!.find((x) => x.city === 'albany')!;
    expect(lotPlaces(heldBlocks(g, h), h.spots, 10)).toEqual([1, 0, 2]);
    const all = lotValue(g, h);
    // The bare lot on the plan.
    const bare = oneBlockValue(g, 'albany', 2);
    let cash = g.cash;
    g = railStep(g, { type: 'sellLot', city: 'albany', spot: 2 });
    h = g.lots!.find((x) => x.city === 'albany')!;
    expect(g.cash - cash).toBe(bare);
    expect(heldBlocks(g, h)).toBe(2);
    expect(h.houses).toBe(1);
    expect(lotPlaces(heldBlocks(g, h), h.spots, 10)).toEqual([1, 0]);
    // The lot with the houses brings more than a bare one.
    const built = oneBlockValue(g, 'albany', 1);
    expect(built).toBeGreaterThan(bare * 1.5);
    cash = g.cash;
    g = railStep(g, { type: 'sellLot', city: 'albany', spot: 1 });
    h = g.lots!.find((x) => x.city === 'albany')!;
    expect(g.cash - cash).toBe(built);
    expect(h.houses).toBeUndefined();
    expect(lotPlaces(heldBlocks(g, h), h.spots, 10)).toEqual([0]);
    expect(Math.abs(bare + built + lotValue(g, h) - all)).toBeLessThan(5);
    // The last lot sells the holding.
    g = railStep(g, { type: 'sellLot', city: 'albany' });
    expect(g.lots).toBeUndefined();
    expect(railStep(g, { type: 'sellLot', city: 'albany' })).toBe(g);
  });

  it('sells every lot in every town at once', () => {
    let g = newRailGame(TRUNK, 4);
    g = { ...g, cash: 2_000_000 };
    g = railStep(g, { type: 'buyLot', city: 'albany' });
    g = railStep(g, { type: 'buyLot', city: 'pittsburgh' });
    const worth = g.lots!.reduce((s, h) => s + lotValue(g, h), 0);
    const cash = g.cash;
    g = railStep(g, { type: 'sellAllLots' });
    expect(g.lots).toBeUndefined();
    expect(g.cash - cash).toBe(worth);
  });

  it('places blocks bought without a place on the first free lots', () => {
    expect(lotPlaces(3, [2], 6)).toEqual([2, 0, 1]);
    expect(lotPlaces(2, undefined, 6)).toEqual([0, 1]);
    expect(lotPlaces(2, [9], 6)).toEqual([0, 1]);
  });

  it('keeps blocks and houses through a save', () => {
    let g = newRailGame(TRUNK, 4);
    g = { ...g, cash: 2_000_000 };
    g = railStep(g, { type: 'buyLot', city: 'albany' });
    g = railStep(g, { type: 'buildHouses', city: 'albany' });
    g = railStep(g, { type: 'buyLocalWorks', city: 'pittsburgh', kind: 'furnace' });
    const back = parseSave(stringifySave(g));
    expect(back.lots).toEqual(g.lots);
    expect(back.industries?.at(-1)?.localHands).toBe(g.industries?.at(-1)?.localHands);
  });
});
