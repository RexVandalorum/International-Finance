import { describe, expect, it } from 'vitest';
import { newRailGame, railNetWorth, railStep, worldOf, type RailGameState } from './railGame';
import { PLAYER } from './control';
import { Rng } from '../rng';
import {
  capacityOf, contractMarket, FORFEIT, forfeitPerTon, industriesWorth, monthIndex, SURPLUS_RESALE, industryMonth, MORALE_START, moraleTarget, planContext, planWorks, salePrice, strikeOdds, worksDebt, worksValue, type Works,
} from './industry';
import { CONTRACT_YEARS, contractQuote, contractRoom, offerPrice, worksBondOffer, CALL_PREMIUM, WORKS_BOND_COMMISSION } from './worksFinance';

const TRUNK = 'trunk-lines-1865';

/** A game with an open works of this kind in this town, a year of fair books behind it. */
function withWorks(kind: Works['kind'], city: string, seed = 5, g0?: RailGameState): RailGameState {
  let g = g0 ?? newRailGame(TRUNK, seed);
  g = railStep(g, { type: 'foundWorks', kind, city });
  const w = g.industries!.at(-1)!;
  w.building = 0;
  // Held by you with no company between, as on the maps without them, so its money is your cash.
  delete w.co;
  delete g.industryCos;
  return g;
}

function giveBooks(w: Works, net: number, months = 12) {
  w.books = Array.from({ length: months }, (_, i) => ({ year: 1865, month: (i % 12) + 1, tons: 1000, revenue: net * 2, freight: 0, inputs: 0, wages: net, upkeep: 0, net }));
}

describe('works bonds', () => {
  it('mortgages a new works on its plant, at a stiff rate, and pays the coupons out of it', () => {
    let g = withWorks('colliery', 'harrisburg');
    const w = g.industries![0]!;
    const offer = worksBondOffer(g, w, 40_000);
    expect(typeof offer).toBe('object');
    if (typeof offer === 'string') return;
    expect(offer.security).toBe('plant');
    expect(offer.rate).toBeGreaterThanOrEqual(0.085);
    // More than the plant mortgage is refused until it has a record.
    expect(typeof worksBondOffer(g, w, Math.round(w.invested * 0.5))).toBe('string');
    const cash = g.cash;
    const worth = railNetWorth(g);
    g = railStep(g, { type: 'worksBonds', id: w.id, amount: 40_000, years: 10 });
    const after = g.industries![0]!;
    expect(after.bonds).toHaveLength(1);
    expect(g.cash).toBe(cash + Math.round(40_000 * (1 - WORKS_BOND_COMMISSION)));
    // Borrowing does not make you richer: the commission is lost.
    expect(railNetWorth(g)).toBeCloseTo(worth - 40_000 * WORKS_BOND_COMMISSION, -2);
    const plan = planWorks(planContext(g, worldOf(g)), after);
    expect(plan.interest).toBeCloseTo((40_000 * offer.rate) / 12, 5);
    g = railStep(g, { type: 'endTurn' });
    expect(g.industries![0]!.books.at(-1)!.interest).toBe(Math.round(plan.interest));
  });

  it('lends on earnings at a better rate once the works has a record', () => {
    const g = withWorks('colliery', 'harrisburg');
    const w = g.industries![0]!;
    giveBooks(w, 8_000);
    const offer = worksBondOffer(g, w, 50_000);
    expect(typeof offer).toBe('object');
    if (typeof offer === 'string') return;
    expect(offer.security).toBe('earnings');
    expect(offer.rate).toBeLessThan(0.08);
    // A works losing money gets nothing beyond the plant.
    giveBooks(w, -1_000);
    expect(typeof worksBondOffer(g, w, Math.round(w.invested * 0.55))).toBe('string');
  });

  it('is called in at a premium, and a buyer takes it over with the works', () => {
    let g = withWorks('colliery', 'harrisburg');
    const id = g.industries![0]!.id;
    g = railStep(g, { type: 'worksBonds', id, amount: 30_000, years: 5 });
    const w = g.industries![0]!;
    expect(worksDebt(w)).toBe(30_000);
    expect(industriesWorth(g)).toBe(worksValue(w) - 30_000);
    expect(salePrice(w)).toBe(Math.round(worksValue(w) * 0.9 - 30_000));
    const cash = g.cash;
    const bond = w.bonds![0]!.id;
    g = railStep(g, { type: 'retireWorksBonds', id, bond });
    expect(g.industries![0]!.bonds).toHaveLength(0);
    expect(g.cash).toBe(cash - Math.round(30_000 * (1 + CALL_PREMIUM)));
  });

  it('pays off bonds that fall due, or renews them dearer when you have not the cash', () => {
    const g = withWorks('colliery', 'harrisburg');
    const w = g.industries![0]!;
    const now = g.year * 12 + g.month - 1;
    w.bonds = [{ id: 900, amount: 20_000, rate: 0.07, due: now, issued: [1860, 1] }, { id: 901, amount: 10_000, rate: 0.07, due: now + 50, issued: [1860, 1] }];
    const cash = g.cash;
    industryMonth(g, worldOf(g), new Rng(1), []);
    expect(w.bonds.map((b) => b.id)).toEqual([901]);
    expect(g.cash).toBeLessThan(cash - 19_000);
    w.bonds[0]!.due = now;
    g.cash = 0;
    industryMonth(g, worldOf(g), new Rng(1), []);
    expect(w.bonds[0]!.rate).toBeCloseTo(0.09);
    expect(w.bonds[0]!.due).toBe(now + 60);
  });
});

