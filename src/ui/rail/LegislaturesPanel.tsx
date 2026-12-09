import { useState, type ReactNode } from 'react';
import { isMania } from '../../sim/rail/era';
import { Help } from './Icons';
import { nextElection } from '../../sim/rail/elections';
import { BILL_ORDER, BILLS, federalProblem, MOVE_ORDER, moveCost, moveLabel, MOVES, movePush, passed, type BillId, type BillTrack, type FederalMove } from '../../sim/rail/federal';
import { billBefore, billEffect, billTitle, hasLaw, roadLawsIn, roadLawTitle, introduceCost, introduceProblem, introducible, LAW_TITLES, lawLeft, STATE_BILLS, stateMoveProblem, wantOf, type StateBillId, type StateLawId } from '../../sim/rail/stateBills';
import { influence } from '../../sim/rail/lobbying';
import { debates } from '../../sim/rail/lobbyist';
import { CONGRESS, effectiveMood, moodWord } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { legislatureAnchor } from './LobbyPanel';
import type { Selection } from './selection';
import type { Network } from '../../sim/rail/network';
import { Icon, type IconName } from './Icons';
import { LegislatureMap, offMap, useLegisFloat } from './LegislatureMap';
import { officeTitle } from '../../sim/rail/office';

export function LegislaturesPanel({ network, game, onSelect }: { network: Network; game: RailGameState; onSelect: (s: Selection) => void }) {
  const [floating, setFloating] = useLegisFloat();
  return (
    <section className="panel legislatures" aria-labelledby="legislatures-title">
      <h2 id="legislatures-title">{isMania(game.scenarioId) ? 'Parliament' : 'The Legislatures'}<Help topic="legislatures" />
        <label className="check legis-float" data-tip="Open the map in its own window over the main map">
          <input type="checkbox" checked={floating} onChange={(e) => setFloating(e.target.checked)} /> Float
        </label>
      </h2>
      {floating
        ? <p className="quiet small">In its own window.</p>
        : <LegislaturesBody network={network} game={game} onSelect={onSelect} />}
    </section>
  );
}

/**
 * The legislatures as a map, coloured by the overlay chosen, with the national
 * body (and any legislature the map does not show) as a chip above it: its
 * name, a dot for its mood, a bell when something is coming up.
 */
