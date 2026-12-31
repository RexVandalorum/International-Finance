import { PLAYER } from '../../sim/rail/control';
import { associationRules, BAR_MONTHS, caughtOdds, contested, DEPOSIT_RATE, EXCESS_PAID, REALLOT, type Association } from '../../sim/rail/association';
import { formatDollars, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Help, IconButton } from './Icons';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { EvenerCard } from './FreightTerms';
import type { Selection } from './selection';

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  onSelect: (s: Selection) => void;
}

/** Pools holding rates up, and your invitations to join them. */
export function PoolsPanel({ network, game, act, onSelect }: Props) {
  const agreed = (game.freight?.eveners ?? []).filter((e) => e.known);
  if (game.pools.length === 0 && !agreed.length) return null;
  const name = (id: string) => network.railroads.get(id)!.short;
  const link = (id: string) => <button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{name(id)}</button>;
  const join = (ids: string[]) => ids.map((id, i) => <span key={id}>{i > 0 && (i === ids.length - 1 ? ' and ' : ', ')}{link(id)}</span>);
  return (
    <section className="panel pools" aria-labelledby="pools-title">
      <h2 id="pools-title">Pools<Help topic="pools" /></h2>
      {game.pools.map((p) => {
        if (p.assoc) return <RegionalPool key={p.id} network={network} game={game} act={act} onSelect={onSelect} pool={p as Association} />;
        const mine = p.members.filter((id) => game.companies[id]!.controller === PLAYER);
        return (
          <div key={p.id} className="pool-card">
            <p className="small">{join(p.members)}, since {MONTH_NAMES[p.formed.month - 1]} {p.formed.year}.</p>
            {p.invited.filter((id) => game.companies[id]!.controller === PLAYER).map((id) => (
              <div key={id}>
                <p className="small"><strong>Your {name(id)} is invited to join.</strong> It would charge the standard tariff and stop the members cutting against it.</p>
                <div className="pool-actions">
                  <IconButton icon="join" text="Join" disabled={game.finished} label={`Join the pool with the ${name(id)}`} tip="Join to charge the pool's tariff and share the traffic" onClick={() => act({ type: 'joinPool', pool: p.id, railroad: id })} />
                  <IconButton icon="refuse" text="Refuse" disabled={game.finished} label="Refuse the pool" tip="Refuse and stay free to cut rates, and be cut against" onClick={() => act({ type: 'declinePool', pool: p.id, railroad: id })} />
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
      {agreed.map((e) => <EvenerCard key={`e${e.id}`} network={network} game={game} act={act} evener={e} />)}
    </section>
  );
}

/** The pool of a whole region: each member's allotment, and what last month's settlement gave it or took from it. */
function RegionalPool({ network, game, act, onSelect, pool }: Props & { pool: Association }) {
  const rules = associationRules(game);
  if (!rules) return null;
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  const yours = (id: string) => game.companies[id]?.controller === PLAYER;
  const books = pool.assoc;
  const all = Object.values(books.last).reduce((s, l) => s + l.carried, 0);
  const members = [...pool.members].sort((a, b) => Number(yours(b)) - Number(yours(a)) || (books.allot[b] ?? 0) - (books.allot[a] ?? 0));
  const now = game.year * 12 + game.month - 1;
  const out = Object.entries(books.barred).filter(([id, until]) => until > now && yours(id));
  return (
    <div className="pool-card">
      <p className="small" data-tip={bullets('Every member charges one tariff', `A road that carries over its allotment pays in ${formatPct(EXCESS_PAID, 0)} of the excess, and the roads that carried less share it`, `Each January the allotments move ${formatPct(REALLOT, 0)} of the way to what each road carried`, `A cheat loses its deposit and is out for ${BAR_MONTHS / 12} years`)}>
        <strong>{rules.name}</strong>, {rules.commissioner} commissioner, since {MONTH_NAMES[pool.formed.month - 1]} {pool.formed.year}
      </p>
      {pool.invited.filter(yours).map((id) => (
        <div key={id}>
          <p className="small"><strong>Your {name(id)} is asked to come in.</strong></p>
          <div className="pool-actions">
            <IconButton icon="join" text="Join" disabled={game.finished} label={`Join the pool with the ${name(id)}`}
              tip={bullets('You charge the agreed tariff, and the members stop cutting against you', `${formatPct(contested(game, id, pool.members), 0)} of the road's traffic is divided by allotment`, `The road puts down ${formatPct(DEPOSIT_RATE, 0)} of a year's receipts, back when it leaves in good standing`)}
              onClick={() => act({ type: 'joinPool', pool: pool.id, railroad: id })} />
            <IconButton icon="refuse" text="Refuse" disabled={game.finished} label="Refuse the pool" tip="Stay free to cut rates, and be cut against. You are asked again in January" onClick={() => act({ type: 'declinePool', pool: pool.id, railroad: id })} />
          </div>
        </div>
      ))}
      {out.map(([id, until]) => <p key={id} className="small">Your {name(id)} is out of the pool until {MONTH_NAMES[until % 12]} {Math.floor(until / 12)}.</p>)}
      <table className="pool-books small">
        <thead><tr>
          <th scope="col">Road</th>
          <th scope="col" className="num" data-tip="Its part of the traffic the members compete for">Allotted</th>
          <th scope="col" className="num" data-tip="Its part of that traffic last month">Carried</th>
          <th scope="col" className="num" data-tip="Last month's settlement. A minus sign is money paid in">Settled</th>
        </tr></thead>
        <tbody>
          {members.map((id) => {
            const l = books.last[id];
            return (
              <tr key={id} className={yours(id) ? 'you' : ''}>
                <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{name(id)}</button></td>
                <td className="num">{formatPct(books.allot[id] ?? 0)}</td>
                <td className="num">{l && all > 0 ? formatPct(l.carried / all) : '–'}</td>
                <td className="num">{l ? formatDollars(l.paid) : '–'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {members.filter(yours).map((id) => {
        const odds = caughtOdds(game, id);
        return (
          <div key={id}>
            {odds > 0 && <p className="small" data-tip="Deeper rebates and more of them are easier to find. End them in the road's Back room."><strong>Your {name(id)} is cheating.</strong> {formatPct(odds)} a month to be caught.</p>}
            <div className="pool-actions">
              <button className="secondary" disabled={game.finished} data-tip={`Its deposit of ${formatDollars(books.deposit[id] ?? 0)} comes back, and it may cut rates and be cut against`} onClick={() => act({ type: 'leavePool', railroad: id })}>Take the {name(id)} out of the pool</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
