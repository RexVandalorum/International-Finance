import { BOARD, PLAYER } from './control';
import { coin } from './money';
import { canManage, parOf, trailing, worldOf, type RailGameState, type RailNews } from './railGame';

// Leases. A road may rent another's whole line for a fixed yearly rental, paid
// as a guaranteed dividend to the leased road's shareholders, for 999 years.
// The lessee runs the line and keeps what it earns, good years and bad; the
// lessor's board does nothing but collect the rental and pay it out. The
// Pennsylvania took the Fort Wayne road this way in 1869, and the Central the
// Harlem in 1873. Control without a majority: the lessor's shares stay where
// they are, and whoever holds them gets the rental.

export interface Lease {
  /** The road that rents the line and runs it. */
  to: string;
  /** The rental, dollars a year, fixed when signed: new shares the lessor issues share it. */
  rental: number;
  /** When it was signed. */
  year: number;
  month: number;
}

/** The least rental a lessor's board takes, a share of par a year. */
export const LEASE_FLOOR = 0.05;
/** What a board asks over the dividend it pays and what it earns. */
export const LEASE_PREMIUM = 1.15;
/** The most a board can ask, a share of par a year. */
export const LEASE_CEILING = 0.14;
/** What surrendering a lease costs: this many years' rental, paid to the lessor. */
export const SURRENDER_YEARS = 1;

/** The lease a road is under, if any. */
export const leaseOf = (state: Pick<RailGameState, 'companies'>, id: string): Lease | undefined => state.companies[id]?.lease;

/** The roads a road holds under lease. */
export function leasedBy(state: Pick<RailGameState, 'companies'>, lessee: string): string[] {
  return Object.entries(state.companies).filter(([, c]) => c.lease?.to === lessee).map(([id]) => id);
}

/** Whether two roads meet at a city. */
export function connected(state: RailGameState, a: string, b: string): boolean {
  const { network } = worldOf(state);
  const cities = (id: string) => new Set((network.railroads.get(id)?.segments ?? []).flatMap((s) => [s.from, s.to]));
  const x = cities(a);
  return [...cities(b)].some((c) => x.has(c));
}

/** The rental the lessor's board asks, dollars a share a year: over its dividend and its earnings, at least the floor. */
export function leaseAsk(state: RailGameState, lessor: string): number {
  const c = state.companies[lessor]!;
  const par = parOf(c);
  const earned = Math.max(0, trailing(c.results, 12).net) / Math.max(1, c.shares);
  const ask = Math.max(par * LEASE_FLOOR, c.dividend * LEASE_PREMIUM, earned * LEASE_PREMIUM);
  return Math.round(Math.min(par * LEASE_CEILING, ask) * 4) / 4;
}

/** The rental a year in dollars, at a rate a share. */
export const leaseRental = (state: Pick<RailGameState, 'companies'>, lessor: string, perShare: number) => Math.round(perShare * (state.companies[lessor]?.shares ?? 0));

export function leaseProblem(state: RailGameState, lessee: string, lessor: string): string | null {
  if (state.companies[lessee] && !canManage(state, lessee)) return 'You do not run the road that would take the lease.';
  return leaseBar(state, lessee, lessor);
}

/** What stands in the way of a lease, whoever runs the road that would take it. */
export function leaseBar(state: RailGameState, lessee: string, lessor: string): string | null {
  const e = state.companies[lessee];
  const l = state.companies[lessor];
  if (!e || !l || lessee === lessor) return 'Choose another road.';
  if (e.lease) return 'A leased road cannot take a lease of its own.';
  if (l.lease) return 'That road is already leased.';
  if (leasedBy(state, lessor).length) return 'That road holds leases of its own.';
  if (l.receivership > 0) return 'That road is in the hands of a receiver.';
  if (l.controller !== PLAYER && l.controller !== BOARD) return 'Its chair is held by a rival, who will not rent you his line.';
  if (!connected(state, lessee, lessor)) return 'The lines do not meet.';
  if (state.trunks?.contests.some((c) => c.road === lessor)) return 'The trunk lines are bidding for its lease, so bid against them.';
  const year = leaseRental(state, lessor, leaseAsk(state, lessor));
  if (e.treasury < year / 4) return `The ${worldOf(state).network.railroads.get(lessee)?.short ?? 'road'} should have a quarter's rental, ${coin(year / 4)}, in its treasury.`;
  return null;
}

