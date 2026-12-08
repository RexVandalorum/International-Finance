import { useState } from 'react';
import { Help } from './Icons';
import {
  BOARD_SEATS, BOARD_STAKE, boardOpen, callsYou, slateCost, voted, votedUnopposed, INJUNCTION_COST, injunctionChance, opposition, seatTable, mergeTargets, mergerChance, motionChance, motionDone, motionProblem, MOTIONS, onBoard, REVERSE_RATIOS, SPLIT_FLOOR, SPLIT_RATIOS, retireOffer, seatsFor, slateProblem, specialDividend, yourSeats,
  type Motion,
} from '../../sim/rail/board';
import { BOARD, canCanvass, canvassCost, controllerName, countVotes, PLAYER } from '../../sim/rail/control';
import { ALL_STOCK, mergerTerms, type MergerMix } from '../../sim/rail/merger';
import { NamePicker } from './CorporateDesk';
import { baronColor, type Selection } from './selection';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { MixPicker, RoadBooks, wholeMix } from './MergerMix';
import { LeaseDesk } from './LeaseDesk';
import { RailMap } from './RailMap';
import { SpinOff } from './SpinOff';
import { cur } from '../../sim/rail/money';
import { splitWords } from '../../sim/rail/scrip';

const chanceWord = (p: number) => (p >= 1 ? 'Certain to carry' : p >= 0.6 ? 'Likely to carry' : p >= 0.35 ? 'An even chance' : p > 0.1 ? 'Unlikely to carry' : 'Almost no chance');

