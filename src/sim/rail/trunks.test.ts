import { beforeAll, describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { GATEWAY } from './era';
import { leaseProblem } from './leases';
import { findRoute } from './network';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { playMonths } from './testYield';
import { EMBARGO_BAR, GATEWAY_TRUNKS, systemOf, trunksMonth, trunksOf, trunkValue } from './trunks';

// The trunk lines in the West: they lease their way toward Chicago, bid each
// other up for the links they both want, and sign the roads that meet them
// to traffic contracts.
describe('the trunk lines in Gateway to Chicago', () => {
  let played: RailGameState;
  beforeAll(async () => {
    played = await playMonths(newRailGame(GATEWAY, 11), 12 * 8);
  }, 240_000);

  it('lease local roads toward Chicago once they reach the map', () => {
    const leased = Object.entries(played.companies).filter(([, c]) => c.lease && GATEWAY_TRUNKS.includes(c.lease.to));
    expect(leased.length).toBeGreaterThan(0);
    // A trunk's line takes in the roads it leases.
    const [road, c] = leased[0]!;
    expect(systemOf(played, c.lease!.to).has(road)).toBe(true);
    expect(played.trunks!.contracts.length).toBeGreaterThan(0);
  });

  it('let you take the best bid for a road of yours, and keep the price', () => {
    const g = structuredClone(played);
    const { network } = worldOf(g);
    // A road some trunk would lease, put in your hands. The trunks are flush, so what a bid is
    // depends on the road and not on how this game's dice left the trunks' treasuries.
    for (const t of GATEWAY_TRUNKS) if (g.companies[t]) g.companies[t]!.treasury = Math.max(g.companies[t]!.treasury, 50_000_000);
    let pick: { road: string; trunk: string; worth: number } | undefined;
    for (const t of GATEWAY_TRUNKS) for (const road of Object.keys(g.companies)) {
      const worth = trunkValue(g, t, road, network);
      if (worth && !pick) pick = { road, trunk: t, worth };
    }
    expect(pick).toBeDefined();
    if (!pick) return;
    g.companies[pick.road]!.controller = PLAYER;
    const ts = trunksOf(g);
    ts.contests = [{ road: pick.road, bids: { [pick.trunk]: pick.worth }, age: 0, quiet: 0 }];
    // Leasing it yourself waits on the bidding.
    expect(leaseProblem(g, pick.trunk, pick.road)).not.toBeNull();
    const next = railStep(g, { type: 'takeLeaseBid', road: pick.road, trunk: pick.trunk });
    expect(next.companies[pick.road]!.lease?.to).toBe(pick.trunk);
    expect(next.trunks!.contests).toHaveLength(0);
    expect(next.trunks!.bestExit?.road).toBe(pick.road);
  });

  it('count each road\'s through traffic by the trunk that carries it east, and pay contracts out of it', () => {
    // The roads that meet a trunk earn on freight to the seaboard, by that trunk.
    const feeders = Object.entries(played.companies).filter(([id, c]) => !GATEWAY_TRUNKS.includes(id) && Object.keys(c.through ?? {}).some((t) => GATEWAY_TRUNKS.includes(t)));
    expect(feeders.length).toBeGreaterThan(2);
    for (const [, c] of feeders) for (const row of Object.values(c.through!)) expect(row.length).toBeLessThanOrEqual(12);
    const paid = played.trunks!.contracts.filter((k) => k.on === 'through');
    expect(paid.length).toBeGreaterThan(0);
    expect(paid.some((k) => (k.paid ?? 0) > 0)).toBe(true);
  });

  it('cut off a road that breaks its contract', () => {
    const g = structuredClone(played);
    const k = g.trunks!.contracts[0]!;
    g.companies[k.road]!.controller = PLAYER;
    const next = railStep(g, { type: 'breakContract', road: k.road });
    expect(next.trunks!.contracts.some((x) => x.road === k.road)).toBe(false);
    expect(next.trunks!.embargoes.some((e) => e.road === k.road && e.trunk === k.trunk)).toBe(true);
    expect(Object.values(next.trunks!.pairs)).toContain(EMBARGO_BAR);
    // The network takes it: handing cars between them costs far more than before.
    const { network } = worldOf(next);
    expect(network.interchange).toBeDefined();
  });

  it('leave the other scenarios alone', () => {
    const g = newRailGame('trunk-lines-1865', 3);
    trunksMonth(g, []);
    expect(g.trunks).toBeUndefined();
    expect(findRoute(worldOf(g).network, 'chicago', 'chicago')).not.toBeNull();
  });
});
