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
import type { Network } from '../../sim/rail/network';
import { citiesServed } from '../../sim/rail/network';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import { Icon } from './Icons';

/** The states your roads run in or your charters would reach. */
export function yourStates(network: Network, game: RailGameState): Set<string> {
  const out = new Set<string>();
  for (const id of controlledBy(game, PLAYER)) {
    const rr = network.railroads.get(id);
    if (rr) for (const c of citiesServed(rr)) { const st = network.cities.get(c)?.state; if (st) out.add(st); }
  }
  for (const p of game.projects) if ((p.owner ?? PLAYER) === PLAYER) for (const st of p.states ?? []) out.add(st);
  return out;
}

/**
 * A chip a legislature: its name, a dot for its mood, a bell when something is coming up, your friends there
 * as a thin bar. Congress and the states you deal with come first; the rest wait behind a fold.
 */
export function LegislaturesPanel({ network, game, onSelect }: { network: Network; game: RailGameState; onSelect: (s: Selection) => void }) {
  const mine = yourStates(network, game);
  const all = [CONGRESS, ...Object.keys(LEGISLATURES).filter((s) => s !== CONGRESS)].filter((n) => game.legislatures?.[n]);
  const first = all.filter((n) => n === CONGRESS || mine.has(n) || game.legal?.warrants.some((w) => w.state === n));
  const rest = all.filter((n) => !first.includes(n));
  const next = nextElection(game);
  const coming = debates(game);
  const chip = (name: string) => {
    const l = game.legislatures![name]!;
    const mood = effectiveMood(game, name);
    const inf = influence(game, name);
    const up = coming.filter((d) => d.body === name);
    const warrant = game.legal?.warrants.some((w) => w.state === name);
    const act = game.aidActs?.[name] ?? 0;
    const marks = [l.bought > 0 && `bought for ${l.bought} more months`, l.granger && 'a rate law in force', act > 0 && `a railroad aid act in force for ${act} more months`, warrant && 'a warrant out for you'].filter(Boolean);
    const tip = `${name}: ${moodWord(mood).toLowerCase()}, ${up.length ? `${up.length} coming up: ${up.map((d) => d.title).join('; ')}` : 'nothing coming up'}. Your influence: ${influenceWord(inf)}${marks.length ? `. ${marks.join(', ')}` : ''}.`;
    return (
      <button key={name} id={legislatureAnchor(name)} className={`state-chip${name === CONGRESS ? ' congress' : ''}${warrant ? ' warrant' : ''}`} data-tip={tip} aria-label={tip} onClick={() => onSelect({ kind: 'state', id: name })}>
        <span className={`mood-dot ${mood > 0.2 ? 'warm' : mood < -0.2 ? 'cold' : 'cool'}`} aria-hidden="true" />
        <span className="state-name">{name}</span>
        {up.length > 0 && <span className={`chip-bell${up.some((d) => d.mine) ? ' mine' : ''}`} aria-hidden="true"><Icon name="bell" size={12} />{up.length > 1 ? up.length : ''}</span>}
        {l.bought > 0 && <span className="chip-mark mine" aria-hidden="true">$</span>}
        {l.granger && <span className="chip-mark granger" aria-hidden="true">R</span>}
        {act > 0 && <span className="chip-mark mine" aria-hidden="true">A</span>}
        <span className="influence" aria-hidden="true"><span style={{ width: `${Math.min(100, inf * 50)}%` }} /></span>
      </button>
    );
  };
  return (
    <section className="panel legislatures" aria-labelledby="legislatures-title">
      <h2 id="legislatures-title">{isMania(game.scenarioId) ? 'Parliament' : 'The Legislatures'}<Help topic="legislatures" /></h2>
      {isMania(game.scenarioId)
        ? <p className="small"><strong>Next general election: {next.year}</strong>. Click a name for the whole of it.</p>
        : <p className="small"><strong>Next election: November {next.year}</strong>: legislatures and Congress{next.governor ? ', and governors' : ''}{next.president ? ', and the President' : ''}. Click a name for the whole of it.</p>}
      <div className="state-chips">{first.map(chip)}</div>
      {rest.length > 0 && (
        <details className="more-states">
          <summary>All states <span className="quiet small">({rest.length} more)</span></summary>
          <div className="state-chips">{rest.map(chip)}</div>
        </details>
      )}
      <p className="quiet small chip-key"><span className="mood-dot warm" /> friendly <span className="mood-dot cool" /> open <span className="mood-dot cold" /> hostile · <Icon name="bell" size={12} /> something coming up · $ bought · R rate law</p>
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
                    <button key={m} className={`link small${MOVES[m].exposure >= 0.1 ? ' danger' : ''}`} disabled={!!problem} data-tip={problem ?? MOVES[m].blurb}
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
