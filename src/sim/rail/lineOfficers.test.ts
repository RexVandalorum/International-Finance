import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { monthIndex } from './industry';
import { makeOfficer } from './executives';
import { appointCorp } from './corpOfficers';
import { fleetOrder, fleetSale, lineOfficersMonth, reviewDue, routeChange } from './lineOfficers';
import { planLine, vesselCost, type ShippingLine } from './shipping';

const NYC = 'ny-central-1853';

/** A lake line out of Buffalo, a year old, with officers of this skill. */
function withLine(skill = 0.8, calls = ['cleveland'], cls: 'propeller' | 'schooner' = 'propeller'): { g: RailGameState; l: ShippingLine } {
  let g = newRailGame(NYC, 4);
  g = railStep(g, { type: 'foundLine', kind: 'lake', home: 'buffalo', calls, cls, capital: vesselCost(g, cls) + 20_000 });
  const l = g.shippingLines![0]!;
  for (const v of l.fleet) { delete v.building; v.built = monthIndex(g.year, g.month) - 12; }
  l.founded = [g.year - 1, g.month];
  for (const post of ['president', 'manager', 'treasurer', 'counsel'] as const) {
    appointCorp(g, 'line', l.id, post, { ...makeOfficer(g, `t|${post}`, 'A. Man', post === 'manager' ? 'superintendent' : post, 0), skill });
  }
  return { g, l };
}

const books = (l: ShippingLine, load: number) => {
  l.books = Array.from({ length: 6 }, (_, i) => ({ year: 1853, month: 5 + i, tons: 1, passengers: 1, freightRevenue: 5000, passengerRevenue: 0, revenue: 5000, crew: 1000, fuel: 1000, portDues: 0, repairs: 0, insurance: 0, agents: 0, interest: 0, net: 3000, load }));
};

describe('shipping line officers', () => {
  it('moves the ports toward more profit, and only with a president', () => {
    const { g, l } = withLine();
    const network = worldOf(g).network;
    const route = routeChange(g, network, l);
    expect(route).not.toBeNull();
    expect(planLine(g, network, { ...l, calls: route! }, 6).net).toBeGreaterThan(planLine(g, network, l, 6).net);
    delete l.officers!.president;
    expect(routeChange(g, network, l)).toBeNull();
  });

  it('orders a boat for a fleet running full, borrowing on bonds when the treasury is short', () => {
    const { g, l } = withLine(0.95, ['cleveland', 'toronto', 'erie', 'oswego', 'dunkirk', 'ashtabula'], 'schooner');
    const network = worldOf(g).network;
    books(l, 0.98);
    l.treasury = 14_000;
    const order = fleetOrder(g, network, l);
    expect(order).not.toBeNull();
    expect(order!.borrow).toBeGreaterThan(0);
    expect(order!.gain).toBeGreaterThan(0);
    lineOfficersMonth({ ...g, month: 12 - (l.id % 6) }, network, []);
    expect(l.fleet.filter((v) => v.building)).toHaveLength(1);
    expect(l.bonds?.length).toBe(1);
    // Running light, it orders nothing; with no treasurer, nothing at all.
    books(l, 0.4);
    expect(fleetOrder(g, network, l)).toBeNull();
    books(l, 0.98);
    delete l.officers!.treasurer;
    expect(fleetOrder(g, network, l)).toBeNull();
  });

  it('sells the oldest boat from a fleet running light only when that pays', () => {
    const { g, l } = withLine();
    const network = worldOf(g).network;
    books(l, 0.1);
    expect(fleetSale(g, network, l)).toBeNull(); // one boat: nothing to sell
    l.fleet.push({ ...l.fleet[0]!, id: 99, name: 'B', built: monthIndex(g.year, g.month) - 200 });
    const sale = fleetSale(g, network, l);
    expect(sale?.id).toBe(99);
  });

  it('leaves a line alone when you keep the running, and reviews each line twice a year', () => {
    const { g, l } = withLine(0.9, ['cleveland', 'erie', 'oswego', 'dunkirk']);
    books(l, 0.98);
    l.keepHand = true;
    const calls = [...l.calls];
    const fleet = l.fleet.length;
    for (let m = 1; m <= 12; m++) lineOfficersMonth({ ...g, month: m }, worldOf(g).network, []);
    expect(l.calls).toEqual(calls);
    expect(l.fleet).toHaveLength(fleet);
    const due = Array.from({ length: 12 }, (_, i) => reviewDue(l, g.year, i + 1)).filter(Boolean);
    expect(due).toHaveLength(2);
  });
});
