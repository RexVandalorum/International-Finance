import { useState } from 'react';
import { isMania } from '../../sim/rail/era';
import { Help } from './Icons';
import { nextElection } from '../../sim/rail/elections';
import { BILL_ORDER, BILLS, federalProblem, MOVES, movePush, passed, type FederalMove } from '../../sim/rail/federal';
import { influence } from '../../sim/rail/lobbying';
import { debates } from '../../sim/rail/lobbyist';
import { CONGRESS, effectiveMood, LEGISLATURES, moodWord } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { legislatureAnchor } from './LobbyPanel';
import type { Selection } from './selection';

/** One box a legislature: its name, its mood, your friends there, and what is coming up. Click one for the whole of it. */
export function LegislaturesPanel({ game, onSelect }: { game: RailGameState; onSelect: (s: Selection) => void }) {
  const names = [CONGRESS, ...Object.keys(LEGISLATURES).filter((s) => s !== CONGRESS)];
  const next = nextElection(game);
  const coming = debates(game);
  return (
    <section className="panel legislatures" aria-labelledby="legislatures-title">
      <h2 id="legislatures-title">{isMania(game.scenarioId) ? 'Parliament' : 'The Legislatures'}<Help topic="legislatures" /></h2>
      {isMania(game.scenarioId)
        ? <p className="small"><strong>Next general election: {next.year}</strong>. Click a box for the country's people, its members, the chairmen and what your money can do there.</p>
        : <p className="small"><strong>Next election: November {next.year}</strong>: legislatures and Congress{next.governor ? ', and governors' : ''}{next.president ? ', and the President' : ''}. Click a box for the state's people, its parties, its officials and what your money can do there.</p>}
      <div className="state-cards">
        {names.map((name) => {
          const l = game.legislatures?.[name];
          if (!l) return null;
          const mood = effectiveMood(game, name);
          const inf = influence(game, name);
          const up = coming.filter((d) => d.body === name);
          const warrant = game.legal?.warrants.some((w) => w.state === name);
          return (
            <button key={name} id={legislatureAnchor(name)} className={`state-card${name === CONGRESS ? ' congress' : ''}`} onClick={() => onSelect({ kind: 'state', id: name })}>
              <span className="state-name">{name}</span>
              <span className={`small ${mood < -0.2 ? 'down' : 'quiet'}`}>{moodWord(mood)}</span>
              <span className="influence" role="img" aria-label={`Your influence: ${Math.round(Math.min(100, inf * 50))} in 100`} data-tip={`Your influence: ${influenceWord(inf)}`}>
                <span style={{ width: `${Math.min(100, inf * 50)}%` }} />
              </span>
              {(l.bought > 0 || l.granger || warrant) && (
                <span className="state-tags">
                  {l.bought > 0 && <span className="tag mine">bought, {l.bought} mo.</span>}
                  {l.granger && <span className="tag granger">rate law</span>}
                  {warrant && <span className="tag granger">warrant</span>}
                </span>
              )}
              {up.length === 0 ? <span className="quiet small coming">Nothing coming up</span> : (
                <ul className="plain coming">
                  {up.slice(0, 3).map((d, i) => <li key={i} className={`small${d.mine ? ' mine' : ''}`}>{d.title}</li>)}
                  {up.length > 3 && <li className="small quiet">and {up.length - 3} more</li>}
                </ul>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** His friends in a state, in a word. */
export function influenceWord(inf: number): string {
  if (inf >= 2) return 'the state house is yours';
  if (inf >= 1) return 'a good many friends';
  if (inf >= 0.4) return 'some friends';
  if (inf > 0.02) return 'a few friends';
  return 'no friends there';
}

const BILL_MOVES: FederalMove[] = ['testify', 'press', 'dinners', 'senator'];

/** Bills before Congress, with what you can do to push each one. */
export function FederalBills({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const f = game.federal;
  const bills = f?.bills ?? [];
  const laws = BILL_ORDER.filter((id) => passed(game, id));
  const [side, setSide] = useState<Record<string, 1 | -1>>({});
  return (
    <div className="federal">
      {bills.length === 0 && <p className="quiet small">No bill that matters to the railroads is before Congress just now.</p>}
      <ul className="plain bills">
        {bills.map((b) => {
          const spec = BILLS[b.id];
          const way = side[b.id] ?? (spec.good ? 1 : -1);
          const pct = Math.round(((b.support + 1) / 2) * 100);
          return (
            <li key={b.id} className="bill">
              <div className="project-head">
                <strong>{spec.title}</strong>
                <span className="quiet small">vote in {b.monthsLeft} month{b.monthsLeft === 1 ? '' : 's'}</span>
              </div>
              <p className="small">{spec.blurb} <em>If it passes: {spec.ifPassed}</em></p>
              <div className="bill-meter" role="meter" aria-label={`Votes for ${spec.title}`} aria-valuemin={-1} aria-valuemax={1} aria-valuenow={Math.round(b.support * 100) / 100}>
                <span className="against">Against</span>
                <div className="track"><span className={b.support >= 0 ? 'for' : 'against'} style={b.support >= 0 ? { left: '50%', width: `${pct - 50}%` } : { left: `${pct}%`, width: `${50 - pct}%` }} /></div>
                <span className="for">For</span>
              </div>
              <p className="quiet small">
                {b.support > 0.15 ? 'Likely to pass.' : b.support < -0.15 ? 'Likely to fail.' : 'Too close to call.'}{' '}
                {spec.lobby.map((l) => `${l.who} ${l.push > 0 ? 'push for it' : 'work against it'}`).join('; ')}.
              </p>
              <div className="bill-side segmented" role="radiogroup" aria-label={`Your side on ${spec.title}`}>
                <button role="radio" aria-checked={way === 1} className={way === 1 ? 'active' : ''} onClick={() => setSide({ ...side, [b.id]: 1 })}>Push for it</button>
                <button role="radio" aria-checked={way === -1} className={way === -1 ? 'active' : ''} onClick={() => setSide({ ...side, [b.id]: -1 })}>Fight it</button>
              </div>
              <div className="pool-actions">
                {BILL_MOVES.map((m) => {
                  const problem = federalProblem(game, b.id, m);
                  const push = movePush(game, m);
                  return (
                    <button key={m} className={`link small${MOVES[m].exposure >= 0.1 ? ' danger' : ''}`} disabled={!!problem} title={problem ?? MOVES[m].blurb}
                      onClick={() => act({ type: 'federal', bill: b.id, move: m, side: way })}>
                      {MOVES[m].label} ({MOVES[m].cost ? formatDollars(MOVES[m].cost) : 'free'}{MOVES[m].notoriety ? `, notoriety +${MOVES[m].notoriety}` : ''}{push < 0 ? ', backfires' : ''})
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      {(f?.senators ?? 0) > 0 && <p className="small">A senator is on your retainer for {f!.senators} more months: he leans every bill your way.</p>}
      <h3>Federal Law</h3>
      {laws.length === 0 ? <p className="quiet small">Nothing passed yet. The duty on railroad iron is at the war rate.</p> : (
        <ul className="plain small">
          {laws.map((id) => <li key={id}><strong>{BILLS[id].title}.</strong> {BILLS[id].ifPassed}</li>)}
        </ul>
      )}
    </div>
  );
}