describe('the hands', () => {
  it('sours under long hours, the company store and skimped safety, and turns out less', () => {
    const g = withWorks('colliery', 'harrisburg');
    const w = g.industries![0]!;
    const fair = capacityOf(w);
    expect(moraleTarget(w)).toBeCloseTo(MORALE_START);
    const hard = { ...w, hours: 'long' as const, store: true, safety: 'skimp' as const, wages: 'low' as const };
    expect(moraleTarget(hard)).toBeLessThan(0.3);
    expect(strikeOdds({ ...hard, morale: moraleTarget(hard) }, 1)).toBeGreaterThan(strikeOdds(w, 1) * 3);
    expect(capacityOf({ ...hard, morale: 0.2 })).toBeLessThan(capacityOf({ ...hard, morale: MORALE_START }));
    // The company store claws back part of the wage bill.
    const ctx = planContext(g, worldOf(g));
    expect(planWorks(ctx, { ...w, store: true }).wages).toBeLessThan(planWorks(ctx, w).wages);
    expect(fair).toBeGreaterThan(0);
  });

  it('forms a lodge when bitter, which you may recognise for steadier work at a price', () => {
    let g = withWorks('colliery', 'harrisburg', 9);
    const id = g.industries![0]!.id;
    g = railStep(g, { type: 'worksLevers', id, wages: 'low', hours: 'long', store: true, safety: 'skimp' });
    let months = 0;
    while (!g.industries![0]!.lodge && months < 120) { g = railStep(g, { type: 'endTurn' }); months++; }
    const w = g.industries![0]!;
    expect(w.lodge).toBe(true);
    expect(w.morale!).toBeLessThan(0.45);
    const tolerated = strikeOdds({ ...w, union: 'tolerate' }, 1);
    expect(strikeOdds({ ...w, union: 'recognize' }, 1)).toBeLessThan(tolerated / 2);
    const ctx = planContext(g, worldOf(g));
    expect(planWorks(ctx, { ...w, strike: 0, union: 'recognize' }).wages).toBeGreaterThan(planWorks(ctx, { ...w, strike: 0, union: 'tolerate' }).wages);
  });
});