/** The directors, and what you can lay before them when they sit. */
export function BoardRoom({ network, game, railroad, act, onSelect, meeting = false }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; onSelect?: (s: Selection) => void; meeting?: boolean }) {
  const c = game.companies[railroad]!;
  const rr = network.railroads.get(railroad)!;
  const targets = mergeTargets(game, railroad);
  const [pick, setPick] = useState('');
  const [newName, setNewName] = useState('');
  const [mix, setMix] = useState<MergerMix>(ALL_STOCK);
  const [splitK, setSplitK] = useState<number>(2);
  const [reverseK, setReverseK] = useState<number>(0.5);
  const target = targets.includes(pick) ? pick : targets[0] ?? '';
  if (c.receivership > 0) return null;
  const seats = yourSeats(game, railroad);
  const open = boardOpen(game, railroad);
  const wait = (c.meetingMonth - game.month + 12) % 12;
  const mine = (game.holdings[railroad] ?? 0) / c.shares;
  const others = BOARD_SEATS - seats;
  const stood = c.controller !== PLAYER && !!c.challenge;
  const isVoted = voted(game, railroad);
  const v = countVotes(game, railroad);
  const forecast = c.controller === PLAYER
    ? (v.winner === 'management' ? `A vote now keeps you in the chair with ${seatsFor(game, railroad)} of the ${BOARD_SEATS} seats.` : 'A vote now would take the chair from you: canvass, or buy stock, before you call it.')
    : stood
      ? (v.winner === 'challenger' || seatsFor(game, railroad) > BOARD_SEATS / 2 ? 'A vote now carries your slate into the chair.' : `A vote now seats ${seatsFor(game, railroad)} of your men, short of a majority.`)
      : `Without a slate your men keep at most ${Math.min(c.directors ?? 0, seatsFor(game, railroad))} seats.`;
  const table = seatTable(game, railroad);
  const nameOf = (who: string) => who === PLAYER ? 'your men' : who === 'board' ? (c.controller === PLAYER ? 'the old interest' : 'the management') : controllerName(network.scenario, who);
  const colored = table.flatMap((t) => Array.from({ length: t.seats }, () => t.who));
  const canvasser = c.rivalCanvass === BOARD ? "a shareholders' committee" : c.rivalCanvass ? controllerName(network.scenario, c.rivalCanvass) : null;
  const detail: Record<Motion, string> = {
    retireDebt: (() => { const o = retireOffer(c); return o ? `${formatDollars(o.amount)} of the ${(o.rate * 100).toFixed(1)}% bonds, saving ${formatDollars(o.amount * o.rate)} a year.` : ''; })(),
    repudiate: c.bonds >= 10_000 ? `${formatDollars(c.bonds / 2)} struck off, ${formatDollars(c.bondInterest / 2)} a year saved.` : '',
    dividend: specialDividend(c) >= 5_000 ? `${formatDollars(specialDividend(c))} in all, ${formatDollars(specialDividend(c) * mine)} of it to you.` : '',
    split: c.price >= SPLIT_FLOOR * splitK ? `${Math.round(c.shares * splitK).toLocaleString('en-US')} shares at about ${cur()}${(c.price / splitK).toFixed(2)}${(game.holdings[railroad] ?? 0) > 0 ? `, ${Math.round((game.holdings[railroad] ?? 0) * splitK).toLocaleString('en-US')} of them yours` : ''}.` : `The shares sell at ${cur()}${c.price.toFixed(2)} now.`,
    reverseSplit: `${Math.round(c.shares * reverseK).toLocaleString('en-US')} shares at about ${cur()}${(c.price / reverseK).toFixed(2)}${(game.holdings[railroad] ?? 0) > 0 ? `, ${Math.floor((game.holdings[railroad] ?? 0) * reverseK + 1e-9).toLocaleString('en-US')} of them yours` : ''}.`,
    merge: '',
  };
  return (
    <div className="boardroom">
      <h3>The Board of Directors<Help topic="board" /></h3>
      <div className="seats" role="img" aria-label={table.map((t) => `${nameOf(t.who)} ${t.seats}`).join(', ')}>
        {Array.from({ length: BOARD_SEATS }, (_, i) => {
          const who = colored[i] ?? 'board';
          return <span key={i} className={who === PLAYER ? 'seat yours' : 'seat'} data-tip={nameOf(who)} style={who !== PLAYER && who !== 'board' ? { background: baronColor(network, who) } : undefined} />;
        })}
      </div>
      <p className="small">
        Your men hold <strong>{seats}</strong> of the {BOARD_SEATS} seats{others > 0 ? `; ${table.filter((t) => t.who !== PLAYER).map((t) => `${nameOf(t.who)} ${t.seats}`).join(', ')}` : ''}.
        {canvasser && <> <strong>{canvasser.replace(/^./, (m) => m.toUpperCase())}</strong> {c.controller === c.rivalCanvass ? 'is canvassing the proxies to hold the chair.' : 'is canvassing the proxies against you this year.'}</>}
        {meeting && <>{' '}The board sits in {MONTH_NAMES[c.meetingMonth - 1]}{open ? ', and is sitting now' : wait === 0 ? '' : `, ${wait} month${wait === 1 ? '' : 's'} from now`}.</>}
      </p>
      {!onBoard(game, railroad) ? (
        <p className="quiet small">With {formatPct(BOARD_STAKE, 0)} of the stock, {Math.ceil(c.shares * BOARD_STAKE).toLocaleString('en-US')} shares, you may put up directors of your own and lay motions before the board when it sits.</p>
      ) : !open ? (
        meeting ? <p className="quiet small">The board sits in the month of the annual meeting.</p> : null
      ) : (
        <div className="control-actions">
          {!meeting && votedUnopposed(game, railroad) && <p className="small vote-auto"><strong>The vote went through unopposed.</strong> No baron holds stock enough to stand against you and the shareholders are content, so your men were returned without a contest.</p>}
          {!isVoted && (
            <div className="vote-first">
              <p className="small"><strong>First, the vote.</strong> The shareholders choose the board before it takes up any business. {forecast}</p>
              {c.controller !== PLAYER && (stood
                ? <p className="small standing-slate">Your slate stands for the seats and the chair.</p>
                : <button className="secondary" disabled={!!slateProblem(game, railroad)} data-tip={slateProblem(game, railroad) ?? `A vote today would seat ${seatsFor(game, railroad)} of your men`} onClick={() => act({ type: 'boardSlate', railroad })}>Put up your own directors ({formatDollars(slateCost(game, railroad))})</button>)}
              {c.canvassed ? <p className="small">Your agents have canvassed the shareholders for their proxies.</p> : (
                <button className="secondary" disabled={!canCanvass(game, railroad)} data-tip={canCanvass(game, railroad) ? (c.controller === PLAYER ? 'More of the public votes with you, for seats and for the chair' : 'More of the public votes for your men, for seats and for the chair') : game.cash < canvassCost(game, railroad) ? 'You do not have the cash' : undefined} onClick={() => act({ type: 'canvass', railroad })}>
                  Canvass the shareholders for proxies ({formatDollars(canvassCost(game, railroad))})
                </button>
              )}
              <button className="primary call-vote" onClick={() => act({ type: 'callVote', railroad })}>Call the vote</button>
            </div>
          )}
          <ul className={`plain motions${isVoted ? '' : ' grayed'}`} aria-disabled={!isVoted}>
            {(Object.keys(MOTIONS) as Motion[]).map((m) => {
              const ratio = m === 'split' ? splitK : m === 'reverseSplit' ? reverseK : undefined;
              const why = m === 'merge' && !wholeMix(mix) ? 'Make the payment come to 100% of the price.' : motionProblem(game, railroad, m, m === 'merge' ? target : undefined, m === 'merge' ? mix : undefined, ratio);
              const put = motionDone(game, railroad, m);
              const terms = m === 'merge' && target ? mergerTerms(game, railroad, target, mix) : null;
              return (
                <li key={m}>
                  <div className="project-head">
                    <strong>{MOTIONS[m].label}</strong>
                    <button className="secondary" disabled={!!why} data-tip={why ?? chanceWord(motionChance(game, railroad, m))} onClick={() => act({ type: 'boardMotion', railroad, motion: m, ...(m === 'merge' ? { target, mix, ...(newName.trim() && c.controller === PLAYER ? { name: newName } : {}) } : {}), ...(ratio !== undefined ? { ratio } : {}) })}>{put ? 'Voted on' : 'Move it'}</button>
                  </div>
                  <p className="quiet small">{MOTIONS[m].blurb} {!put && detail[m]}</p>
                  {(m === 'split' || m === 'reverseSplit') && !put && (
                    <label className="desk-row">
                      <span>Ratio</span>
                      <select value={ratio} onChange={(e) => (m === 'split' ? setSplitK : setReverseK)(Number(e.target.value))}>
                        {(m === 'split' ? SPLIT_RATIOS : REVERSE_RATIOS).map((k) => <option key={k} value={k}>{splitWords(k)}</option>)}
                      </select>
                    </label>
                  )}
                  {m === 'merge' && !put && (targets.length ? (
                    <details className="merge-fold">
                      <summary>{target ? `Offer for the ${network.railroads.get(target)?.short ?? target}: choose the road and the terms` : 'Choose the road and the terms'}</summary>
                      <label className="desk-row">
                        <span>Offer for</span>
                        <select value={target} onChange={(e) => setPick(e.target.value)}>
                          {targets.map((id) => <option key={id} value={id}>{network.railroads.get(id)?.name ?? id}</option>)}
                        </select>
                      </label>
                      {target && (
                        <div className="charter-map merge-map">
                          <RailMap fill network={network} selection={{ kind: 'railroad', id: target }} route={null} centerOn={target} resources={false}
                            controllers={Object.fromEntries(Object.entries(game.companies).map(([id, k]) => [id, k.controller]))} onSelect={() => {}} />
                        </div>
                      )}
                      {target && game.companies[target] && (
                        <details className="meeting-books their-books">
                          <summary>The {network.railroads.get(target)?.short}'s finances</summary>
                          <RoadBooks c={game.companies[target]!} />
                          {onSelect && <p className="small"><button className="link road-link" onClick={() => onSelect({ kind: 'railroad', id: target })}>Open the {network.railroads.get(target)?.short}'s window</button></p>}
                        </details>
                      )}
                      {terms && <p className="small">The price is <strong>{formatDollars(terms.price)}</strong>, {cur()}{terms.perShare.toFixed(2)} for each of their {game.companies[target]!.shares.toLocaleString('en-US')} shares.</p>}
                      {terms && <MixPicker mix={mix} setMix={setMix} terms={terms} buyerShort={rr.short} treasury={c.treasury} />}
                      {c.controller === PLAYER && target && <NamePicker game={game} buyer={railroad} target={target} keep={rr.name} name={newName} setName={setNewName} />}
                      {terms && <p className="quiet small">{terms.toYou > 0 ? `${formatDollars(terms.toYou)} in money would come to you for your own shares. ` : ''}You would hold {formatPct(terms.yourStakeAfter, 0)} of the joined road. Their board: {chanceWord(mergerChance(game, railroad, target, mix)).toLowerCase()}.</p>}
                    </details>
                  ) : <p className="quiet small">No solvent road of this gauge connects with the {rr.short}.</p>)}
                  {!put && !why && seats < 5 && <p className="small">{chanceWord(motionChance(game, railroad, m))} with {seats} of {BOARD_SEATS} seats.</p>}
                  {!put && !why && (() => {
                    const opp = opposition(game, railroad, m, m === 'merge' ? target : undefined);
                    if (!opp.length) return null;
                    const risk = injunctionChance(game, railroad, m, m === 'merge' ? target : undefined);
                    return <p className="small opposed">Opposed by {opp.map((o) => `${controllerName(network.scenario, o.who)} (${o.seats} seat${o.seats === 1 ? '' : 's'})`).join(' and ')}.{risk > 0 ? ` If it carries, ${formatPct(risk, 0)} that they go to court (${formatDollars(INJUNCTION_COST)}) and enjoin it for the year.` : ''}</p>;
                  })()}
                </li>
              );
            })}
          </ul>
          {isVoted && c.controller === PLAYER && <SpinOff network={network} game={game} railroad={railroad} act={act} />}
          {!isVoted && c.controller === PLAYER && <p className="quiet small">Once the vote is in, you may also spin off part of the line as a new company.</p>}
        </div>
      )}
      {!meeting && <LeaseDesk network={network} game={game} railroad={railroad} act={act} />}
      {onBoard(game, railroad) && !meeting && (
        <label className="check small"><input type="checkbox" checked={callsYou(game, railroad)} onChange={(e) => act({ type: 'meetingCall', railroad, call: e.target.checked })} /> Call me to this road's annual meeting when it sits</label>
      )}
    </div>
  );
}
