import { BLOCS } from '../../sim/rail/blocs';
import { chairFor, chairmanCost, chairmanOdds, chairmanOf, CHAIR_HOSTILE, type BillCount, type Stage } from '../../sim/rail/billCount';
import type { BillTrack } from '../../sim/rail/federal';
import type { RailGameState } from '../../sim/rail/railGame';
import { stateChairmanProblem } from '../../sim/rail/stateBills';
import { formatDollars } from '../format';
import { Icon } from './Icons';

const names = (count: BillCount, vote: 'yes' | 'no' | 'open') => {
  const list = count.members.filter((m) => m.vote === vote).map((m) => `${m.member.name}${m.swayed ? ' (your doing)' : m.pull ? ` (${m.pull.word})` : ''}`);
  return list.length ? ` Among them ${list.join(', ')}.` : '';
};

/** How the house stands on a bill: ayes, undecided and noes, with the blocs and the named members in the tooltips. */
export function BillCountRow({ count }: { count: BillCount }) {
  const part = (k: 'yes' | 'no' | 'open') => count.blocs.filter((b) => b[k] > 0).sort((a, b) => b[k] - a[k]).map((b) => `${BLOCS[b.bloc].plural.toLowerCase()} ${b[k]}`).join(', ');
  const cells = [['no', 'against', count.no], ['open', 'undecided', count.open], ['yes', 'for', count.yes]] as const;
  return (
    <div className="bill-count" data-tip-at="below" role="group" aria-label={`${count.yes} for, ${count.open} undecided, ${count.no} against`}>
      {cells.map(([k, word, n]) => (
        <span key={k} className={k} style={{ flexGrow: Math.max(1, n) }} data-tip={`${n} ${word}${n ? `, ${part(k)}` : ''}.${names(count, k)}`}>{n}</span>
      ))}
    </div>
  );
}

/** What the stage a bill has reached means, and where the chairman stands while he has it. */
export function stageTip(game: RailGameState, body: string, b: BillTrack, dir: 1 | -1, stage: Stage, chaired: boolean): string {
  if (stage === 'vote') return 'It comes to a vote at the end of the month';
  if (stage === 'floor') return 'Out of committee and in debate. The undecided make up their minds as the vote comes on';
  const c = chaired ? chairmanOf(game, body) : undefined;
  if (!c) return 'The committee is hearing it before it goes to the floor';
  if (b.chair === 1) return `${c.name} will report it favorably`;
  if (b.chair === -1) return `${c.name} will keep it in committee, unless the members have the votes to take it from him`;
  return `${c.name} is chairman. ${chairFor(game, body, dir, b.side) < CHAIR_HOSTILE ? 'He is against it, and may keep it in committee if it is weak' : 'He will let it go to the floor'}`;
}

/** Pay the chairman to report a bill or to bury it. */
export function ChairmanMove({ game, body, side, want, onSee }: { game: RailGameState; body: string; side: 1 | -1; want: 1 | -1; onSee: () => void }) {
  const why = stateChairmanProblem(game, body);
  const c = chairmanOf(game, body);
  const odds = Math.round(chairmanOdds(game, body, side, want) * 100);
  const tip = `See the chairman, ${formatDollars(chairmanCost(game, body))}, notoriety +3. ${side === 1 ? 'He reports the bill favorably and cannot bury it.' : 'He keeps the bill in committee, unless it has too many friends.'}${c && !why ? odds === 100 ? ` ${c.name} can be bought.` : ` ${odds}% chance ${c.name} agrees. He takes nothing if he refuses.` : ''}${why ? ` (${why})` : ''}`;
  return (
    <button className="bill-move danger" disabled={!!why} data-tip={tip} aria-label={tip} onClick={onSee}>
      <Icon name="bribe" size={14} /> Chairman
    </button>
  );
}