describe('an integrated system', () => {
  it('feeds your furnace from your own colliery, and the colliery books the sale', () => {
    let g = withWorks('colliery', 'pittsburgh');
    g = withWorks('furnace', 'harrisburg', 5, g);
    const [coal, iron] = g.industries!;
    g = railStep(g, { type: 'worksLevers', id: iron!.id, supply: 'own' });
    const ctx = planContext(g, worldOf(g));
    const furnace = planWorks(ctx, g.industries![1]!);
    const colliery = planWorks(ctx, g.industries![0]!);
    const own = furnace.suppliers.find((s) => s.works === coal!.id);
    expect(own).toBeDefined();
    expect(own!.tons).toBeGreaterThan(0);
    expect(colliery.captive[0]!.works).toBe(iron!.id);
    expect(colliery.captive[0]!.tons).toBeCloseTo(own!.tons!, 5);
    // The coal goes by rail from Pittsburgh to Harrisburg.
    expect(furnace.shipments.some((s) => s.from === 'pittsburgh' && s.to === 'harrisburg' && s.freight === 'coal')).toBe(true);
    // Harrisburg digs its own coal, so Pittsburgh coal, freight and all, is dearer: buying cheapest, or ours within a tenth, the furnace buys at home.
    for (const supply of ['cheapest', 'prefer'] as const) {
      const ctx2 = planContext({ ...g, industries: g.industries!.map((w) => ({ ...w, supply })) }, worldOf(g));
      expect(planWorks(ctx2, g.industries![0]!).captive).toHaveLength(0);
    }
  });

  it('buys from your own works when they land cheapest, or within a tenth when preferred', () => {
    // A colliery in the same town lands its coal with no freight, as cheap as the market there.
    let g = withWorks('colliery', 'harrisburg');
    g = withWorks('furnace', 'harrisburg', 5, g);
    const [coal, iron] = g.industries!;
    const ctx = planContext(g, worldOf(g));
    expect(planWorks(ctx, g.industries![1]!).suppliers.some((s) => s.works === coal!.id)).toBe(true);
    expect(iron!.supply ?? 'cheapest').toBe('cheapest');
  });
});

