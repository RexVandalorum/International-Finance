import { useState, type ReactNode } from 'react';
import { housesSaid, lendersTo } from '../../sim/rail/bankBooks';
import { baronActive } from '../../sim/rail/rivals';
import { notYetArrived } from '../../sim/rail/arrival';
import { PLAYER } from '../../sim/rail/control';
import { drawsIn, scoresOf, SORE, whoName } from '../../sim/rail/grudges';
import { leagueOf, namesOf } from '../../sim/rail/league';
import { progressOf, type Progress } from '../../sim/rail/objectives';
import { movesOf, rivalBooks } from '../../sim/rail/rivalMoves';
import type { Network } from '../../sim/rail/network';
import type { RailGameState } from '../../sim/rail/railGame';
import type { Baron } from '../../sim/rail/types';
import { BaronPortrait, hasBaronLikeness } from '../paint/BaronPortrait';
import { formatDollarsCompact } from '../format';
import { baronColor, type Selection } from './selection';
import { estimate } from './Gazette';

const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

/** One objective as a bar, with where it stands in the tip. */
export function ObjectiveBar({ p, color, open, lost }: { p: Progress; color: string; open?: boolean; lost?: string }) {
  return (
    <span className="objective" data-tip={lost ? `${open ? '' : `${p.detail}. `}The next best thing. He gave up on "${lost}"` : open ? undefined : p.detail}>
      <span className="objective-label">{p.objective.label}</span>
      <span className="objective-track"><span className="objective-fill" style={{ width: `${Math.round(p.value * 100)}%`, background: color }} /></span>
      {open && <span className="quiet small">{p.detail}</span>}
    </span>
  );
}

function Face({ network, b, size }: { network: Network; b: Baron; size: number }) {
  if (hasBaronLikeness(b.id, network.scenario.id)) return <BaronPortrait scenarioId={network.scenario.id} id={b.id} size={size} mount={false} label={b.name} />;
  const initials = b.name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).slice(0, 2).join('');
  return <span className="rival-initials" style={{ width: size, height: size, background: baronColor(network, b.id) }} aria-hidden="true">{initials}</span>;
}

