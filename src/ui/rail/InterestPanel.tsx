import { bullets } from './ActionTiles';
import { Tile } from './FinanceTab';
import { Help } from './Icons';
import { formatDollars, formatPct } from '../format';
import {
  ANSWER_IN, askProblem, COMMITTEE_FEE, COMMITTEES_FROM, COMMITTEES_TO, committeeOn, committeeProblem, DIVIDEND_PART, ousterOdds, repaySum, REPAY_NOTORIETY, SITS_FOR, STAND_NOTORIETY,
} from '../../sim/rail/committees';
import { PLAYER } from '../../sim/rail/control';
import { calendarNow } from '../../sim/rail/datedHistory';
import { isInterest } from '../../sim/rail/era';
import { ABANDON_FROM, actPrice, actProblem, ACTS_END, actsForSale, actsHeld, actsRun, claimsOn, depositBack, type Act } from '../../sim/rail/idleActs';
import type { Network } from '../../sim/rail/network';
import { coin } from '../../sim/rail/money';
import { MONTH_NAMES, PAR, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { callProblem, callSum, paidEach, unpaidEach } from '../../sim/rail/shareCalls';

// What the Mania left behind, on the desks where it is answered: calls on
// shares that are not paid up, the shareholders' committees, and the Acts that
// companies hold and cannot afford to use. Shown only in the Railway Interest.

interface Props { game: RailGameState; railroad: string; act: (a: RailAction) => void }

/** Pay the call or let the shares go. Shown in the popup and over the company's shares until it is answered. */
export function CallAnswers({ game, act, railroad, panel }: Props & { panel?: boolean }) {
  const d = game.interest?.due.find((x) => x.railroad === railroad);
  if (!d) return null;
  const sum = callSum(game, d);
  const why = callProblem(game, railroad, 'pay');
  const button = panel ? 'secondary' : 'bevel';
  const held = Math.min(d.shares, game.holdings[railroad] ?? 0);
  return (
    <div className={panel ? 'control-actions' : 'defect-bids'} role="group" aria-label="Answer the call">
      <button className={button} disabled={!!why} data-tip={why ?? bullets(`${coin(d.each)} on each of ${held.toLocaleString('en-US')} shares`, 'Adds to what each share is worth')} onClick={() => act({ type: 'answerCall', railroad, answer: 'pay' })}>
        Pay {formatDollars(sum)}
      </button>
      <button className={button} data-tip={bullets(`The company cancels ${held.toLocaleString('en-US')} shares and keeps what was paid on them`, 'You owe nothing more')} onClick={() => act({ type: 'answerCall', railroad, answer: 'forfeit' })}>
        Give up the shares
      </button>
    </div>
  );
}

/** The committee and your books: pay, or stand on your dignity. */
export function CommitteeAnswers({ game, act, railroad, panel }: Props & { panel?: boolean }) {
  const q = committeeOn(game, railroad);
  if (!q || q.yours) return null;
  if (q.stood) return <p className="defect-result bad" data-tip="You would not pay. The shareholders vote when it reports.">The committee is writing its report.</p>;
  const sum = repaySum(q);
  const why = committeeProblem(game, railroad, 'repay');
  const button = panel ? 'secondary' : 'bevel';
  const odds = ousterOdds(game, railroad);
  return (
    <div className={panel ? 'control-actions' : 'defect-bids'} role="group" aria-label="Answer the committee">
      <button className={button} disabled={!!why} data-tip={why ?? bullets(q.taken > 0 && 'All that you took', q.dividends > 0 && `${formatPct(DIVIDEND_PART, 0)} of the dividends that were not earned`, `Notoriety +${REPAY_NOTORIETY}`)} onClick={() => act({ type: 'committee', railroad, answer: 'repay' })}>
        Pay back {formatDollars(sum)}
      </button>
      <button className={button} data-tip={bullets(`${ANSWER_IN} months until it reports`, odds > 0 ? `${formatPct(odds, 0)} chance you lose the chair` : 'You hold too many shares to be put out', 'The company sues you for more, whatever the vote', `Notoriety +${STAND_NOTORIETY}`)} onClick={() => act({ type: 'committee', railroad, answer: 'stand' })}>
        Stand on your dignity
      </button>
    </div>
  );
}

/** Calls and committees, on the company's Control page. */
export function InterestStake({ game, act, railroad }: Props) {
  const c = game.companies[railroad];
  if (!isInterest(game.scenarioId) || !c) return null;
  const left = unpaidEach(game, railroad);
  const due = game.interest?.due.find((x) => x.railroad === railroad);
  const q = committeeOn(game, railroad);
  const now = calendarNow(game);
  const asking = c.controller !== PLAYER && now >= COMMITTEES_FROM && now <= COMMITTEES_TO && game.interest?.audited?.[railroad] === undefined;
  const why = asking ? askProblem(game, railroad) : null;
  return (
    <>
      {left >= 0.5 && (
        <>
          <h3>Calls<Help topic="calls" /></h3>
          <dl className="fin-tiles">
            <Tile label="Paid on a share" value={coin(Math.round(paidEach(game, railroad)))} tip={`Of ${coin(PAR)}. The price is for a share with this much paid on it.`} />
            <Tile label="Still to call" value={coin(Math.round(left))} tip="Whoever holds the share owes it when the directors ask" />
            {due && <Tile label="Due now" value={formatDollars(callSum(game, due))} tone="down" tip="By the end of the month" />}
          </dl>
          <CallAnswers game={game} act={act} railroad={railroad} panel />
        </>
      )}
      {(q || asking) && (
        <>
          <h3>Committee of Inquiry<Help topic="committee" /></h3>
          {q?.yours ? <p className="small">The accountants report in {Math.max(1, q.reports - now)} month{q.reports - now > 1 ? 's' : ''}.</p> : null}
          <CommitteeAnswers game={game} act={act} railroad={railroad} panel />
          {!q && (
            <div className="control-actions">
              <button className="secondary" disabled={!!why} data-tip={why ?? bullets(`${formatDollars(COMMITTEE_FEE)} for accountants`, `Reports in ${SITS_FOR} months`, 'If the books are cooked the chairman goes and the shares fall', 'If they are true the shares rise')} onClick={() => act({ type: 'committee', railroad, answer: 'ask' })}>
                Move for a committee
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

/** Acts of the Mania a company of yours holds or could buy, on its Build page. */
export function IdleActs({ game, act, railroad, network }: Props & { network: Network }) {
  if (!actsRun(game)) return null;
  const held = actsHeld(game, railroad);
  const sale = actsForSale(game, railroad);
  if (!held.length && !sale.length) return null;
  const now = calendarNow(game);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const begun = (a: Act) => (a.begun ? `, ${formatPct(a.begun, 0)} built` : '');
  const move = (a: Act, what: 'buy' | 'abandon', label: string, tip: string) => {
    const why = actProblem(game, railroad, a.key, what);
    return <button className="link small" disabled={!!why} data-tip={why ?? tip} onClick={() => act({ type: 'idleAct', railroad, key: a.key, move: what })}>{label}</button>;
  };
  return (
    <details className="idle-acts" open={held.length > 0 && now >= ACTS_END - 12}>
      <summary data-tip={`Lines Parliament has passed already. They run out in ${MONTH_NAMES[ACTS_END % 12]} ${Math.floor(ACTS_END / 12)}.`}>Acts in hand, {held.length}{sale.length ? `, and ${sale.length} to be had` : ''}<Help topic="idleActs" /></summary>
      <ul className="plain">
        {held.map((a) => (
          <li key={a.key} data-tip={bullets('Work can start at once', !!a.begun && `${formatPct(a.begun, 0)} of the work is done already`, `${formatDollars(claimsOn(game, a))} in landowners' claims if the powers run out`)}>
            {name(a.from)} to {name(a.to)}<span className="quiet">, {a.miles} miles{begun(a)}</span>{' '}
            {move(a, 'abandon', `Give up ${now >= ABANDON_FROM ? `for ${formatDollars(depositBack(game, a))}` : ''}`.trim(), 'Deposits and land come back to the treasury')}
          </li>
        ))}
        {sale.map((a) => (
          <li key={a.key}>
            {name(a.from)} to {name(a.to)}<span className="quiet">, {a.miles} miles{begun(a)}, {network.railroads.get(a.road)?.short}</span>{' '}
            {move(a, 'buy', `Buy ${formatDollars(actPrice(game, a))}`, bullets('From the company\'s treasury', a.dropped && 'The board has given the line up, and takes half', 'Work can start without going to Parliament'))}
          </li>
        ))}
      </ul>
    </details>
  );
}
