import { CORP_POSTS, CORP_VACANCY_TIP, corpCandidates, corpDuty, corpLabel, type CorpKind, type CorpPost } from '../../sim/rail/corpOfficers';
import { SEVERANCE, type Executive } from '../../sim/rail/executives';
import { sketch } from '../../sim/rail/officerTraits';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { IconButton } from './Icons';
import { sketchNow, TraitTags } from './Officers';

const skillWord = (s: number) => (s >= 0.8 ? 'first rate' : s >= 0.6 ? 'able' : s >= 0.45 ? 'middling' : 'green');

/** A works' or a line's officers: who holds each office, or three men who would. */
export function CorpOfficers({ game, act, kind, id, officers }: { game: RailGameState; act: (a: RailAction) => void; kind: CorpKind; id: number; officers?: Partial<Record<CorpPost, Executive>> }) {
  return (
    <>
      <h4 className="label" data-tip="Leave an office empty and the clerks run it, at a cost. Officers are paid on the scale of the company's payroll, and each one hired takes an average man's pay off the wage bill for the foremen and clerks he replaces.">Officers</h4>
      <div className="executives officers corp-officers">
        {CORP_POSTS.map((post) => {
          const e = officers?.[post];
          return (
            <details className="officer" key={post}>
              <summary>
                <strong data-tip={corpDuty(kind, post)}>{corpLabel(kind, post)}</strong>
                <span className={e ? '' : 'quiet down'} data-tip={e ? sketchNow(e, game.year) : CORP_VACANCY_TIP[post]}>{e ? e.name : 'vacant'}</span>
                {e && <span className="quiet small">{skillWord(e.skill)[0]!.toUpperCase() + skillWord(e.skill).slice(1)}, {formatDollars(e.salary)} a year</span>}
                {e && <TraitTags traits={e.traits} />}
              </summary>
              <div className="officer-body">
                {e ? (
                  <div className="holding">
                    <p className="quiet small">{sketchNow(e, game.year)}</p>
                    <IconButton icon="fire" className="quiet-btn" label={`Dismiss ${e.name}`} tip={`Dismiss him, paying ${formatDollars(e.salary * SEVERANCE)} severance`} onClick={() => act({ type: 'fireCorpOfficer', kind, id, post })} />
                  </div>
                ) : (
                  <ul className="plain candidates">
                    {corpCandidates(game, kind, id, post).map((k, i) => (
                      <li key={i}>
                        <span className="small"><span data-tip={sketch(k)}>{k.name}, {k.age}</span>, {skillWord(k.skill)}, {formatDollars(k.salary)} a year. <TraitTags traits={k.traits} /></span>
                        <IconButton icon="hire" label={`Hire ${k.name}`} tip={`Hire him at ${formatDollars(k.salary)} a year`} onClick={() => act({ type: 'hireCorpOfficer', kind, id, post, candidate: i })} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </>
  );
}