describe('supply contracts with the railroads', () => {
  it('fixes the tons a year, the price a ton and the term, as the works names them', () => {
    let g = withWorks('colliery', 'harrisburg');
    g.companies.pennsylvania!.controller = PLAYER;
    const id = g.industries![0]!.id;
    const q = contractQuote(g, id, { railroad: 'pennsylvania', tons: 15_000, price: 4.25, years: 3 });
    expect(typeof q).toBe('object');
    g = railStep(g, { type: 'worksContract', id, railroad: 'pennsylvania', tons: 15_000, price: 4.25, years: 3 });
    const k = g.industries![0]!.contracts![0]!;
    expect(k.tons).toBe(15_000);
    expect(k.price).toBe(4.25);
    expect(k.until - monthIndex(g.year, g.month)).toBe(36);
    // It delivers 1,250 tons a month at $4.25, whatever the market does.
    const plan = planWorks(planContext(g, worldOf(g)), g.industries![0]!);
    expect(plan.contracts[0]!.tons).toBeCloseTo(1250, 5);
    expect(plan.contracts[0]!.revenue).toBeCloseTo(1250 * 4.25, 5);
  });

  it('a road you do not run buys no more than it uses and pays no more than the market', () => {
    const g = withWorks('colliery', 'harrisburg');
    const w = g.industries![0]!;
    const room = contractRoom(g, w, 'pennsylvania')!;
    expect(room.need).toBeGreaterThan(1000);
    const tons = Math.floor(Math.min(room.need, room.spare) / 2);
    expect(typeof contractQuote(g, w.id, { railroad: 'pennsylvania', tons, price: room.market, years: 3 })).toBe('object');
    // On the road's own line its agent allows a little over the market, no more.
    expect(typeof contractQuote(g, w.id, { railroad: 'pennsylvania', tons, price: room.market * 1.04, years: 3 })).toBe('object');
    expect(contractQuote(g, w.id, { railroad: 'pennsylvania', tons, price: room.market * 1.2, years: 3 })).toMatch(/purchasing agent will pay/);
    expect(contractQuote(g, w.id, { railroad: 'pennsylvania', tons, price: room.market * 0.3, years: 3 })).toMatch(/giving it away/);
    // The works cannot promise more than it makes at full work.
    expect(contractQuote(g, w.id, { railroad: 'pennsylvania', tons: Math.ceil(room.spare) + 1000, price: room.market, years: 3 })).toMatch(/at most|purchasing agent will take/);
    // A works that makes nothing the roads buy is refused.
    const g2 = withWorks('saltworks', 'syracuse');
    expect(contractQuote(g2, g2.industries![0]!.id, { railroad: 'ny-central', tons: 1000, price: 4, years: 3 })).toMatch(/nothing the railroads buy/);
  });

  it('signs at the price the Contracts form offers first, for any term', () => {
    // The form once offered the going price to the nearest five cents, which a road off the works's line,
    // or on it for ten years, refused as over the market: no colliery could sign with it.
    const g = withWorks('colliery', 'harrisburg');
    const w = g.industries![0]!;
    const room = contractRoom(g, w, 'pennsylvania')!;
    const tons = Math.floor(Math.min(room.need, room.spare) / 2);
    const price = offerPrice(room.market);
    expect(Math.abs(price - room.market)).toBeLessThan(0.005 + 1e-9);
    for (const years of CONTRACT_YEARS) expect(typeof contractQuote(g, w.id, { railroad: 'pennsylvania', tons, price, years })).toBe('object');
    expect(contractQuote(g, w.id, { railroad: 'pennsylvania', tons, price: price + 0.01, years: 10 })).toMatch(/purchasing agent will pay/);
  });

  it('refuses a road you do not run more than it uses', () => {
    // A great colliery can make far more than one road burns.
    const g = withWorks('colliery', 'harrisburg');
    const w = g.industries![0]!;
    w.size = 3;
    const room = contractRoom(g, w, 'pennsylvania')!;
    if (room.spare <= room.need + 200) return;
    expect(contractQuote(g, w.id, { railroad: 'pennsylvania', tons: Math.floor(room.need) + 100, price: room.market, years: 3 })).toMatch(/will take no more than/);
    // Your own road will sign for it, and is told what the surplus costs it.
    g.companies.pennsylvania!.controller = PLAYER;
    const q = contractQuote(g, w.id, { railroad: 'pennsylvania', tons: Math.floor(room.need) + 100, price: room.market, years: 3 });
    expect(typeof q).toBe('object');
    if (typeof q === 'string') return;
    expect(q.surplus).toBeGreaterThan(50);
    expect(q.surplusLoss).toBeCloseTo(q.surplus * room.market * (1 - SURPLUS_RESALE), 0);
  });

  it('delivers on the road\'s line, and the road books what it pays over the market', () => {
    let g = withWorks('colliery', 'harrisburg');
    g.companies.pennsylvania!.controller = PLAYER;
    const id = g.industries![0]!.id;
    const notoriety = g.notoriety;
    const room = contractRoom(g, g.industries![0]!, 'pennsylvania')!;
    const tons = Math.floor(Math.min(room.need, room.spare) / 4);
    g = railStep(g, { type: 'worksContract', id, railroad: 'pennsylvania', tons, price: Math.round(room.market * 1.35 * 100) / 100, years: 3 });
    const k = g.industries![0]!.contracts![0]!;
    expect(k).toBeDefined();
    // Self-dealing with your own road is noticed.
    expect(g.notoriety).toBeGreaterThan(notoriety);
    expect(g.companies.pennsylvania!.disaffection ?? 0).toBeGreaterThan(0);
    const ctx = planContext(g, worldOf(g));
    const plan = planWorks(ctx, g.industries![0]!);
    const d = plan.contracts[0]!;
    expect(d.tons).toBeGreaterThan(0);
    expect(d.charge).toBe(0);
    expect(d.revenue).toBeCloseTo(d.tons * k.price, 5);
    // Settling the month moves the overcharge into the road's expenses.
    const c = g.companies.pennsylvania!;
    const r = c.results.at(-1)!;
    r.year = g.year; r.month = g.month;
    const before = { expenses: r.expenses, treasury: c.treasury };
    industryMonth(g, worldOf(g), new Rng(3), []);
    const extra = d.tons * (k.price - contractMarket(ctx, 'colliery'));
    expect(c.treasury).toBeCloseTo(before.treasury - extra, 0);
    expect(r.expenses).toBe(Math.round(before.expenses + extra));
    expect(g.industries![0]!.books.at(-1)!.contracted).toBeGreaterThan(0);
  });

  it('a road pays for tons it cannot use and sells them off at a loss', () => {
    let g = withWorks('colliery', 'harrisburg');
    g.companies.pennsylvania!.controller = PLAYER;
    const id = g.industries![0]!.id;
    const market = contractRoom(g, g.industries![0]!, 'pennsylvania')!.market;
    g = railStep(g, { type: 'worksContract', id, railroad: 'pennsylvania', tons: 12_000, price: Math.round(market * 100) / 100, years: 3 });
    const k = g.industries![0]!.contracts![0]!;
    const c = g.companies.pennsylvania!;
    const r = c.results.at(-1)!;
    r.year = g.year; r.month = g.month;
    const ctx = planContext(g, worldOf(g));
    const d = planWorks(ctx, g.industries![0]!).contracts[0]!;
    const m = contractMarket(ctx, 'colliery');
    // Say the road burned only 400 tons this month.
    const before = c.treasury;
    industryMonth(g, worldOf(g), new Rng(3), [], () => 400);
    const extra = d.tons * (k.price - m) + (d.tons - 400) * m * (1 - SURPLUS_RESALE);
    expect(c.treasury).toBeCloseTo(before - extra, 0);
  });

  it('makes good what a shorted road pays over the contract in the market, and charges damages for breaking it', () => {
    let g = withWorks('colliery', 'harrisburg');
    const id = g.industries![0]!.id;
    const room = contractRoom(g, g.industries![0]!, 'pennsylvania')!;
    const tons = Math.floor(Math.min(room.need, room.spare) * 0.8);
    g = railStep(g, { type: 'worksContract', id, railroad: 'pennsylvania', tons, price: Math.round(room.market * 100) / 100, years: 5 });
    const k = g.industries![0]!.contracts![0]!;
    const ctx = planContext(g, worldOf(g));
    const shut = planWorks(ctx, { ...g.industries![0]!, output: 'shut' });
    expect(shut.contracts[0]!.short).toBeCloseTo(k.tons / 12, 5);
    expect(shut.forfeits).toBeCloseTo((k.tons / 12) * k.price * FORFEIT, 5);
    // Signed cheap, and the market has run up: the works pays the road the difference on each ton.
    expect(forfeitPerTon(2, 5)).toBe(3);
    expect(forfeitPerTon(4, 4)).toBe(1);
    const cash = g.cash;
    const treasury = g.companies.pennsylvania!.treasury;
    g = railStep(g, { type: 'breakWorksContract', id, contract: k.id });
    expect(g.industries![0]!.contracts).toHaveLength(0);
    expect(cash - g.cash).toBeGreaterThan(0);
    expect(g.companies.pennsylvania!.treasury - treasury).toBe(cash - g.cash);
  });
});

