import { useState, type ReactNode } from 'react';
import { baronActive } from '../../sim/rail/rivals';
import { notYetArrived } from '../../sim/rail/arrival';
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
export function ObjectiveBar({ p, color, open }: { p: Progress; color: string; open?: boolean }) {
  return (
    <span className="objective" data-tip={open ? undefined : p.detail}>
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
  const change = books.yearAgo !== undefined ? books.worth - books.yearAgo : undefined;
  return (
    <div className="pol-sheet rival-sheet" role="region" aria-label={b.name}>
      <div className="pol-sheet-head">
        <Face network={network} b={b} size={84} />
        <div className="pol-sheet-facts">
          <strong className="pol-sheet-name">{onSelect ? <button className="link" onClick={() => onSelect({ kind: 'baron', id: b.id })}>{b.name}</button> : b.name}</strong>
          {b.aims?.summary && <p className="small">{b.aims.summary}</p>}
          <div className="rival-objectives">
            {progressOf(game, b).map((p) => <ObjectiveBar key={p.objective.label} p={p} color={color} open />)}
          </div>
        </div>
      </div>
      <h4 data-tip="As the papers reckon it, at the market's prices today">Fortune</h4>
      <dl className="rival-books">
        <div><dt>Ready Money</dt><dd>{formatDollarsCompact(estimate(books.cash))}</dd></div>
        <div><dt>Railroad Shares</dt><dd>{formatDollarsCompact(estimate(books.shares))}</dd></div>
        {books.bonds > 0 && <div><dt>Railroad Bonds</dt><dd>{formatDollarsCompact(estimate(books.bonds))}</dd></div>}
        {books.firms > 0 && <div><dt>Industry and Ships</dt><dd>{formatDollarsCompact(estimate(books.firms))}</dd></div>}
        {books.owed > 0 && <div data-tip="Borrowed from his broker on his shares, at the rate you would pay. If they fall too far he is called for more money, as you would be"><dt>Owes His Broker</dt><dd className="down">{formatDollarsCompact(estimate(books.owed))}</dd></div>}
        {change !== undefined && <div data-tip="Change in his fortune over the last twelve months"><dt>Year</dt><dd className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '+' : '−'}{formatDollarsCompact(estimate(Math.abs(change)))}</dd></div>}
      </dl>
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

/** The rivals still in the game as portrait tiles, each with what he is after and how near he is. */
export function RivalTiles({ game, network, onSelect }: { game: RailGameState; network: Network; onSelect?: (s: Selection) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const list = network.scenario.barons.filter((b) => b.id !== game.playingAs && !b.firm && !notYetArrived(b, game.year, game.month) && baronActive(game, b));
  if (!list.length) return null;
  return (
    <>
      <h3 data-tip="What each rival is after, and how near he is to it. Open a tile for his fortune and his last moves">Rivals</h3>
      <div className="pol-tiles rival-tiles" role="group" aria-label="Rival barons">
        {list.map((b) => {
          const on = open === b.id;
          const color = baronColor(network, b.id);
          return (
            <RivalTile key={b.id} on={on} toggle={() => setOpen(on ? null : b.id)}>
              <Face network={network} b={b} size={46} />
              <span className="pol-tile-text">
                <strong>{b.name}</strong>
                {progressOf(game, b).map((p) => <ObjectiveBar key={p.objective.label} p={p} color={color} />)}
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
