import { useState } from 'react';
import { Help } from './Icons';
import { bankById, bondLedger, RETIRE_PREMIUM, retireProblem } from '../../sim/rail/banks';
import { MONTH_NAMES, type CompanyState, type RailAction } from '../../sim/rail/railGame';
import { formatDollars } from '../format';

const SHARES = [0.1, 0.25, 0.5, 1];
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;

/** Every issue of a road's bonds: who sold it, the rate, when it falls due, and how to retire it. */
export function BondLedger({ railroad, company: c, mine, act }: { railroad: string; company: CompanyState; mine: boolean; act: (a: RailAction) => void }) {
  const lines = bondLedger(c);
  const [share, setShare] = useState<Record<number, number>>({});
  if (lines.length === 0) return <><h3>Bonds</h3><p className="quiet small">The road owes no bonds.</p></>;
  return (
    <>
      <h3>Bonds<Help topic="bonds" /></h3>
      <ul className="plain bond-ledger">
        {lines.map((l) => {
          const bank = l.index >= 0 ? bankById(c.issues![l.index]!.bank) : undefined;
          const part = share[l.index] ?? 1;
          const amount = Math.round(l.amount * part);
          const problem = retireProblem(c, l.index, amount);
          return (
            <li key={l.index}>
              <div className="bond-head">
                <strong>{l.underwriter}</strong>
                <span className="num">{formatDollars(l.amount)}</span>
              </div>
              <table className="kv">
                <tbody>
                  {bank && <tr><th>Holders</th><td>Sold by {bank.name} to its buyers in {bank.city}</td></tr>}
                  {!bank && <tr><th>Holders</th><td>Old mortgage bondholders, and contractors paid in bonds</td></tr>}
                  <tr><th>Interest</th><td>{pct(l.rate)}, {formatDollars(l.amount * l.rate)} a year</td></tr>
                  <tr><th>Falls due</th><td>{l.due ? `${MONTH_NAMES[l.due.month - 1]} ${l.due.year}` : 'At various dates into the 1880s'}</td></tr>
                  <tr><th>Sinking fund</th><td>{l.sinking > 0 ? `${pct(l.sinking)} of the principal retired each year` : 'None'}</td></tr>
                  <tr><th>To retire early</th><td>{Math.round(RETIRE_PREMIUM * 100)}% over par, {formatDollars(Math.round(l.amount * (1 + RETIRE_PREMIUM)))} for all of it</td></tr>
                </tbody>
              </table>
              {mine && (
                <div className="bond-retire">
                  <label className="small">Call in
                    <select value={part} onChange={(e) => setShare({ ...share, [l.index]: Number(e.target.value) })}>
                      {SHARES.map((f) => <option key={f} value={f}>{f === 1 ? 'all of it' : `${f * 100}%`}</option>)}
                    </select>
                  </label>
                  <button className="link small" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act({ type: 'retireBonds', railroad, issue: l.index, amount })}>
                    Pay {formatDollars(Math.round(amount * (1 + RETIRE_PREMIUM)))} from the treasury
                  </button>
                  {problem && <span className="quiet small">{problem}</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="quiet small">
        When an issue falls due, the house that sold it offers to refund it in new bonds at the day's rate. If it won't, the road pays the principal in cash.
      </p>
    </>
  );
}
