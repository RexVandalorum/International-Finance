import { useState } from 'react';
import { Help, type IconName } from './Icons';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import {
  BOARD_SEATS, BOARD_STAKE, boardOpen, callsYou, slateCost, voted, votedUnopposed, INJUNCTION_COST, injunctionChance, opposition, seatTable, mergeTargets, mergerChance, motionChance, motionDone, motionProblem, MOTIONS, onBoard, REVERSE_RATIOS, CONVERT_PARTS, convertTerms, partWords, SPLIT_FLOOR, SPLIT_RATIOS, retireOffer, seatsFor, slateProblem, specialDividend, yourSeats,
  type Motion,
} from '../../sim/rail/board';
import { BOARD, canCanvass, canvassCost, controllerName, countVotes, PLAYER } from '../../sim/rail/control';
import { ALL_STOCK, mergerTerms, type MergerMix } from '../../sim/rail/merger';
import { NamePicker } from './CorporateDesk';
import { baronColor, playerColor, useBaronColors, type Selection } from './selection';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { MixPicker, RoadBooks, wholeMix } from './MergerMix';
import { LeaseDesk } from './LeaseDesk';
import { TrunkDesk } from './TrunkDesk';
import { RailMap } from './RailMap';
import { SpinOff } from './SpinOff';
import { coin } from '../../sim/rail/money';
import { splitWords } from '../../sim/rail/scrip';

/** The icon for each motion's tile. */
const MOTION_ICON: Record<Motion, IconName> = { retireDebt: 'repay', repudiate: 'refuse', convert: 'bonds', dividend: 'pay', split: 'stock', reverseSplit: 'stock', merge: 'join' };

const chanceWord = (p: number) => (p >= 1 ? 'Certain to carry' : p >= 0.6 ? 'Likely to carry' : p >= 0.35 ? 'An even chance' : p > 0.1 ? 'Unlikely to carry' : 'Almost no chance');

