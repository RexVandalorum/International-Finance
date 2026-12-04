import type { MergerMix, MergerTerms } from '../../sim/rail/merger';
import { earningsPerShare, operatingRatio, trailing, type CompanyState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { cur } from '../../sim/rail/money';
import { MixSliders } from './MixSliders';

/** Three ways to pay, each a slider with a lock, always making the whole price between them: the same sliders that pay for new construction. */
export function MixPicker({ mix, setMix, terms, buyerShort, treasury }: {
  mix: MergerMix; setMix: (m: MergerMix) => void;
  terms: MergerTerms; buyerShort: string; treasury: number;
}) {
  const label = { cash: 'Treasury cash', bonds: 'A bond issue', stock: `${buyerShort} shares` };
  const note = {
    cash: `${formatDollars(terms.cash)} of ${formatDollars(Math.max(0, treasury))} in the treasury`,
    bonds: terms.bondFace > 0 ? `${formatDollars(terms.bondFace)} of bonds${terms.bondRate ? ` at ${(terms.bondRate * 100).toFixed(1)}%, ${formatDollars(terms.bondFace * terms.bondRate)} a year` : ', which no house will take'}` : 'None',
    stock: terms.newShares > 0 ? `${terms.newShares.toLocaleString('en-US')} new shares, ${terms.ratio.toFixed(2)} for each of theirs` : 'None',
  };
  return (
    <MixSliders mix={mix} setMix={setMix} label={label} whole="the price" className="tight" legend="Pay with"
      legendTip="Any mix will do: moving one slider takes the difference from the others, shares first, then bonds, then cash. Lock a part to hold it where it is while you move the others."
      note={(p) => (mix[p] > 0 ? note[p] : '')} />
  );
}

/** Whether a mix pays the whole price, no more and no less. */
export function wholeMix(mix: MergerMix): boolean {
  return Math.round((mix.cash + mix.bonds + mix.stock) * 100) === 100;
}

/** A road's books in two small tables: a year's earnings against the year before, and the balance as it stands. */
export function RoadBooks({ c }: { c: CompanyState }) {
  const t = trailing(c.results);
  const before = c.results.length >= 24 ? trailing(c.results.slice(0, -12)) : null;
  return (
    <div className="meeting-ledgers">
      <table className="kv">
        <caption>Last 12 months{before ? ', and the 12 before' : ''}</caption>
        <tbody>
          <tr><th scope="row">Gross earnings</th><td className="num">{formatDollars(t.gross)}</td>{before && <td className="num quiet">{formatDollars(before.gross)}</td>}</tr>
          <tr><th scope="row">Working expenses</th><td className="num">{formatDollars(t.expenses)}</td>{before && <td className="num quiet">{formatDollars(before.expenses)}</td>}</tr>
          <tr><th scope="row">Interest</th><td className="num">{formatDollars(t.interest)}</td>{before && <td className="num quiet">{formatDollars(before.interest)}</td>}</tr>
          <tr><th scope="row">Net earnings</th><td className={`num${t.net < 0 ? ' down' : ''}`}><strong>{formatDollars(t.net)}</strong></td>{before && <td className="num quiet">{formatDollars(before.net)}</td>}</tr>
          <tr><th scope="row">Operating ratio</th><td className="num">{formatPct(operatingRatio(c.results), 0)}</td>{before && <td />}</tr>
          <tr><th scope="row">Earned a share</th><td className="num">{cur()}{earningsPerShare(c).toFixed(2)}</td>{before && <td />}</tr>
        </tbody>
      </table>
      <table className="kv">
        <caption>As it stands</caption>
        <tbody>
          <tr><th scope="row">{c.treasury < 0 ? 'Floating debt' : 'Cash in the treasury'}</th><td className={`num${c.treasury < 0 ? ' down' : ''}`}>{formatDollars(Math.abs(c.treasury))}</td></tr>
          <tr><th scope="row">Bonded debt</th><td className="num">{formatDollars(c.bonds)}</td></tr>
          <tr><th scope="row">Bond interest a year</th><td className="num">{formatDollars(c.bondInterest)}</td></tr>
          <tr><th scope="row">Shares</th><td className="num">{c.shares.toLocaleString('en-US')} at {cur()}{c.price.toFixed(2)}</td></tr>
          <tr><th scope="row">Dividend</th><td className="num">{c.dividend > 0 ? `${cur()}${c.dividend.toFixed(2)} a share, ${formatPct(c.dividend / Math.max(1, c.price), 1)}` : 'None'}</td></tr>
          <tr><th scope="row">Track and engines</th><td className="num">{Math.round(c.condition * 100)} out of 100</td></tr>
        </tbody>
      </table>
    </div>
  );
}