describe('amending a supply contract', () => {
  it('raises the tons on a road you run, in place, with a fresh term', async () => {
    const { amendQuote } = await import('./worksFinance');
    let g = withWorks('colliery', 'harrisburg');
    const id = g.industries![0]!.id;
    const room = contractRoom(g, g.industries![0]!, 'pennsylvania')!;
    const tons = Math.floor(Math.min(room.need, room.spare) * 0.4);
    const price = Math.round(room.market * 100) / 100;
    g = railStep(g, { type: 'worksContract', id, railroad: 'pennsylvania', tons, price, years: 3 });
    const k = g.industries![0]!.contracts![0]!;
    expect(amendQuote(g, id, k.id, { tons, price, years: 1 })).toMatch(/already/);
    // The old tons are set aside while the new ones are priced: more than the spare alone is allowed.
    const more = Math.floor(Math.min(room.need, room.spare) * 0.8);
    const q = amendQuote(g, id, k.id, { tons: more, price, years: 5 });
    expect(typeof q).toBe('object');
    g = railStep(g, { type: 'amendWorksContract', id, contract: k.id, tons: more, price, years: 5 });
    const after = g.industries![0]!.contracts!;
    expect(after).toHaveLength(1);
    expect(after[0]!.id).toBe(k.id);
    expect(after[0]!.tons).toBe(more);
    expect(after[0]!.until).toBe(monthIndex(g.year, g.month) + 60);
  });

  it('charges a road you do not run damages for tons cut', async () => {
    const { amendQuote } = await import('./worksFinance');
    let g = withWorks('colliery', 'harrisburg');
    const id = g.industries![0]!.id;
    const room = contractRoom(g, g.industries![0]!, 'pennsylvania')!;
    const tons = Math.floor(Math.min(room.need, room.spare) * 0.8);
    const price = Math.round(room.market * 100) / 100;
    g = railStep(g, { type: 'worksContract', id, railroad: 'pennsylvania', tons, price, years: 3 });
    const k = g.industries![0]!.contracts![0]!;
    const q = amendQuote(g, id, k.id, { tons: Math.floor(tons / 2), price, years: 3 });
    if (typeof q === 'string') throw new Error(q);
    expect(q.yours).toBe(false);
    expect(q.damages).toBeGreaterThan(0);
    const cash = g.cash;
    g = railStep(g, { type: 'amendWorksContract', id, contract: k.id, tons: Math.floor(tons / 2), price, years: 3 });
    expect(cash - g.cash).toBe(q.damages);
  });
});
