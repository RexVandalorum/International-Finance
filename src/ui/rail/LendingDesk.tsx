import { useState } from 'react';
import { FoldHead, useFold } from './Controls';
import { Help } from './Icons';
import { borrowerName, borrowerOf, lendProblem, loanRequests, loansOut, loansOutIncome, loansOutWorth, type LoanRequest } from '../../sim/rail/lending';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';

const pct = (x: number) => `${(x * 100).toFixed(1).replace(/\.0$/, '')}%`;
/** Shares of a request you can take up with one click. */
const PARTS = [0.25, 0.5, 1];

/** Lending as a financier: the requests on the Street, and the notes you hold. */
export function LendingDesk({ game, act, notesOnly = false }: { game: RailGameState; act: (a: RailAction) => void; notesOnly?: boolean }) {
  const notes = loansOut(game);
  const requests = loanRequests(game);
  const [shut, setShut] = useFold('lending', false);
  return (
    <section className="panel lending">
      <FoldHead shut={shut} setShut={setShut} title="Lending" help={<Help topic="lending" />}
        sum={[notes.length ? `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}, ${formatDollars(loansOutWorth(game))}, ${formatDollars(loansOutIncome(game))} a year` : '', !notesOnly && requests.length ? `${requests.length} asking` : ''].filter(Boolean).join(' · ') || 'Nobody is asking for money just now'} />
      {!shut && (
        <>
          {notes.length > 0 && (
            <table className="accounts lending-notes">
              <thead><tr><th scope="col">Borrower</th><th scope="col" className="num">Lent</th><th scope="col" className="num">Rate</th><th scope="col" className="num">Due</th></tr></thead>
              <tbody>
                {notes.map((l) => {
                  const due = game.year * 12 + game.month - 1 + l.months;
                  return (
                    <tr key={l.id} className={l.frozen ? 'down' : ''} data-tip={`Lent ${MONTH_NAMES[l.made.month - 1]} ${l.made.year}; has paid you ${formatDollars(l.earned ?? 0)} in interest`}>
                      <th scope="row">{borrowerName(game, l.kind, l.borrower)}</th>
                      <td className="num">{formatDollars(l.principal)}</td>
                      <td className="num">{pct(l.rate)}</td>
                      <td className="num" data-tip={l.frozen ? 'With a receiver: no interest until the road is reorganised' : `${l.months} ${l.months === 1 ? 'month' : 'months'} left`}>{l.frozen ? 'Stopped' : `${MONTH_NAMES[due % 12]!.slice(0, 3)} ${Math.floor(due / 12)}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {!notesOnly && (requests.length ? (
            <ul className="plain loan-requests">
              {requests.map((r) => <RequestCard key={r.id} game={game} act={act} r={r} />)}
            </ul>
          ) : <p className="quiet small">Nobody is asking the Street for money just now. Roads short of cash, governments and companies come to it now and then, more often in hard times, and the Gazette reports each request.</p>)}
        </>
      )}
    </section>
  );
}

function RequestCard({ game, act, r }: { game: RailGameState; act: (a: RailAction) => void; r: LoanRequest }) {
  const sums = [...new Set(PARTS.map((f) => Math.max(10_000, Math.round((r.amount * f) / 10_000) * 10_000)).filter((x) => x <= r.amount))];
  const [amount, setAmount] = useState(sums[sums.length - 1]!);
  const sum = Math.min(amount, r.amount);
  const problem = lendProblem(game, r.id, sum);
  const risk = borrowerOf(game, r.kind, r.borrower)?.risk;
  return (
    <li className="loan-request">
      <div><strong>{borrowerName(game, r.kind, r.borrower)}</strong> <span className="quiet small">· {r.months} {r.months === 1 ? 'month' : 'months'} left</span></div>
      <p className="small">Asks {formatDollars(r.amount)} for {r.years} {r.years === 1 ? 'year' : 'years'} at <strong>{pct(r.rate)}</strong>, {r.why}.{risk ? <span className="quiet"> {risk}.</span> : null}</p>
      <div className="chips">
        {sums.map((a) => <button key={a} className={`chip${sum === a ? ' active' : ''}`} aria-pressed={sum === a} disabled={a > game.cash} data-tip={a > game.cash ? 'More than your cash' : `${formatDollars((a * r.rate) / 12)} a month`} onClick={() => setAmount(a)}>{a === r.amount ? `All ${formatDollars(a)}` : formatDollars(a)}</button>)}
        <button className="primary small" disabled={!!problem} data-tip={problem ?? `${formatDollars((sum * r.rate) / 12)} a month for ${r.years * 12} months, then the ${formatDollars(sum)} back`}
          onClick={() => act({ type: 'lend', request: r.id, amount: sum })}>Lend {formatDollars(sum)}</button>
      </div>
    </li>
  );
}
