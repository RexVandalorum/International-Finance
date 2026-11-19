import { useState } from 'react';
import { FoldHead, useFold } from './Controls';
import { Help } from './Icons';
import { borrowerName, borrowers, LOAN_RATES, LOAN_YEARS, lendProblem, loansOut, loansOutIncome, loansOutWorth, type BorrowerKind } from '../../sim/rail/lending';
import { isMania } from '../../sim/rail/era';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';

const pct = (x: number) => `${(x * 100).toFixed(1).replace(/\.0$/, '')}%`;
const AMOUNTS = [10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];

/** Lending as a financier: notes to rival roads, governments and other companies, and the notes you hold. */
export function LendingDesk({ game, act, notesOnly = false }: { game: RailGameState; act: (a: RailAction) => void; notesOnly?: boolean }) {
  const notes = loansOut(game);
  const [shut, setShut] = useFold('lending', false);
  const [kind, setKind] = useState<BorrowerKind>('road');
  const list = borrowers(game).filter((b) => b.kind === kind).sort((a, b) => a.name.localeCompare(b.name));
  const [pick, setPick] = useState('');
  const b = list.find((x) => x.id === pick) ?? list[0];
  const [amount, setAmount] = useState(50_000);
  const [rate, setRate] = useState(0.06);
  const [years, setYears] = useState<number>(2);
  const problem = b ? lendProblem(game, b.kind, b.id, amount, rate, years) : 'Nobody of that kind will borrow now.';
  const mania = isMania(game.scenarioId);
  const KINDS: { id: BorrowerKind; label: string }[] = [
    { id: 'road', label: mania ? 'Railways' : 'Railroads' },
    { id: 'government', label: 'Governments' },
    { id: 'company', label: 'Companies' },
  ];
  return (
    <section className="panel lending">
      <FoldHead shut={shut} setShut={setShut} title="Lending" help={<Help topic="lending" />}
        sum={notes.length ? `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}, ${formatDollars(loansOutWorth(game))}, ${formatDollars(loansOutIncome(game))} a year` : 'Lend to rival roads, governments and companies'} />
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
          {!notesOnly && <>
          <div className="tier-buttons lend-kinds" role="radiogroup" aria-label="Borrowers">
            {KINDS.map((k) => (
              <button key={k.id} role="radio" aria-checked={kind === k.id} className={kind === k.id ? 'active' : ''} onClick={() => { setKind(k.id); setPick(''); }}>{k.label}</button>
            ))}
          </div>
          {b ? (
            <>
              <label className="desk-row">
                <span>Borrower</span>
                <select value={b.id} onChange={(e) => setPick(e.target.value)}>
                  {list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </label>
              <p className="small quiet">{b.risk}. Pays up to <strong>{pct(b.ceiling)}</strong> and will take up to <strong>{formatDollars(b.room)}</strong> more.</p>
              <div className="desk-row">
                <span>Sum</span>
                <div className="chips">
                  {AMOUNTS.map((a) => <button key={a} className={`chip${amount === a ? ' active' : ''}`} aria-pressed={amount === a} disabled={a > b.room || a > game.cash} data-tip={a > game.cash ? 'More than your cash' : a > b.room ? `It will take at most ${formatDollars(b.room)}` : `${formatDollars((a * rate) / 12)} a month at ${pct(rate)}`} onClick={() => setAmount(a)}>{formatDollars(a)}</button>)}
                </div>
              </div>
              <label className="desk-row">
                <span>Rate</span>
                <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
                  {LOAN_RATES.map((r) => <option key={r} value={r}>{pct(r)} a year{r > b.ceiling + 1e-9 ? ', too dear' : ''}</option>)}
                </select>
              </label>
              <div className="desk-row">
                <span>Term</span>
                <div className="chips">
                  {LOAN_YEARS.map((y) => <button key={y} className={`chip${years === y ? ' active' : ''}`} aria-pressed={years === y} onClick={() => setYears(y)}>{y} {y === 1 ? 'year' : 'years'}</button>)}
                </div>
              </div>
              <button className="primary" disabled={!!problem} data-tip={problem ?? `${formatDollars((amount * rate) / 12)} a month for ${years * 12} months, then the ${formatDollars(amount)} back`}
                onClick={() => act({ type: 'lend', kind: b.kind, borrower: b.id, amount, rate, years })}>Lend {formatDollars(amount)}</button>
            </>
          ) : <p className="quiet small">Nobody of that kind will borrow from you now.</p>}
          </>}
        </>
      )}
    </section>
  );
}
