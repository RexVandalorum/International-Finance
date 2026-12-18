import { useState } from 'react';
import type { ContractTerms } from '../../sim/rail/building';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { WORKS, workMonths, workQuote } from '../../sim/rail/works';
import { ContractOptions, mixProblem, termsAction, type ContractorQuote } from './ContractTerms';
import { worksBudget, worksBudgetLevel, worksOfficer, type WorkAsk } from '../../sim/rail/worksOfficer';
import { formatDollars } from '../format';

// An officer wants a work his budget will not cover: fund it, or put it off a year.

/** The works budget in a line: how much a year, how much is gone, and who spends it. */
export function worksBudgetNote(game: RailGameState, railroad: string): string {
  const c = game.companies[railroad]!;
  const e = worksOfficer(c);
  const who = e ? e.name : 'The road\'s engineers';
  const asks = (game.worksAsks ?? []).filter((a) => a.railroad === railroad).length;
  const waiting = asks ? ` ${asks === 1 ? 'One request waits' : `${asks} requests wait`} for your answer.` : '';
  if (c.results.length < 6) return `${who} will judge what works would pay once the road has six months of business to go by.`;
  if (worksBudgetLevel(c) === 0) return `${who} ${e ? 'asks' : 'ask'} you before letting any contract for works.${waiting}`;
  const { budget, spent, room } = worksBudget(game, railroad);
  return `About ${formatDollars(budget)} a year. ${spent > 0 ? `${formatDollars(spent)} let in the last twelve months, ${formatDollars(room)} left. ` : ''}${who} ${e ? 'lets' : 'let'} what pays within it and ${e ? 'asks' : 'ask'} you for anything more.${waiting}`;
}

export function WorksAskModal({ network, game, ask, act, onLater }: { network: Network; game: RailGameState; ask: WorkAsk; act: (a: RailAction) => void; onLater: () => void }) {
  const c = game.companies[ask.railroad]!;
  const rr = network.railroads.get(ask.railroad)!;
  const where = network.cities.get(ask.city)?.name ?? ask.city;
  const info = WORKS[ask.kind];
  const more = (game.worksAsks ?? []).length - 1;
  const { kind, railroad, city } = ask;
  const [terms, setTerms] = useState<ContractTerms>({ contractor: 'local' });
  const cost = workQuote(game, railroad, city, kind, terms);
  const months = workMonths(kind, terms.contractor);
  const quote: ContractorQuote = (id) => ({ cost: workQuote(game, railroad, city, kind, { ...terms, contractor: id, ...(id === 'shell' ? { markup: terms.markup ?? '5' } : {}) }), months: workMonths(kind, id) });
  const short = c.treasury < cost / months;
  const years = ask.gain > 0 ? cost / ask.gain : 0;
  const changed = cost !== ask.cost;
  return (
    <div className="modal-back" role="presentation">
      <div className="modal works-ask" role="dialog" aria-modal="true" aria-labelledby="works-ask-title">
        <p className="label">The {rr.short} · Works along the line</p>
        <h2 id="works-ask-title">{info.label} at {where}</h2>
        <p className="small">{ask.by} {ask.many ? 'ask' : 'asks'} for <strong>{formatDollars(ask.cost)}</strong>, {ask.room > 0 ? `more than the ${formatDollars(ask.room)} left in the budget for works this year` : worksBudgetLevel(c) === 0 ? 'since you asked to approve every work' : 'and the budget for works is spent for the year'}.</p>
        <p className="quiet small">{info.blurb}</p>
        <dl className="works-ask-terms small">
          <div><dt>Brings in or saves</dt><dd>{ask.gain > 0 ? `about ${formatDollars(Math.round(ask.gain / 1000) * 1000)} a year` : 'little in money'}</dd></div>
          <div><dt>Pays for itself</dt><dd>{years > 0 ? `in about ${years.toFixed(1)} years` : kind === 'housing' ? 'in fewer strikes' : 'slowly'}</dd></div>
          <div><dt>On these terms</dt><dd>{formatDollars(cost)}{changed ? <span className="quiet"> (asked {formatDollars(ask.cost)})</span> : null}</dd></div>
          <div><dt>Building</dt><dd>{months} months, {formatDollars(Math.ceil(cost / months))} a month</dd></div>
          <div><dt>Treasury</dt><dd className={short ? 'down' : undefined}>{formatDollars(c.treasury)}</dd></div>
        </dl>
        <ContractOptions game={game} railroad={railroad} terms={terms} setTerms={setTerms} total={cost} quote={quote} />
        <div className="modal-actions">
          <button className="primary" disabled={!!mixProblem(terms)} data-tip={mixProblem(terms) ?? undefined} onClick={() => act({ type: 'fundWork', railroad, city, kind, ...termsAction(terms) })}>Fund it</button>
          <button className="secondary" data-tip="Not asked for again for a year" onClick={() => act({ type: 'deferWork', railroad, city, kind })}>Put it off a year</button>
          <button className="link small" onClick={onLater}>Decide later{more > 0 ? ` (${more} more waiting)` : ''}</button>
        </div>
        <p className="quiet small">Raise or lower the budget under the chief engineer, on the road's Management tab. Requests also wait under Infrastructure in the Construction drawer.</p>
      </div>
    </div>
  );
}
