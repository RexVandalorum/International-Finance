import { useState } from 'react';
import { formatDollars, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import { Tile } from './FinanceTab';
import { BillCard } from './LegislaturesPanel';
import type { Selection } from './selection';
import { branchesNear, branchKey, branchOdds, branchPresent, branchProblem, sooner, SOONER } from '../../sim/rail/branchLines';
import { PLAYER } from '../../sim/rail/control';
import { calendarNow, monthAt } from '../../sim/rail/datedHistory';
import { THROUGH_CARS } from '../../sim/rail/electricRoads';
import { heldForGauge, GAUGE_LOBBY, gaugeMoveProblem, gaugePlan, GAUGE_TITLE, ROUNDS, ALL_WIDE, THREE_RAILS, LOCALS_WAIT } from '../../sim/rail/gaugeBill';
import {
  bondQuote, pleaProblem, PRICE_LESS, PRICE_MORE, PURCHASE_BLURB, PURCHASE_LOBBY, PURCHASE_TITLE, purchaseEach, purchaseMoveProblem, purchaseOdds, purchaseOf, YEARS_PAID, type Fate, type PurchasePlea,
} from '../../sim/rail/japanPurchase';
import { CONGRESS } from '../../sim/rail/politics';
import { MONTH_NAMES, parOf, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { yourPart } from '../../sim/rail/theSale';
import { LOAN_MOOD, LOANS, loanOpen, SUBSCRIPTIONS, subscribeProblem } from '../../sim/rail/warLoans';
import { BEGIN_MONTHS, leaveOdds, leaveProblem, lineStandings } from '../../sim/rail/wantedLines';

// The Diet's business with railroads in Japan. The lines the law of 1892 kept
// for the state, with a button to ask for one, the minister's book for the war
// loans, and the purchase of 1906, road by road.

interface Props { game: RailGameState; act: (a: RailAction) => void }

const per100 = (pct: number) => String(Math.round(pct * 100));
const FATES: Record<Fate, string> = { bought: 'The state\'s', local: 'Off the list', peers: 'Struck out', yours: 'Left out' };
const FATE_TIPS: Record<Fate, string> = { bought: 'It changes hands on the day the act gives', local: 'The ministers agree it is a local line', peers: 'The Peers call it a local line', yours: 'The ministers left it out to be sure of the rest' };

const month = (game: RailGameState, t: number) => `${MONTH_NAMES[t % 12]} ${Math.floor(t / 12) + (game.sandbox?.shift ?? 0)}`;

/** What the government would pay for one road, and what you can say to it. */
export function PurchaseLetter({ game, act, railroad, popup }: Props & { railroad: string; popup?: boolean }) {
  const p = purchaseOf(game);
  const e = p?.roads[railroad];
  const c = game.companies[railroad];
  if (!p || !e || !c || c.crown) return null;
  const each = purchaseEach(game, railroad);
  const quote = bondQuote(game);
  const held = game.holdings[railroad] ?? 0;
  const mine = c.controller === PLAYER;
  const gone = !!e.fate && e.fate !== 'bought';
  const say = (plea: PurchasePlea, label: string, tip: string) => {
    const why = pleaProblem(game, railroad, plea);
    return <button key={plea} className={popup ? 'bevel' : 'secondary'} disabled={!!why} data-tip={why ?? tip} onClick={() => act({ type: 'purchasePlea', railroad, plea })}>{label}</button>;
  };
  const odds = (plea: PurchasePlea) => `${Math.round(purchaseOdds(game, railroad, plea) * 100)}%`;
  return (
    <div className={popup ? 'defect' : 'sale-letter'}>
      {!popup && !gone && (
        <dl className="fin-tiles">
          <Tile label="The state pays" value={formatDollars(each)} sub="a share, in bonds" tip={`${YEARS_PAID} years' profit, by the years 1902 to 1905, less the debts. The bonds fetch ${quote.toFixed(1)}, so it is worth ${formatDollars((each * quote) / 100)}`} />
          <Tile label="The Exchange says" value={formatDollars(c.price)} />
          {e.due !== undefined && <Tile label="Changes hands" value={month(game, e.due)} />}
        </dl>
      )}
      {gone ? <p className="small" data-tip={FATE_TIPS[e.fate!]}>{FATES[e.fate!]}. It stays private.</p> : mine && (
        <div className={popup ? 'defect-bids' : 'control-actions'} role="group" aria-label="Answer the government">
          {!e.pled && !p.passed && say('local', 'Call it a local line', bullets(`${odds('local')} it is taken off the list`, 'Short lines the army does not use have the best of it', 'Once only'))}
          {!e.asked && say('more', 'Ask for more', bullets(`${odds('more')} the price goes up ${formatPct(PRICE_MORE, 0)}`, `Otherwise it comes down ${formatPct(PRICE_LESS, 0)}`, 'Once only'))}
        </div>
      )}
      {popup && mine && !gone && (held > 0 || !p.passed) && (
        <p className="quiet small">{held > 0 && `${formatDollars(held * each)} of bonds for your shares. `}{!p.passed && 'Fight the bill under Politics.'}</p>
      )}
    </div>
  );
}

/** The same on a road's Control tab. */
export function PurchaseSection({ game, act, railroad }: Props & { railroad: string }) {
  if (!purchaseOf(game)?.roads[railroad] || game.companies[railroad]?.crown) return null;
  return (
    <>
      <h3>The State's Purchase<Help topic="purchase" /></h3>
      <PurchaseLetter game={game} act={act} railroad={railroad} />
    </>
  );
}

/** The bill and the list, over the prefectures. */
export function JapanPurchasePanel({ game, act, onSelect }: Props & { onSelect: (s: Selection) => void }) {
  const p = purchaseOf(game);
  // The last of them changes hands in October 1907.
  if (!p || calendarNow(game) > monthAt(1907, 12)) return null;
  const { network } = worldOf(game);
  const rows = Object.entries(p.roads).filter(([id]) => game.companies[id] && !game.companies[id]!.crown)
    .sort((a, b) => Number(game.companies[b[0]]!.controller === PLAYER) - Number(game.companies[a[0]]!.controller === PLAYER) || (a[1].due ?? 0) - (b[1].due ?? 0) || purchaseEach(game, b[0]) / parOf(game.companies[b[0]]!) - purchaseEach(game, a[0]) / parOf(game.companies[a[0]]!));
  return (
    <div className="sale-panel">
      <h4>The State Buys <Help topic="purchase" /></h4>
      {!p.passed && !p.bill && <p className="small">{`The Diet votes in ${month(game, p.vote)}.`}</p>}
      {p.bill && (
        <ul className="plain bills">
          <BillCard game={game} body={CONGRESS} title={PURCHASE_TITLE} blurb={PURCHASE_BLURB} ifPassed="Your roads on the list go to the state" lobby={PURCHASE_LOBBY} track={p.bill} want={-1}
            problem={(m) => purchaseMoveProblem(game, m)} onMove={(move, side) => act({ type: 'purchaseBill', move, side })} />
        </ul>
      )}
      {rows.length > 0 && (
        <table className="sale-letters">
          <thead><tr><th scope="col">Road</th><th scope="col" className="num" data-tip="In bonds, for each 100 of its stock">Price</th><th scope="col" className="num" data-tip="What the Exchange says">Now</th><th scope="col" className="num">Yours</th><th scope="col">{p.passed ? 'Goes' : 'List'}</th></tr></thead>
          <tbody>
            {rows.map(([id, e]) => {
              const c = game.companies[id]!;
              const part = yourPart(game, id);
              return (
                <tr key={id} className={c.controller === PLAYER ? 'you' : ''}>
                  <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{network.railroads.get(id)?.short ?? id}</button></td>
                  <td className="num">{e.fate && e.fate !== 'bought' ? '' : per100(purchaseEach(game, id) / parOf(c))}</td>
                  <td className="num">{per100(c.price / parOf(c))}</td>
                  <td className="num">{part > 0 ? formatPct(part, part < 0.1 ? 1 : 0) : ''}</td>
                  <td>{e.fate === 'bought' && e.due !== undefined ? month(game, e.due) : e.fate ? <span data-tip={FATE_TIPS[e.fate]}>{FATES[e.fate]}</span> : 'On it'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** The wide gauge before the Diet, and how far the gangs are when it has been carried. */
export function WideGaugePanel({ game, act }: Props) {
  const p = gaugePlan(game);
  if (!p?.bill && p?.won === undefined) return null;
  if (!p.bill || !p.round) {
    const next = p.stage === 'wide' ? null : p.won! + (p.stage ? ALL_WIDE : THREE_RAILS);
    return <p className="small" data-tip={bullets(`Wide electric roads run through to the state's stations, for ${Math.round(THROUGH_CARS * 100)}% more local business`, 'What a narrow road brings is moved over by hand', `The state's new local lines wait ${LOCALS_WAIT / 12} years`)}>{next === null ? 'The state\'s trunk lines are on the wide gauge.' : `The wide gauge is carried. ${p.stage ? 'The old rail is up' : 'Three rails are down'} in ${month(game, next)}.`}</p>;
  }
  return (
    <ul className="plain bills">
      <BillCard game={game} body={CONGRESS} title={GAUGE_TITLE} blurb={ROUNDS[p.round].blurb} ifPassed="The state's trunk lines go to four feet eight and a half in five years, wide electric roads run their cars through to its stations, its new local lines wait, and narrow roads must shovel their freight over" lobby={GAUGE_LOBBY} track={p.bill} want={-1} staked={{ tag: 'The Seiyukai\'s fight', tip: 'The Seiyukai has staked itself on its branch lines' }}
        problem={(m) => gaugeMoveProblem(game, m)} onMove={(move, side) => act({ type: 'gaugeBill', move, side })} />
    </ul>
  );
}

/** The state's lines to come that would meet a road of yours, and a word with the party about them. */
export function BranchLines({ game, act }: Props) {
  const lines = branchesNear(game);
  if (!lines.length) return null;
  const { network } = worldOf(game);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  return (
    <details className="nation-lines">
      <summary data-tip="Lines the state means to build to a town on a road of yours. The Seiyukai decides whose comes first">The State's Lines to Your Door <Help topic="branchLines" /></summary>
      <table className="sale-letters">
        <thead><tr><th scope="col">Line</th><th scope="col" className="num">Miles</th><th scope="col">Opens</th><th scope="col"><span className="sr-only">Ask</span></th></tr></thead>
        <tbody>
          {lines.map((o) => {
            const key = branchKey(o);
            const why = branchProblem(game, key);
            const early = sooner(game, o);
            return (
              <tr key={key} className={early ? 'you' : ''}>
                <td>{name(o[1])} to {name(o[2])}</td>
                <td className="num">{o[3]}</td>
                <td>{heldForGauge(game, { ...o }) ? 'Waits' : month(game, o[4] * 12 + o[5] - 1 - early)}</td>
                <td>{!early && <button className="secondary" disabled={!!why} data-tip={why ?? bullets(`${formatDollars(branchPresent(game, o))} for the party's chest, whatever comes of it`, `${Math.round(branchOdds(game) * 100)}% it opens up to ${SOONER / 12} years sooner`, 'Once a year')} onClick={() => act({ type: 'askBranch', line: key })}>Have a word</button>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}

/** The lines the law of 1892 keeps for the state, and how to get one. */
export function NationLines({ game, act }: Props) {
  const mine = Object.keys(game.companies).filter((id) => game.companies[id]!.controller === PLAYER);
  const [picked, setPicked] = useState<string>('');
  const lines = lineStandings(game);
  if (!lines.length) return null;
  const { network } = worldOf(game);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const road = mine.includes(picked) ? picked : mine[0] ?? '';
  return (
    <details className="nation-lines">
      <summary data-tip="Lines the law of 1892 keeps for the state. No company may build one without the Diet's leave">The Nation's Lines <Help topic="wantedLines" /></summary>
      {mine.length > 1 && (
        <label className="small">For the <select value={road} onChange={(e) => setPicked(e.target.value)}>{mine.map((id) => <option key={id} value={id}>{short(id)}</option>)}</select></label>
      )}
      <table className="sale-letters">
        <thead><tr><th scope="col">Line</th><th scope="col" className="num" data-tip="Stretches with trains on them">Open</th><th scope="col">Whose</th><th scope="col"><span className="sr-only">Ask</span></th></tr></thead>
        <tbody>
          {lines.map(({ line, open, of, next, leave }) => {
            const why = leaveProblem(game, road, line.id);
            return (
              <tr key={line.id} className={leave && game.companies[leave.road]?.controller === PLAYER ? 'you' : ''}>
                <td><span data-tip={line.tip}>{line.name.replace(/^The /, '')}</span></td>
                <td className="num">{open} of {of}</td>
                <td>{open >= of ? 'Built' : leave ? `${short(leave.road)}` : next ? <span data-tip="When the state means to open its next piece">State, {next}</span> : <span data-tip="The state has set no year for it">Waiting</span>}</td>
                <td>{open < of && !leave && (
                  <button className="secondary" disabled={!!why} data-tip={why ?? bullets(`${Math.round(leaveOdds(game, line.id) * 100)}% the Diet lets the ${short(road)} have it`, 'The governors along it make no trouble, and the state keeps off', `Begin within ${BEGIN_MONTHS / 12} years, or it lapses`)} onClick={() => act({ type: 'askLeave', railroad: road, line: line.id })}>Ask</button>
                )}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}

/** A minister's book for the war loan. */
export function WarLoanBook({ game, act }: Props) {
  const l = loanOpen(game);
  if (!l) return null;
  const terms = LOANS[l.id];
  return (
    <div className="defect">
      <div className="defect-bids" role="group" aria-label="Put your name down">
        {SUBSCRIPTIONS.map((face, k) => {
          const why = subscribeProblem(game, face);
          return <button key={face} className="bevel" disabled={!!why} data-tip={why ?? bullets(`${formatDollars((face * terms.price) / 100)} for 5% bonds`, `The Diet is ${Math.round(LOAN_MOOD[k]! * 100)} points warmer to you`)} onClick={() => act({ type: 'warLoan', face })}>{formatDollars(face)}</button>;
        })}
      </div>
    </div>
  );
}
