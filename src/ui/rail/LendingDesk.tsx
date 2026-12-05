import { Fragment, useState } from 'react';
import { FoldHead, useFold } from './Controls';
import { Help } from './Icons';
import { borrowerName, borrowerOf, borrowerShort, borrowerReport, lendingEarned, lendProblem, loanRequests, loansOut, loansOutIncome, loansOutWorth, noteYearly, type BorrowerKind, type LoanRequest } from '../../sim/rail/lending';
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
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className="panel lending">
      <FoldHead shut={shut} setShut={setShut} title="Lending" help={<Help topic="lending" />}
        sum={[notes.length ? `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}, ${formatDollars(loansOutWorth(game))}, ${formatDollars(loansOutIncome(game))} a year` : '', !notesOnly && requests.length ? `${requests.length} asking` : ''].filter(Boolean).join(' · ') || 'Nobody is asking for money just now'} />
      {!shut && (
        <>
          {notes.length > 0 && (
            <table className="accounts lending-notes">
              <thead><tr><th scope="col">Borrower</th><th scope="col" className="num">Lent</th><th scope="col" className="num" data-tip="Interest a year at the note's rate">A year</th><th scope="col" className="num" data-tip="Interest the note has paid you so far">Paid you</th><th scope="col" className="num">Due</th></tr></thead>
              <tbody>
                {notes.map((l) => {
                  const due = game.year * 12 + game.month - 1 + l.months;
                  const key = `n${l.id}`;
                  return (
                    <Fragment key={l.id}>
                      <tr className={l.frozen ? 'down' : ''} data-tip={`Lent ${MONTH_NAMES[l.made.month - 1]} ${l.made.year}`}>
                        <th scope="row"><BorrowerButton open={open === key} toggle={() => setOpen(open === key ? null : key)} name={borrowerShort(game, l.kind, l.borrower)} /></th>
                        <td className="num">{formatDollars(l.principal)}<br /><span className="quiet small">at {pct(l.rate)}</span></td>
                        <td className="num">{formatDollars(noteYearly(l))}</td>
                        <td className="num">{formatDollars(l.earned ?? 0)}</td>
                        <td className="num" data-tip={l.frozen ? 'With a receiver: no interest until the road is reorganised' : `${l.months} ${l.months === 1 ? 'month' : 'months'} left`}>{l.frozen ? 'Stopped' : `${MONTH_NAMES[due % 12]!.slice(0, 3)} ${Math.floor(due / 12)}`}</td>
                      </tr>
                    </Fragment>
                  );
                })}
                <tr className="total">
                  <th scope="row">In all</th>
                  <td className="num">{formatDollars(notes.reduce((t, l) => t + l.principal, 0))}</td>
                  <td className="num">{formatDollars(notes.reduce((t, l) => t + noteYearly(l), 0))}</td>
                  <td className="num">{formatDollars(notes.reduce((t, l) => t + (l.earned ?? 0), 0))}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          )}
          {notes.filter((l) => open === `n${l.id}`).map((l) => <BorrowerBooks key={l.id} game={game} kind={l.kind} id={l.borrower} title={borrowerName(game, l.kind, l.borrower)} />)}
          {lendingEarned(game) > 0 && <p className="quiet small">Your lending has paid you {formatDollars(lendingEarned(game))} in interest to date, counting notes already repaid.</p>}
          {!notesOnly && (requests.length ? (
            <ul className="plain loan-requests">
              {requests.map((r) => <RequestCard key={r.id} game={game} act={act} r={r} open={open === `r${r.id}`} toggle={() => setOpen(open === `r${r.id}` ? null : `r${r.id}`)} />)}
            </ul>
          ) : <p className="quiet small" data-tip="Roads short of cash, governments and companies come to the Street now and then, more often in hard times, and the Gazette reports each request.">Nobody is asking the Street for money just now.</p>)}
        </>
      )}
    </section>
  );
}

function RequestCard({ game, act, r, open, toggle }: { game: RailGameState; act: (a: RailAction) => void; r: LoanRequest; open: boolean; toggle: () => void }) {
  const sums = [...new Set(PARTS.map((f) => Math.max(10_000, Math.round((r.amount * f) / 10_000) * 10_000)).filter((x) => x <= r.amount))];
  const [amount, setAmount] = useState(sums[sums.length - 1]!);
  const sum = Math.min(amount, r.amount);
  const problem = lendProblem(game, r.id, sum);
  const risk = borrowerOf(game, r.kind, r.borrower)?.risk;
  return (
    <li className="loan-request">
      <div><BorrowerButton open={open} toggle={toggle} name={borrowerName(game, r.kind, r.borrower)} strong /> <span className="quiet small">· {r.months} {r.months === 1 ? 'month' : 'months'} left</span></div>
      <p className="small">Asks {formatDollars(r.amount)} for {r.years} {r.years === 1 ? 'year' : 'years'} at <strong>{pct(r.rate)}</strong>, {r.why}.{risk ? <span className="quiet"> {risk}.</span> : null}</p>
      {open && <BorrowerBooks game={game} kind={r.kind} id={r.borrower} />}
      <p className="small">Lending {formatDollars(sum)} brings <strong>{formatDollars(sum * r.rate)} a year</strong>, {formatDollars(sum * r.rate * r.years)} over the {r.years} {r.years === 1 ? 'year' : 'years'}.</p>
      <div className="chips">
        {sums.map((a) => <button key={a} className={`chip${sum === a ? ' active' : ''}`} aria-pressed={sum === a} disabled={a > game.cash} data-tip={a > game.cash ? 'More than your cash' : `${formatDollars((a * r.rate) / 12)} a month`} onClick={() => setAmount(a)}>{a === r.amount ? `All ${formatDollars(a)}` : formatDollars(a)}</button>)}
        <button className="primary small" disabled={!!problem} data-tip={problem ?? `${formatDollars((sum * r.rate) / 12)} a month for ${r.years * 12} months, then the ${formatDollars(sum)} back`}
          onClick={() => act({ type: 'lend', request: r.id, amount: sum })}>Lend {formatDollars(sum)}</button>
      </div>
    </li>
  );
}

function BorrowerButton({ name, open, toggle, strong = false }: { name: string; open: boolean; toggle: () => void; strong?: boolean }) {
  return (
    <button type="button" className={`link borrower-link${strong ? ' strong' : ''}`} aria-expanded={open} data-tip={open ? 'Hide its books' : 'See its books'} onClick={toggle}>
      {name} <span aria-hidden="true">{open ? '▾' : '▸'}</span>
    </button>
  );
}

/** A borrower's books, as the Street sees them. */
function BorrowerBooks({ game, kind, id, title }: { game: RailGameState; kind: BorrowerKind; id: string; title?: string }) {
  const r = borrowerReport(game, kind, id);
  return (
    <div className="borrower-report">
      {title && <p className="small"><strong>{title}</strong></p>}
      <table className="report-table">
        <tbody>
          {r.lines.map((l) => <tr key={l.label}><th scope="row">{l.label}</th><td className={`num${l.bad ? ' down' : ''}`}>{l.value}</td></tr>)}
        </tbody>
      </table>
      {r.note && <p className="quiet small">{r.note}</p>}
    </div>
  );
}
