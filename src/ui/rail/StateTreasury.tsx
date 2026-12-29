import { budgetOf, gapOf, isBroke, PINCHED, strainIn, treasuryWord } from '../../sim/rail/budgets';
import type { RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact } from '../format';
import { Help } from './Icons';

const when = (month: number) => `${Math.floor(month / 12)}`;
const to = (n: number) => Math.round(n / 1000) * 1000;

/** A state's own money: how it stands, and last year's books when opened. */
export function StateTreasury({ game, name }: { game: RailGameState; name: string }) {
  const b = budgetOf(game, name);
  const broke = isBroke(game, name);
  if (!b?.last) return broke ? <p className="small down">The state has stopped paying its bondholders, and gives no aid to new track. It hopes to settle in {when(game.broke![name]!)}.</p> : null;
  const y = b.last;
  const gap = gapOf(y);
  const bad = strainIn(game, name) >= PINCHED;
  const rows: [label: string, value: number, tip?: string][] = [
    ['Taxes on property', y.taxes, `A levy of ${(b.levy * 100).toFixed(2)}% on what the assessors found`],
    ['Taxes on railroads', y.rail, 'Taken by the mile where the state has such a law'],
    ['Schools, asylums and courts', -y.spend],
    ['Interest on the debt', -y.interest, broke ? 'It pays none while it is broke' : `At ${(b.rate * 100).toFixed(1)}%`],
    ['Aid to new track', -y.aid, 'Paid by the mile under an aid act'],
  ];
  return (
    <details className="city-pop">
      <summary>
        <span className="label">Treasury</span> <strong className={bad ? 'down' : ''}>{treasuryWord(game, name)}</strong> <span className="quiet small">{b.debt ? `${formatDollarsCompact(b.debt)} of debt` : 'no debt'}</span>
      </summary>
      <div className="city-pop-body">
        <table className="kv report-sheet">
          <tbody>
            {rows.map(([label, value, tip]) => (
              <tr key={label}><th scope="row" data-tip={tip}>{label}</th><td className="num">{value < 0 ? '−' : ''}{formatDollars(Math.abs(to(value)))}</td></tr>
            ))}
            <tr><th scope="row"><strong>{gap < 0 ? 'Short' : 'Left over'} in {y.year}</strong></th><td className={`num ${gap < 0 ? 'down' : ''}`}><strong>{formatDollars(Math.abs(to(gap)))}</strong></td></tr>
          </tbody>
        </table>
        <p className="small quiet">{broke ? `Hopes to settle with its bondholders in ${when(game.broke![name]!)}.` : gap < 0 ? 'What it lacks goes on the debt.' : 'What is left pays off the debt.'} <Help topic="stateTreasury" /></p>
      </div>
    </details>
  );
}
