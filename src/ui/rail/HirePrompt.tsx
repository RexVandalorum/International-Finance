import { useState } from 'react';
import { candidates, VACANCY_TIP, MAX_POSTS, POST_DUTY, POST_LABEL, POSTS, postsHeld, SELF_SALARY, type Post } from '../../sim/rail/executives';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { railBoardPlan } from '../../sim/rail/boardHire';
import { BoardTeam, Bullets, TraitTags } from './OfficerTiles';
import { Icon } from './Icons';

const skillWord = (s: number) => (s >= 0.8 ? 'first rate' : s >= 0.6 ? 'able' : s >= 0.45 ? 'middling' : 'green');

/** When you win a road: fill its offices in one go, or leave them to yourself. */
export function HirePrompt({ game, railroad, name, act, onDone }: { game: RailGameState; railroad: string; name: string; act: (a: RailAction) => void; onDone: () => void }) {
  const c = game.companies[railroad]!;
  const open = POSTS.filter((p) => !c.execs?.[p]);
  const fresh = !!c.founded && c.results.length === 0;
  const best = (post: Post) => {
    const list = candidates(game, railroad, post);
    return list.reduce((b, k, i) => (k.skill > list[b]!.skill ? i : b), 0);
  };
  // Pick each man yourself, or let the board hire a team to an instruction of yours.
  const [byBoard, setByBoard] = useState(false);
  const [choice, setChoice] = useState<Partial<Record<Post, number | 'self'>>>(() => Object.fromEntries(open.map((p) => [p, best(p)])));
  const salaries = open.reduce((s, p) => {
    const i = choice[p];
    return s + (i === undefined ? 0 : i === 'self' ? SELF_SALARY[p] : candidates(game, railroad, p)[i]!.salary);
  }, 0);
  const selfRoom = postsHeld(game).length + Object.values(choice).filter((v) => v === 'self').length < MAX_POSTS;
  const hire = () => {
    for (const p of open) {
      const i = choice[p];
      if (i === 'self') act({ type: 'takePost', railroad, post: p });
      else if (i !== undefined) act({ type: 'hire', railroad, post: p, candidate: i });
    }
    onDone();
  };
  return (
    <div className="modal-back" role="presentation">
      <div className="modal hire-prompt" role="dialog" aria-modal="true" aria-labelledby="hire-title">
        <h2 id="hire-title">{fresh ? `Officers for the ${name}` : `The ${name} Is Yours`}</h2>
        <p className="small">{fresh ? 'A new company needs its officers before it lays a rail. ' : ''}Running every office yourself soon gets cumbersome. Choose officers for the posts now. Each runs his own levers and adds what he is good at. Take a post yourself to draw its salary and learn the job, or leave it vacant to set its levers without anyone's help.</p>
        <div className="hire-mode" role="radiogroup" aria-label="Who picks the officers">
          <button type="button" role="radio" aria-checked={!byBoard} className={`secondary small${!byBoard ? ' active' : ''}`} onClick={() => setByBoard(false)}>Pick them myself</button>
          <button type="button" role="radio" aria-checked={byBoard} className={`secondary small${byBoard ? ' active' : ''}`} data-tip="Ask the board to hire a management team to an instruction of yours" onClick={() => setByBoard(true)}><Icon name="meeting" size={14} /> Board appoints officers</button>
        </div>
        {byBoard ? (
          <BoardTeam scenarioId={game.scenarioId} me={game.player} kind="road" plan={(b) => railBoardPlan(game, railroad, b)} label={(p) => POST_LABEL[p as Post]}
            onAppoint={(brief) => { act({ type: 'boardHire', railroad, brief }); onDone(); }} />
        ) : <>
        <ul className="plain">
          {open.map((post) => (
            <li key={post} className="hire-post">
              <label>
                <strong>{POST_LABEL[post]}</strong>
                <select value={choice[post] ?? ''} onChange={(e) => setChoice({ ...choice, [post]: e.target.value === '' ? undefined : e.target.value === 'self' ? 'self' : Number(e.target.value) })}>
                  <option value="">Leave vacant</option>
                  <option value="self" disabled={!selfRoom && choice[post] !== 'self'}>Take it myself, drawing {formatDollars(SELF_SALARY[post])} a year</option>
                  {candidates(game, railroad, post).map((k, i) => (
                    <option key={i} value={i}>{k.name}, {k.age}, {skillWord(k.skill)}, {formatDollars(k.salary)} a year</option>
                  ))}
                </select>
              </label>
              {typeof choice[post] === 'number' ? (() => {
                const k = candidates(game, railroad, post)[choice[post] as number]!;
                return <div className="quiet small"><TraitTags traits={k.traits} /><Bullets e={k} kind="road" /></div>;
              })() : <p className="quiet small" data-tip={choice[post] === undefined ? VACANCY_TIP[post] : undefined}>{POST_DUTY[post]}</p>}
            </li>
          ))}
        </ul>
        <p className="small">Salaries come to <strong>{formatDollars(salaries)}</strong> a year, paid by the company.</p>
        </>}
        <div className="modal-actions">
          {!byBoard && <button className="primary" onClick={hire}>Appoint them</button>}
          <button className="secondary" onClick={onDone}>Not now</button>
        </div>
      </div>
    </div>
  );
}
