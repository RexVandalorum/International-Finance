import { useState } from 'react';
import { isMania } from '../../sim/rail/era';
import { BID_KEEP, bidCost, bidOdds, bidProblem, BOSS_TRAITS, BOSSES, bossesNow, bossPrice, isMine, retainProblem } from '../../sim/rail/bosses';
import { playerStates } from '../../sim/rail/lobbying';
import { CONGRESS } from '../../sim/rail/politics';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Help } from './Icons';

/** One boss: his name, machine, nature and price, and the button to take him on or let him go. */
export function BossRow({ game, act, id }: { game: RailGameState; act: (a: RailAction) => void; id: string }) {
  const b = BOSSES[id]!;
  const mine = isMine(game, id);
  const sold = game.bosses?.sold[id];
  const rival = sold && worldOf(game).scenario.barons.find((x) => x.id === sold.baron);
  const why = mine ? null : retainProblem(game, id);
  return (
    <li className={`boss${mine ? ' mine' : ''}${sold ? ' sold' : ''}`}>
      <span className="who" data-tip={b.blurb}><strong>{b.name}</strong> <span className="quiet small">{b.machine}, {b.body}</span></span>
      <span className="traits">
        {b.traits.map((t) => <span key={t} className={`tag trait ${t}`} data-tip={BOSS_TRAITS[t].tip}>{BOSS_TRAITS[t].label}</span>)}
      </span>
      <span className="num small" data-tip="A month">{formatDollars(bossPrice(game, id))}</span>
      {sold?.defected && !sold.tried && !bidProblem(game, id, 'better') && (
        <button className="bill-move" data-tip={`Bid ${formatDollars(bidCost(game, id, 'better'))}: ${Math.round(bidOdds(game, id, 'better') * 100)}% he comes back; if not he keeps ${formatDollars(Math.round(bidCost(game, id, 'better') * BID_KEEP))}. One bid only.`}
          onClick={() => act({ type: 'bossBid', id, tier: 'better' })}>Buy back</button>
      )}
      {sold
        ? <span className="tag sold" data-tip={`Works against you for ${sold.months} more months`}>{rival ? rival.name.split(' ').pop() : 'a rival'}'s</span>
        : mine
          ? <button className="bill-move" onClick={() => act({ type: 'boss', id, retain: false })}>Let go</button>
          : <button className="bill-move" disabled={!!why} data-tip={why ?? 'Warms his house, pushes its bills your way, helps your men in close races'} onClick={() => act({ type: 'boss', id, retain: true })}>Retain</button>}
    </li>
  );
}

/** The machines: the bosses at work now, yours first. */
export function BossesPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [all, setAll] = useState(false);
  const now = bossesNow(game);
  if (!now.length) return null;
  const mineStates = playerStates(game);
  const near = now.filter((id) => isMine(game, id) || game.bosses?.sold[id] || BOSSES[id]!.body === CONGRESS || mineStates.has(BOSSES[id]!.body));
  const list = (all ? now : near).sort((a, b) => Number(isMine(game, b)) - Number(isMine(game, a)));
  return (
    <section className="panel bosses" aria-labelledby="bosses-title">
      <h2 id="bosses-title">{isMania(game.scenarioId) ? 'Election Agents' : 'The Bosses'}<Help topic="bosses" /></h2>
      {list.length === 0 && <p className="quiet small">No machine where your roads run.</p>}
      <ul className="plain">
        {list.map((id) => <BossRow key={id} game={game} act={act} id={id} />)}
      </ul>
      {near.length < now.length && <button className="link small" onClick={() => setAll(!all)}>{all ? 'Where your roads run' : `All ${now.length}`}</button>}
    </section>
  );
}