export function LegislaturesBody({ network, game, onSelect }: { network: Network; game: RailGameState; onSelect: (s: Selection) => void }) {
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
  const election = isMania(game.scenarioId)
    ? `Next general election: ${next.year}`
    : `Next election: November ${next.year}: legislatures and Congress${next.governor ? ', and governors' : ''}${next.president ? ', and the President' : ''}`;
  return (
    <div className="legis-body">
      <div className="state-chips">
        {offMap(game).map(chip)}
        {game.office && <span className="tag mine legis-office" data-tip={`Until January ${game.office.until}`}>{officeTitle(game, game.office)}</span>}
        <span className="legis-election quiet small" data-tip={election}><Icon name="meeting" size={12} /> {isMania(game.scenarioId) ? next.year : `Nov. ${next.year}`}</span>
      </div>
      <LegislatureMap network={network} game={game} onSelect={onSelect} />
    </div>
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

/** What a move is called on its button: the full name and what it does are in the tooltip. */
const MOVE_SHORT: Record<FederalMove, string> = {
  testify: 'Testify', press: 'Papers', dinners: 'Dinners', senator: 'Retainer', governor: 'Governor', callIn: 'Call in', campaign: 'Your paper', amend: 'Amend', dirt: 'Dirt', gallery: 'Gallery',
};
const MOVE_ICON: Record<FederalMove, IconName> = {
  testify: 'meeting', press: 'ledger', dinners: 'tophat', senator: 'bribe', governor: 'house', callIn: 'heart', campaign: 'newspaper', amend: 'law', dirt: 'mask', gallery: 'shield',
};

/**
 * A bill before Congress or a state house: a meter for the votes, the side
 * you take, and the moves you and your agents can make. Its blurb, what it
 * would do and who pushes it are in tooltips.
 */
export function BillCard({ game, body, title, blurb, ifPassed, lobby, track, want, mine, by, problem, onMove, extra }: {
  game: RailGameState; body: string; title: string; blurb: string; ifPassed: string; lobby: { who: string; push: number }[];
  track: BillTrack; want: 1 | -1; mine?: boolean; by?: string; problem: (m: FederalMove) => string | null; onMove: (m: FederalMove, side: 1 | -1) => void; extra?: ReactNode;
}) {
  const [side, setSide] = useState<1 | -1>(want);
  const pct = Math.round(((track.support + 1) / 2) * 100);
  const odds = track.support > 0.15 ? 'Likely to pass' : track.support < -0.15 ? 'Likely to fail' : 'Too close to call';
  const who = lobby.map((l) => `${l.who} ${l.push > 0 ? 'push for it' : 'work against it'}`).join('; ');
  return (
    <li className="bill">
      <div className="project-head">
        <strong data-tip={`${blurb} If it passes: ${ifPassed}`}>{title}</strong>
        {mine && <span className="tag mine" data-tip="Brought in for you">yours</span>}
        {by && <span className="tag rival" data-tip={`${by} is paying members to pass it`}>{by}</span>}
        {track.amended && <span className="tag" data-tip="Your attorney's amendments are in it: if it passes, a bad law lapses in two years">amended</span>}
        <span className="quiet small">{track.monthsLeft} mo.</span>
      </div>
      <div className="bill-meter" role="meter" data-tip={`${odds}.${who ? ` ${who}.` : ''}`} aria-label={`Votes for ${title}: ${odds.toLowerCase()}`} aria-valuemin={-1} aria-valuemax={1} aria-valuenow={Math.round(track.support * 100) / 100}>
        <span className="against">Against</span>
        <div className="track"><span className={track.support >= 0 ? 'for' : 'against'} style={track.support >= 0 ? { left: '50%', width: `${pct - 50}%` } : { left: `${pct}%`, width: `${50 - pct}%` }} /></div>
        <span className="for">For</span>
      </div>
      <div className="bill-side segmented" role="radiogroup" aria-label={`Your side on ${title}`}>
        <button role="radio" aria-checked={side === 1} className={side === 1 ? 'active' : ''} onClick={() => setSide(1)}>For</button>
        <button role="radio" aria-checked={side === -1} className={side === -1 ? 'active' : ''} onClick={() => setSide(-1)}>Against</button>
      </div>
      <div className="bill-moves">
        {MOVE_ORDER.filter((m) => !(MOVES[m].needs === 'state' && body === CONGRESS)).map((m) => {
          const why = problem(m);
          const push = movePush(game, m, body);
          const cost = moveCost(game, m, body);
          const spec = MOVES[m];
          const tip = `${moveLabel(game, m, body)}: ${cost ? formatDollars(cost) : 'free'}${spec.notoriety ? `, notoriety +${spec.notoriety}` : ''}. ${spec.blurb}${push < 0 ? ' Just now it would backfire.' : ''}${why ? ` (${why})` : ''}`;
          return (
            <button key={m} className={`bill-move${spec.exposure >= 0.1 ? ' danger' : ''}`} disabled={!!why} data-tip={tip} aria-label={tip} onClick={() => onMove(m, side)}>
              <Icon name={MOVE_ICON[m]} size={14} /> {MOVE_SHORT[m]}
            </button>
          );
        })}
        {extra}
      </div>
    </li>
  );
}

/** Bills before Congress, with what you can do to push each one. */
export function FederalBills({ game, act, extra }: { game: RailGameState; act: (a: RailAction) => void; extra?: (id: BillId) => ReactNode }) {
  const f = game.federal;
  const bills = f?.bills ?? [];
  const laws = BILL_ORDER.filter((id) => passed(game, id));
  return (
    <div className="federal">
      {bills.length === 0 && <p className="quiet small">No railroad bill before {CONGRESS}.</p>}
      <ul className="plain bills">
        {bills.map((b) => {
          const spec = BILLS[b.id];
          return (
            <BillCard key={b.id} game={game} body={CONGRESS} title={spec.title} blurb={spec.blurb} ifPassed={spec.ifPassed} lobby={spec.lobby} track={b} want={spec.good ? 1 : -1}
              problem={(m) => federalProblem(game, b.id, m)} onMove={(m, side) => act({ type: 'federal', bill: b.id, move: m, side })} extra={extra?.(b.id)} />
          );
        })}
      </ul>
      {(f?.senators ?? 0) > 0 && <p className="small" data-tip="He leans every bill your way">Senator on retainer: {f!.senators} mo.</p>}
      <h3>Federal Law</h3>
      {laws.length === 0 ? <p className="quiet small">Nothing passed yet.</p> : (
        <ul className="plain small">
          {laws.map((id) => <li key={id} data-tip={BILLS[id].ifPassed}><strong>{BILLS[id].title}</strong>{f?.sunset?.[id] ? <span className="quiet"> lapses in {f.sunset[id]} mo.</span> : null}</li>)}
        </ul>
      )}
    </div>
  );
}

/** The card for the railroad bill before a state house. */
export function StateBillCard({ game, act, body, extra }: { game: RailGameState; act: (a: RailAction) => void; body: string; extra?: ReactNode }) {
  const b = billBefore(game, body);
  if (!b) return null;
  const spec = STATE_BILLS[b.id];
  return (
    <BillCard game={game} body={body} title={billTitle(b)} blurb={b.repeal ? 'A repeal.' : spec.blurb} ifPassed={billEffect(b)} lobby={b.repeal ? [] : spec.lobby} track={b} want={wantOf(b)} mine={b.mine} by={b.repeal ? undefined : b.aim?.byName}
      problem={(m) => stateMoveProblem(game, body, m)} onMove={(m, side) => act({ type: 'stateBill', body, move: m, side })} extra={extra} />
  );
}

/** A state house's railroad bill, the railroad laws in force there, and a bill of your own to bring in. */
export function StateBills({ game, act, body }: { game: RailGameState; act: (a: RailAction) => void; body: string }) {
  const options = introducible(game, body);
  const [pick, setPick] = useState(0);
  const choice = options[Math.min(pick, options.length - 1)];
  const why = choice ? introduceProblem(game, body, choice.id, choice.repeal, choice.railroad) : null;
  const laws = (Object.keys(LAW_TITLES) as StateLawId[]).filter((k) => hasLaw(game, body, k));
  const aimed = roadLawsIn(game, body);
  const l = game.legislatures?.[body];
  return (
    <div className="federal state-bills">
      <ul className="plain bills"><StateBillCard game={game} act={act} body={body} /></ul>
      {(game.stateBills?.queue ?? []).filter((q) => q.body === body).map((q, i) => (
        <p key={i} className="small quiet" data-tip="The house takes it up when it has voted on the bill before it">Waiting: {billTitle(q)}</p>
      ))}
      {(l?.lobbied ?? 0) > 0 && <p className="small" data-tip="He leans the house's bills your way">Member on retainer: {l!.lobbied} mo.</p>}
      {laws.length + aimed.length > 0 && (
        <ul className="plain small state-laws">
          {aimed.map((a) => <li key={`${a.kind}${a.railroad}`} className="down" data-tip={billEffect({ id: a.kind, aim: a })}><strong>{roadLawTitle(a.kind, a.road).replace(/^the /, '').replace(/^./, (c) => c.toUpperCase())}</strong>{a.left > 0 ? <span className="quiet"> lapses in {a.left} mo.</span> : null}</li>)}
          {laws.map((k) => {
            const left = lawLeft(game, body, k);
            return <li key={k} data-tip={k === 'granger' ? 'Rates held to the commission\'s cap' : STATE_BILLS[k as StateBillId]?.ifPassed}><strong>{LAW_TITLES[k].replace(/^the /, '').replace(/^./, (c) => c.toUpperCase())}</strong>{left > 0 ? <span className="quiet"> lapses in {left} mo.</span> : null}</li>;
          })}
        </ul>
      )}
      {options.length > 0 && (
        <div className="introduce">
          <select aria-label="Bill to bring in" value={Math.min(pick, options.length - 1)} onChange={(e) => setPick(Number(e.target.value))}>
            {options.map((o, i) => <option key={`${o.id}${o.repeal ?? ''}`} value={i}>{o.title}</option>)}
          </select>
          <button className="small" disabled={!!why} data-tip={`A friendly member brings it in for ${formatDollars(introduceCost(body))}; it comes to a vote in six months.${why ? ` (${why})` : ''}`}
            onClick={() => choice && act({ type: 'introduceBill', body, bill: choice.id, ...(choice.repeal ? { repeal: choice.repeal } : {}), ...(choice.railroad ? { railroad: choice.railroad } : {}) })}>
            Bring in
          </button>
        </div>
      )}
    </div>
  );
}