/** Sign a lease at the board's asking rental, or at a rental bid for it. Mutates the state; the caller checks leaseProblem. */
export function signLease(state: RailGameState, lessee: string, lessor: string, news: RailNews[], rate?: number): void {
  const { network } = worldOf(state);
  const perShare = rate ?? leaseAsk(state, lessor);
  const l = state.companies[lessor]!;
  l.lease = { to: lessee, rental: leaseRental(state, lessor, perShare), year: state.year, month: state.month };
  l.controller = state.companies[lessee]!.controller;
  l.challenge = false;
  const a = network.railroads.get(lessee)!;
  const z = network.railroads.get(lessor)!;
  news.push({ kind: 'control', railroad: lessor, text: `The ${a.name} leases the ${z.name} for 999 years, at a rental of ${coin(perShare, 2)} a share a year, or ${Math.round((perShare / parOf(l)) * 100)}% on its stock, guaranteed. The ${a.short} runs the line from today.` });
}

export function surrenderCost(state: Pick<RailGameState, 'companies'>, lessor: string): number {
  const lease = leaseOf(state, lessor);
  return lease ? Math.round(lease.rental * SURRENDER_YEARS) : 0;
}

export function surrenderProblem(state: RailGameState, lessor: string): string | null {
  const lease = leaseOf(state, lessor);
  if (!lease) return 'That road is not leased.';
  if (!canManage(state, lease.to)) return 'You do not run the road that holds the lease.';
  if (state.companies[lease.to]!.treasury < surrenderCost(state, lessor)) return `It costs a year's rental, ${coin(surrenderCost(state, lessor))}, to buy the lessor out.`;
  return null;
}

/** Give a line back to its own board, paying a year's rental. Mutates the state. */
export function surrenderLease(state: RailGameState, lessor: string, news: RailNews[]): void {
  const lease = leaseOf(state, lessor)!;
  const cost = surrenderCost(state, lessor);
  state.companies[lease.to]!.treasury -= cost;
  const l = state.companies[lessor]!;
  l.treasury += cost;
  delete l.lease;
  l.controller = (state.holdings[lessor] ?? 0) > l.shares / 2 ? PLAYER : BOARD;
  const { network } = worldOf(state);
  news.push({ kind: 'control', railroad: lessor, text: `The ${network.railroads.get(lease.to)?.short} gives up its lease of the ${network.railroads.get(lessor)?.name}, paying ${coin(cost)} to be let off. The line goes back to its own board.` });
}

/**
 * A month of the leases, after the trains have run: each lessee takes its
 * leased line's net and pays the month's rental into its treasury, and runs
 * it whoever sits in its chair. A lease whose lessee is gone ends. Mutates
 * the state.
 */
export function leasesMonth(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, l] of Object.entries(state.companies)) {
    const lease = l.lease;
    if (!lease) continue;
    const e = state.companies[lease.to];
    if (!e) {
      delete l.lease;
      l.controller = BOARD;
      news.push({ kind: 'control', railroad: id, text: `The ${network.railroads.get(id)?.name} lease ends with the road that held it. The line goes back to its own board.` });
      continue;
    }
    // The lessee keeps what the line earns, or makes up what it loses.
    const net = l.results[l.results.length - 1]?.net ?? 0;
    l.treasury -= net;
    e.treasury += net;
    // And pays the rental, which the lessor's board pays out at the half-year.
    const rent = Math.round(lease.rental / 12);
    e.treasury -= rent;
    l.treasury += rent;
    // Whoever runs the lessee runs the line.
    if (l.controller !== e.controller) {
      l.controller = e.controller;
      l.challenge = false;
    }
  }
}

/** The dividend a leased road declares for a half-year, dollars a share: the rental, whatever it earned. */
export function leaseDividend(state: Pick<RailGameState, 'companies'>, id: string): number | null {
  const c = state.companies[id];
  if (!c?.lease) return null;
  return Math.floor((c.lease.rental / Math.max(1, c.shares) / 2) * 100) / 100;
}
