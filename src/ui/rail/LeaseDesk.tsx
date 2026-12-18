import { useState } from 'react';
import { connected, leaseAsk, leasedBy, leaseOf, leaseProblem, leaseRental, surrenderCost, surrenderProblem } from '../../sim/rail/leases';
import type { Network } from '../../sim/rail/network';
import { parOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';

/**
 * A road's leases: the line it is leased to, or the lines it holds and one
 * more it could take. What a lease is lives in the tooltips.
 */
export function LeaseDesk({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const lease = leaseOf(game, railroad);
  const held = leasedBy(game, railroad);
  const candidates = Object.keys(game.companies).filter((id) => id !== railroad && !game.companies[id]!.lease && connected(game, railroad, id) && network.railroads.has(id));
  const [pick, setPick] = useState('');
  const target = candidates.includes(pick) ? pick : candidates[0] ?? '';
  if (lease) {
    const why = surrenderProblem(game, railroad);
    return (
      <div className="lease-desk">
        <h3 data-tip="The lessee runs the line and keeps what it earns, and this road's shareholders get the rental as their dividend">Leased</h3>
        <p className="small">To the {short(lease.to)} since {lease.year}, {formatDollars(lease.rental)} a year.</p>
        <button className="link small" disabled={!!why} data-tip={why ?? `Give the line back to its board for a year's rental, ${formatDollars(surrenderCost(game, railroad))}`} onClick={() => act({ type: 'surrenderLease', lessor: railroad })}>Give it up</button>
      </div>
    );
  }
  if (game.companies[railroad]?.controller !== 'player') return null;
  const ask = target ? leaseAsk(game, target) : 0;
  const why = target ? leaseProblem(game, railroad, target) : 'No road meets this one.';
  const tc = target ? game.companies[target] : undefined;
  return (
    <div className="lease-desk">
      <h3 data-tip="Rent a connecting road's whole line for 999 years. You run it and keep what it earns, and pay its shareholders a fixed rental whatever it earns. Control without buying its stock.">Leases</h3>
      {held.length > 0 && (
        <ul className="plain small">
          {held.map((id) => {
            const no = surrenderProblem(game, id);
            return (
              <li key={id}>
                <strong>{short(id)}</strong> <span className="quiet">{formatDollars(leaseOf(game, id)!.rental)}/yr</span>{' '}
                <button className="link small" disabled={!!no} data-tip={no ?? `Give it back for a year's rental, ${formatDollars(surrenderCost(game, id))}`} onClick={() => act({ type: 'surrenderLease', lessor: id })}>Give up</button>
              </li>
            );
          })}
        </ul>
      )}
      {candidates.length > 0 && (
        <div className="lease-offer">
          <select aria-label="Road to lease" value={target} onChange={(e) => setPick(e.target.value)}>
            {candidates.map((id) => <option key={id} value={id}>{short(id)}</option>)}
          </select>
          {tc && <span className="small quiet" data-tip={`Its board asks ${formatDollars(ask)} a share a year, ${Math.round((ask / parOf(tc)) * 100)}% on par, and it pays ${formatDollars(tc.dividend)} now`}>{formatDollars(leaseRental(game, target, ask))}/yr</span>}
          <button className="small" disabled={!!why} data-tip={why ?? 'Sign for 999 years at the asking rental'} onClick={() => act({ type: 'lease', lessee: railroad, lessor: target })}>Lease</button>
        </div>
      )}
    </div>
  );
}