/** The directors, and what you can lay before them when they sit. */
export function BoardRoom({ network, game, railroad, act, onSelect, meeting = false }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; onSelect?: (s: Selection) => void; meeting?: boolean }) {
  useBaronColors();
  const c = game.companies[railroad]!;
  const rr = network.railroads.get(railroad)!;
  const targets = mergeTargets(game, railroad);
  const [pick, setPick] = useState('');
  const [newName, setNewName] = useState('');
  const [mix, setMix] = useState<MergerMix>(ALL_STOCK);
  const [splitK, setSplitK] = useState<number>(2);
  const [reverseK, setReverseK] = useState<number>(0.5);
  const [convertK, setConvertK] = useState<number>(0.5);
  const conv = convertTerms(game, railroad, convertK);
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
    ? (v.winner === 'management' ? `A vote now keeps you in the chair with ${seatsFor(game, railroad)} of the ${BOARD_SEATS} seats.` : 'A vote now would take the chair from you. Canvass, or buy stock, before you call it.')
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
    convert: conv && c.bonds >= 10_000 ? `${formatDollars(conv.face)} of bonds for ${conv.newShares.toLocaleString('en-US')} new shares at ${coin(conv.perShare, 2)}, ${formatDollars(conv.interest)} a year saved${conv.toYou > 0 ? `, ${conv.toYou.toLocaleString('en-US')} of the shares yours` : ''}. Your stake goes from ${formatPct(mine, 1)} to ${formatPct(((game.holdings[railroad] ?? 0) + conv.toYou) / (c.shares + conv.newShares), 1)}.` : '',
    dividend: specialDividend(c) >= 5_000 ? `${formatDollars(specialDividend(c))} in all, ${formatDollars(specialDividend(c) * mine)} of it to you.` : '',
    split: c.price >= SPLIT_FLOOR * splitK ? `${Math.round(c.shares * splitK).toLocaleString('en-US')} shares at about ${coin(c.price / splitK, 2)}${(game.holdings[railroad] ?? 0) > 0 ? `, ${Math.round((game.holdings[railroad] ?? 0) * splitK).toLocaleString('en-US')} of them yours` : ''}.` : `The shares sell at ${coin(c.price, 2)} now.`,
    reverseSplit: `${Math.round(c.shares * reverseK).toLocaleString('en-US')} shares at about ${coin(c.price / reverseK, 2)}${(game.holdings[railroad] ?? 0) > 0 ? `, ${Math.floor((game.holdings[railroad] ?? 0) * reverseK + 1e-9).toLocaleString('en-US')} of them yours` : ''}.`,
    merge: '',
  };
  return (
    <div className="boardroom">
      <h3>The Board of Directors<Help topic="board" /></h3>
      <div className="seats" role="img" aria-label={table.map((t) => `${nameOf(t.who)} ${t.seats}`).join(', ')}>
        {Array.from({ length: BOARD_SEATS }, (_, i) => {
          const who = colored[i] ?? 'board';
          return <span key={i} className={who === PLAYER ? 'seat yours' : 'seat'} data-tip={nameOf(who)} style={who === PLAYER ? { background: playerColor() } : who !== 'board' ? { background: baronColor(network, who) } : undefined} />;
        })}
      </div>
      <p className="small" data-tip={bullets(
        others > 0 && `Others hold ${table.filter((t) => t.who !== PLAYER).map((t) => `${nameOf(t.who)} ${t.seats}`).join(', ')}`,
        canvasser && `${canvasser.replace(/^./, (m) => m.toUpperCase())} ${c.controller === c.rivalCanvass ? 'is canvassing the proxies to hold the chair' : 'is canvassing the proxies against you this year'}`,
        `The board sits in ${MONTH_NAMES[c.meetingMonth - 1]}${open ? ', and is sitting now' : wait === 0 ? '' : `, ${wait} month${wait === 1 ? '' : 's'} from now`}`,
      ) || undefined}>
        Your men hold <strong>{seats}</strong> of the {BOARD_SEATS} seats.
        {canvasser && <> <strong className="down">{canvasser.replace(/^./, (m) => m.toUpperCase())} is canvassing.</strong></>}
      </p>
      {!onBoard(game, railroad) ? (
        <p className="quiet small" data-tip="With it you may put up directors of your own and lay motions before the board when it sits.">Not on the board, as you need {formatPct(BOARD_STAKE, 0)} of the stock, {Math.ceil(c.shares * BOARD_STAKE).toLocaleString('en-US')} shares.</p>
      ) : !open ? (
        meeting ? <p className="quiet small">The board sits in the month of the annual meeting.</p> : null
      ) : (
        <div className="control-actions">
          {!meeting && votedUnopposed(game, railroad) && <p className="small vote-auto" data-tip="No baron holds stock enough to stand against you and the shareholders are content, so your men were returned without a contest."><strong>The vote went through unopposed.</strong></p>}
          <ActionTiles label="Before the board" key={railroad} start={isVoted ? null : 'vote'} tiles={[
            ...(!isVoted ? [{
              id: 'vote', icon: 'meeting' as IconName, title: 'The vote', sub: `${seatsFor(game, railroad)} of ${BOARD_SEATS} seats`,
              tip: bullets('The shareholders choose the board before it takes up any business', forecast, c.controller !== PLAYER && !stood && 'Put up a slate of your own to stand for more seats', !c.canvassed && 'Canvassing brings more of the public over to your men'),
              body: (
                <>
                  <p className="small">{forecast}</p>
                  <div className="wreck-row">
                    {c.controller !== PLAYER && (stood
                      ? <span className="small standing-slate">Your slate stands for the seats and the chair.</span>
                      : <button className="secondary" disabled={!!slateProblem(game, railroad)} data-tip={slateProblem(game, railroad) ?? `A vote today would seat ${seatsFor(game, railroad)} of your men`} onClick={() => act({ type: 'boardSlate', railroad })}>Put up a slate ({formatDollars(slateCost(game, railroad))})</button>)}
                    {c.canvassed ? <span className="small">Proxies canvassed.</span> : (
                      <button className="secondary" disabled={!canCanvass(game, railroad)} data-tip={canCanvass(game, railroad) ? (c.controller === PLAYER ? 'More of the public votes with you, for seats and for the chair' : 'More of the public votes for your men, for seats and for the chair') : game.cash < canvassCost(game, railroad) ? 'You do not have the cash' : undefined} onClick={() => act({ type: 'canvass', railroad })}>
                        Canvass for proxies ({formatDollars(canvassCost(game, railroad))})
                      </button>
                    )}
                    <button className="primary call-vote" onClick={() => act({ type: 'callVote', railroad })}>Call the vote</button>
                  </div>
                </>
              ),
            }] : []),
            ...(Object.keys(MOTIONS) as Motion[]).map((m): ActionTile => {
              const ratio = m === 'split' ? splitK : m === 'reverseSplit' ? reverseK : m === 'convert' ? convertK : undefined;
              const why = m === 'merge' && !wholeMix(mix) ? 'Make the payment come to 100% of the price.' : motionProblem(game, railroad, m, m === 'merge' ? target : undefined, m === 'merge' ? mix : undefined, ratio);
              const put = motionDone(game, railroad, m);
              const terms = m === 'merge' && target ? mergerTerms(game, railroad, target, mix) : null;
              const chance = chanceWord(motionChance(game, railroad, m));
              const opp = !put && !why ? opposition(game, railroad, m, m === 'merge' ? target : undefined) : [];
              const risk = opp.length ? injunctionChance(game, railroad, m, m === 'merge' ? target : undefined) : 0;
              return {
                id: m, icon: MOTION_ICON[m], title: MOTIONS[m].label, done: put, off: !put && !!why,
                sub: put ? 'Voted on' : why ? <span className="quiet">Not now</span> : chance,
                flag: opp.length ? `Opposed by ${opp.map((o) => controllerName(network.scenario, o.who)).join(' and ')}` : null,
                tip: bullets(...MOTIONS[m].blurb.split(/(?<=\.) /), !put && detail[m], put ? 'The board has voted on it this year' : why ?? `${chance} with ${seats} of ${BOARD_SEATS} seats`),
                body: (
                  <>
                    {!put && detail[m] && <p className="small">{detail[m]}</p>}
                    {(m === 'split' || m === 'reverseSplit') && !put && (
                      <label className="desk-row">
                        <span>Ratio</span>
                        <select value={ratio} onChange={(e) => (m === 'split' ? setSplitK : setReverseK)(Number(e.target.value))}>
                          {(m === 'split' ? SPLIT_RATIOS : REVERSE_RATIOS).map((k) => <option key={k} value={k}>{splitWords(k)}</option>)}
                        </select>
                      </label>
                    )}
                    {m === 'convert' && !put && (
                      <label className="desk-row">
                        <span>Bonds</span>
                        <select value={convertK} onChange={(e) => setConvertK(Number(e.target.value))}>
                          {CONVERT_PARTS.map((k) => <option key={k} value={k}>{k >= 1 ? 'All of Them' : k >= 0.5 ? 'Half' : 'A Quarter'}</option>)}
                        </select>
                      </label>
                    )}
                    {m === 'merge' && !put && (targets.length ? (
                      <>
                        <label className="desk-row">
                          <span>Offer for</span>
                          <select value={target} onChange={(e) => setPick(e.target.value)}>
                            {targets.map((id) => <option key={id} value={id}>{network.railroads.get(id)?.name ?? id}</option>)}
                          </select>
                        </label>
                        {target && (
                          <div className="charter-map merge-map">
                            <RailMap fill network={network} selection={{ kind: 'railroad', id: target }} route={null} centerOn={target} resources={false} year={game.year}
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
                        {terms && <p className="small">The price is <strong>{formatDollars(terms.price)}</strong>, {coin(terms.perShare, 2)} for each of their {game.companies[target]!.shares.toLocaleString('en-US')} shares.</p>}
                        {terms && <MixPicker mix={mix} setMix={setMix} terms={terms} buyerShort={rr.short} treasury={c.treasury} />}
                        {c.controller === PLAYER && target && <NamePicker game={game} buyer={railroad} target={target} keep={rr.name} name={newName} setName={setNewName} />}
                        {terms && <p className="quiet small" data-tip={terms.toYou > 0 ? `${formatDollars(terms.toYou)} in money would come to you for your own shares` : undefined}>You would hold {formatPct(terms.yourStakeAfter, 0)} of the joined road. Their board is {chanceWord(mergerChance(game, railroad, target, mix)).toLowerCase()}.</p>}
                      </>
                    ) : <p className="quiet small">No solvent road of this gauge connects with the {rr.short}.</p>)}
                    {opp.length > 0 && <p className="small opposed" data-tip={risk > 0 ? `If it carries, ${formatPct(risk, 0)} that they go to court (${formatDollars(INJUNCTION_COST)}) and enjoin it for the year.` : undefined}>Opposed by {opp.map((o) => `${controllerName(network.scenario, o.who)} (${o.seats} seat${o.seats === 1 ? '' : 's'})`).join(' and ')}.</p>}
                    <button className="secondary" disabled={!!why || put} data-tip={why ?? chance} onClick={() => act({ type: 'boardMotion', railroad, motion: m, ...(m === 'merge' ? { target, mix, ...(newName.trim() && c.controller === PLAYER ? { name: newName } : {}) } : {}), ...(ratio !== undefined ? { ratio } : {}) })}>{put ? 'Voted on' : 'Move it'}</button>
                  </>
                ),
              };
            }),
            ...(c.controller === PLAYER ? [{
              id: 'spinoff', icon: 'route' as IconName, title: 'Spin off', off: !isVoted, sub: isVoted ? 'Part of the line' : <span className="quiet">After the vote</span>,
              tip: bullets('Send part of the line to a new company', !isVoted && 'Open once the vote is in'),
              body: isVoted ? <SpinOff network={network} game={game} railroad={railroad} act={act} /> : <p className="quiet small">Call the vote first.</p>,
            }] : []),
          ]} />
        </div>
      )}
      {!meeting && <LeaseDesk network={network} game={game} railroad={railroad} act={act} />}
      {!meeting && <TrunkDesk network={network} game={game} railroad={railroad} act={act} />}
      {onBoard(game, railroad) && !meeting && (
        <label className="check small"><input type="checkbox" checked={callsYou(game, railroad)} onChange={(e) => act({ type: 'meetingCall', railroad, call: e.target.checked })} /> Call me to this road's annual meeting when it sits</label>
      )}
    </div>
  );
}