/** What is known of one rival: his objectives, his fortune by heads, and his last moves. */
function RivalSheet({ game, network, b, onSelect }: { game: RailGameState; network: Network; b: Baron; onSelect?: (s: Selection) => void }) {
  const books = rivalBooks(game, b);
  const moves = movesOf(game, b);
  const color = baronColor(network, b.id);
  const scores = scoresOf(game, b);
  const league = leagueOf(game, b.id);
  const drawn = drawsIn(game, b);
  const lenders = lendersTo(game, b.id).slice(0, 3).map((x) => x.h.id);
  const change = books.yearAgo !== undefined ? books.worth - books.yearAgo : undefined;
  return (
    <div className="pol-sheet rival-sheet" role="region" aria-label={b.name}>
      <div className="pol-sheet-head">
        <Face network={network} b={b} size={84} />
        <div className="pol-sheet-facts">
          <strong className="pol-sheet-name">{onSelect ? <button className="link" onClick={() => onSelect({ kind: 'baron', id: b.id })}>{b.name}</button> : b.name}</strong>
          {b.aims?.summary && <p className="small">{b.aims.summary}</p>}
          <div className="rival-objectives">
            {progressOf(game, b).map((p) => <ObjectiveBar key={p.objective.label} p={p} color={color} open lost={lostFor(game, b, p)} />)}
          </div>
        </div>
      </div>
      <h4 data-tip="As the papers reckon it, at the market's prices today">Fortune</h4>
      <dl className="rival-books">
        <div><dt>Ready Money</dt><dd>{formatDollarsCompact(estimate(books.cash))}</dd></div>
        <div><dt>Railroad Shares</dt><dd>{formatDollarsCompact(estimate(books.shares))}</dd></div>
        {books.bonds > 0 && <div><dt>Railroad Bonds</dt><dd>{formatDollarsCompact(estimate(books.bonds))}</dd></div>}
        {books.firms > 0 && <div><dt>Industry and Ships</dt><dd>{formatDollarsCompact(estimate(books.firms))}</dd></div>}
        {books.owed > 0 && <div data-tip={`Borrowed from his broker on his shares, at the rate you would pay. If they fall too far he is called for more money, as you would be${lenders.length ? `. ${housesSaid(lenders).replace(/^./, (c) => c.toUpperCase())} lent it` : ''}`}><dt>Owes His Broker</dt><dd className="down">{formatDollarsCompact(estimate(books.owed))}</dd></div>}
        {change !== undefined && <div data-tip="Change in his fortune over the last twelve months"><dt>Year</dt><dd className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '+' : '−'}{formatDollarsCompact(estimate(Math.abs(change)))}</dd></div>}
      </dl>
      {scores.length > 0 && (
        <>
          <h4 data-tip="Injuries fade over a few years. Past the mark he goes out of his way to get his own back, by a rate war, a raid or a lawsuit">Scores to Settle</h4>
          <ul className="plain rival-scores">
            {scores.map((s) => (
              <li key={s.who} data-tip={`For ${s.over}`}>
                <span>{s.who === PLAYER ? 'You' : whoName(game, s.who)}</span>
                <span className="objective-track score-track" role="meter" aria-label={`How much he has against ${whoName(game, s.who)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.score * 100)}>
                  <span className={`objective-fill${s.score >= SORE ? ' sore' : ''}`} style={{ width: `${Math.round(s.score * 100)}%` }} />
                  <span className="score-mark" style={{ left: `${SORE * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {league && <p className="small">Acting with {namesOf(game, league.members.filter((m) => m !== b.id))} against {whoName(game, league.against)}.</p>}
      {drawn && <p className="small">Drawing in after {drawn}.</p>}
      {moves.length > 0 && (
        <>
          <h4>Last Moves</h4>
          <ul className="plain rival-moves">
            {moves.map((m) => <li key={`${m.year}-${m.month}-${m.text}`}><span className="quiet small">{MONTHS[m.month - 1]} {m.year}</span> {m.text}</li>)}
          </ul>
        </>
      )}
    </div>
  );
}

/** The objective he gave up for this one, if he did. */
const lostFor = (game: RailGameState, b: Baron, p: Progress) => game.baronGoals?.[b.id]?.find((g) => g.now?.label === p.objective.label)?.lost;

/** One line on a tile where he has a score to settle with you, or is sworn against you. */
function Mood({ game, b }: { game: RailGameState; b: Baron }) {
  if (leagueOf(game, b.id)?.against === PLAYER) return <span className="pol-standing down small">Sworn against you</span>;
  const mine = scoresOf(game, b, SORE).find((s) => s.who === PLAYER);
  return mine ? <span className="pol-standing down small" data-tip={`For ${mine.over}`}>Has a score to settle with you</span> : null;
}

/** The rivals still in the game as portrait tiles, each with what he is after and how near he is. */
export function RivalTiles({ game, network, onSelect }: { game: RailGameState; network: Network; onSelect?: (s: Selection) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const list = network.scenario.barons.filter((b) => b.id !== game.playingAs && !b.firm && !notYetArrived(b, game.year, game.month) && baronActive(game, b));
  if (!list.length) return null;
  return (
    <>
      <h3 data-tip="What each rival is after, and how near he is to it. Open a tile for his fortune, the scores he has to settle and his last moves">Rivals</h3>
      {game.league && <p className={`small rival-league${game.league.against === PLAYER ? ' down' : ''}`} data-tip="They leave each other's roads alone, buy into his together, vote their shares as one, and cut rates against him sooner. It ends when he has been cut down to size, or when they fall out"><strong>{namesOf(game, game.league.members)}</strong> are acting together against <strong>{whoName(game, game.league.against)}</strong>.</p>}
      <div className="pol-tiles rival-tiles" role="group" aria-label="Rival barons">
        {list.map((b) => {
          const on = open === b.id;
          const color = baronColor(network, b.id);
          return (
            <RivalTile key={b.id} on={on} toggle={() => setOpen(on ? null : b.id)}>
              <Face network={network} b={b} size={46} />
              <span className="pol-tile-text">
                <strong>{b.name}</strong>
                {progressOf(game, b).map((p) => <ObjectiveBar key={p.objective.label} p={p} color={color} lost={lostFor(game, b, p)} />)}
                <Mood game={game} b={b} />
              </span>
            </RivalTile>
          );
        }).flatMap((tile, i) => (open === list[i]!.id ? [tile, <RivalSheet key="sheet" game={game} network={network} b={list[i]!} onSelect={onSelect} />] : [tile]))}
      </div>
    </>
  );
}

function RivalTile({ on, toggle, children }: { on: boolean; toggle: () => void; children: ReactNode }) {
  return <button className={`pol-tile rival-tile${on ? ' open' : ''}`} aria-expanded={on} onClick={toggle}>{children}</button>;
}
