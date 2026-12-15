import { useState } from 'react';
import { CORP_POSTS, CORP_VACANCY_TIP, corpCandidates, corpDuty, corpLabel, type CorpKind, type CorpPost } from '../../sim/rail/corpOfficers';
import { corpBoardPlan } from '../../sim/rail/boardHire';
import { SEVERANCE, type Executive } from '../../sim/rail/executives';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { IconButton, type IconName } from './Icons';
import { BoardTeam, ManCard, OfficeTiles, type OfficeTile } from './OfficerTiles';

const ICON = (kind: CorpKind): Record<CorpPost, IconName> => ({ president: 'tophat', manager: kind === 'line' ? 'boat' : 'industry', treasurer: 'ledger', counsel: 'law' });

/** A works' or a line's officers as tiles: who holds each office, or three men who would, and the board. */
export function CorpOfficers({ game, act, kind, id, officers }: { game: RailGameState; act: (a: RailAction) => void; kind: CorpKind; id: number; officers?: Partial<Record<CorpPost, Executive>> }) {
  const [open, setOpen] = useState<string | null>(null);
  const icons = ICON(kind);
  const tiles: OfficeTile[] = CORP_POSTS.map((post) => ({ id: post, icon: icons[post], title: corpLabel(kind, post), tip: corpDuty(kind, post), holder: officers?.[post], vacantTip: CORP_VACANCY_TIP[post] }));
  const body = (p: string) => {
    const post = p as CorpPost;
    const e = officers?.[post];
    return (
      <div className="officer-body">
        <h4 className="label" data-tip={corpDuty(kind, post)}>{corpLabel(kind, post)}</h4>
        {e ? (
          <div className="holding">
            <ManCard e={e} kind={kind} year={game.year}>
              <IconButton icon="fire" className="quiet-btn" label={`Dismiss ${e.name}`} tip={`Dismiss him, paying ${formatDollars(e.salary * SEVERANCE)} severance`} onClick={() => act({ type: 'fireCorpOfficer', kind, id, post })} />
            </ManCard>
          </div>
        ) : (
          <ul className="plain candidates">
            {corpCandidates(game, kind, id, post).map((k, i) => (
              <li key={i}>
                <ManCard e={k} kind={kind}>
                  <IconButton icon="hire" label={`Hire ${k.name}`} tip={`Hire him at ${formatDollars(k.salary)} a year`} onClick={() => act({ type: 'hireCorpOfficer', kind, id, post, candidate: i })} />
                </ManCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };
  return (
    <>
      <h4 className="label" data-tip="Leave an office empty and the clerks run it, at a cost. Officers are paid on the scale of the company's payroll, and each one hired takes an average man's pay off the wage bill for the foremen and clerks he replaces. No one draws pay until the company opens.">Officers</h4>
      <div className="executives officers corp-officers">
        <OfficeTiles tiles={tiles} open={open} setOpen={setOpen} body={body}
          board={<BoardTeam appointTop kind={kind} plan={(b) => corpBoardPlan(game, kind, id, b)} label={(p) => corpLabel(kind, p as CorpPost)} onAppoint={(brief) => { act({ type: 'corpBoardHire', kind, id, brief }); setOpen(null); }} />} />
      </div>
    </>
  );
}
