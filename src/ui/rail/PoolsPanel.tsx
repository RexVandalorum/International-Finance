import { PLAYER } from '../../sim/rail/control';
import { Help, IconButton } from './Icons';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import type { Selection } from './selection';

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  onSelect: (s: Selection) => void;
}

/** Pools holding rates up, and your invitations to join them. */
export function PoolsPanel({ network, game, act, onSelect }: Props) {
  if (game.pools.length === 0) return null;
  const name = (id: string) => network.railroads.get(id)!.short;
  const link = (id: string) => <button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{name(id)}</button>;
  const join = (ids: string[]) => ids.map((id, i) => <span key={id}>{i > 0 && (i === ids.length - 1 ? ' and ' : ', ')}{link(id)}</span>);
  return (
    <section className="panel pools" aria-labelledby="pools-title">
      <h2 id="pools-title">Pools<Help topic="pools" /></h2>
      <p className="quiet small">Lines that have agreed to stop fighting and charge the standard tariff. A member who cuts its rates breaks the pool.</p>
      {game.pools.map((p) => {
        const mine = p.members.filter((id) => game.companies[id]!.controller === PLAYER);
        return (
          <div key={p.id} className="pool-card">
            <p className="small">{join(p.members)}, since {MONTH_NAMES[p.formed.month - 1]} {p.formed.year}.</p>
            {p.invited.filter((id) => game.companies[id]!.controller === PLAYER).map((id) => (
              <div key={id}>
                <p className="small"><strong>Your {name(id)} is invited to join.</strong> It would charge the standard tariff and stop the members cutting against it.</p>
                <div className="pool-actions">
                  <IconButton icon="join" text="Join" disabled={game.finished} label={`Join the pool with the ${name(id)}`} tip="Join: charge the pool's tariff and share the traffic" onClick={() => act({ type: 'joinPool', pool: p.id, railroad: id })} />
                  <IconButton icon="refuse" text="Refuse" disabled={game.finished} label="Refuse the pool" tip="Refuse: stay free to cut rates, and be cut against" onClick={() => act({ type: 'declinePool', pool: p.id, railroad: id })} />
                </div>
              </div>
            ))}
            {mine.map((id) => (
              <div key={id} className="pool-actions">
                <button className="secondary" disabled={game.finished} onClick={() => act({ type: 'leavePool', railroad: id })}>Take the {name(id)} out of the pool</button>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}
