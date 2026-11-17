import type { MergerMix, MergerTerms } from '../../sim/rail/merger';
import { earningsPerShare, operatingRatio, trailing, type CompanyState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { cur } from '../../sim/rail/money';

type Part = keyof MergerMix;
const PARTS: Part[] = ['cash', 'bonds', 'stock'];

/** Set one part of the price to a share of it. The difference comes out of, or goes into, the other ticked parts in turn: shares first, then bonds, then cash, so the sliders you have already set stay where you put them. */
export function setPart(mix: MergerMix, part: Part, value: number, on: Record<Part, boolean>): MergerMix {
  const others = (['stock', 'bonds', 'cash'] as Part[]).filter((p) => p !== part && on[p]);
  if (others.length === 0) return { cash: 0, bonds: 0, stock: 0, [part]: 1 } as MergerMix;
  const out: MergerMix = { cash: 0, bonds: 0, stock: 0 };
  for (const p of others) out[p] = mix[p];
  out[part] = Math.max(0, Math.min(1, value));
  let over = out.cash + out.bonds + out.stock - 1;
  for (const p of others) {
    const take = Math.min(out[p], over);
    out[p] -= take;
    over -= take;
    if (Math.abs(over) < 1e-9) break;
  }
  return out;
}

/** Tick or untick a part: an unticked part pays nothing and the rest take it up; a newly ticked one starts at nothing. */
export function togglePart(mix: MergerMix, part: Part, tick: boolean): MergerMix {
  if (tick) return mix;
  const on = { cash: mix.cash > 0, bonds: mix.bonds > 0, stock: mix.stock > 0, [part]: false } as Record<Part, boolean>;
  const left = PARTS.filter((p) => on[p]);
  if (left.length === 0) return mix;
  const had = left.reduce((s, p) => s + mix[p], 0);
  const out: MergerMix = { cash: 0, bonds: 0, stock: 0 };
  for (const p of left) out[p] = mix[p] / had;
  return out;
}

/** Three ways to pay, each a slider of its own. Any mix will do, so long as together they make the whole price. */
export function MixPicker({ mix, setMix, terms, buyerShort, treasury }: {
  mix: MergerMix; setMix: (m: MergerMix) => void;
  terms: MergerTerms; buyerShort: string; treasury: number;
}) {
  const label: Record<Part, string> = { cash: 'Treasury cash', bonds: 'A bond issue', stock: `${buyerShort} shares` };
  const total = Math.round((mix.cash + mix.bonds + mix.stock) * 100);
  const whole = total === 100;
  const note: Record<Part, string> = {
    cash: `${formatDollars(terms.cash)} of ${formatDollars(Math.max(0, treasury))} in the treasury`,
    bonds: terms.bondFace > 0 ? `${formatDollars(terms.bondFace)} of bonds${terms.bondRate ? ` at ${(terms.bondRate * 100).toFixed(1)}%, ${formatDollars(terms.bondFace * terms.bondRate)} a year` : ', which no house will take'}` : 'None',
    stock: terms.newShares > 0 ? `${terms.newShares.toLocaleString('en-US')} new shares, ${terms.ratio.toFixed(2)} for each of theirs` : 'None',
  };
  return (
    <fieldset className="mix-picker tight">
      <legend>Pay with</legend>
      {PARTS.map((p) => (
        <div key={p} className={`mix-row${mix[p] > 0 ? '' : ' off'}`}>
          <span className="small">{label[p]}</span>
          <input type="range" min={0} max={100} step={5} aria-label={`${label[p]}, per cent of the price`} value={Math.round(mix[p] * 100)}
            onChange={(e) => setMix({ ...mix, [p]: Number(e.target.value) / 100 })} />
          <span className="mix-pct">{Math.round(mix[p] * 100)}%</span>
          <span className="quiet small mix-note">{whole && mix[p] > 0 ? note[p] : ''}</span>
        </div>
      ))}
      <div className="mix-bar" role="img" aria-label={`Cash ${Math.round(mix.cash * 100)}%, bonds ${Math.round(mix.bonds * 100)}%, shares ${Math.round(mix.stock * 100)}%`}>
        <span className="cash" style={{ width: `${Math.min(100, mix.cash * 100)}%` }} />
        <span className="bonds" style={{ width: `${Math.min(100, mix.bonds * 100)}%` }} />
        <span className="stock" style={{ width: `${Math.min(100, mix.stock * 100)}%` }} />
      </div>
      <p className={`small mix-total${whole ? '' : ' down'}`}>{whole ? 'The whole price: 100%.' : `${total}% of the price. ${total < 100 ? `Add ${100 - total}%` : `Take off ${total - 100}%`} to make it 100%.`}</p>
    </fieldset>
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
