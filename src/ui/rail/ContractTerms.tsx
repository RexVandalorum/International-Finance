import { useState } from 'react';
import {
  CONTRACTOR_BOND_RATE, CONTRACTOR_STOCK_PRICE, contractorById, CONTRACTORS, PAYMENT_PREMIUM, payMix, SHELL_CONTRACTOR, SHELL_MARKUPS,
  type Contractor, type ContractTerms, type PayMix,
} from '../../sim/rail/building';
import type { RailGameState } from '../../sim/rail/railGame';
import { shellActive } from '../../sim/rail/shell';
import { formatDollars, formatDollarsCompact } from '../format';
import { setPart, togglePart } from './MergerMix';

// Who builds and how the company pays: the same choices for new track, a
// second track or steel, and a change of gauge.

type Part = keyof PayMix;
const PARTS: Part[] = ['cash', 'bonds', 'stock'];
const pct = (x: number) => `${Math.round(x * 100)}%`;

export const MARKUP_RISK: Record<string, string> = {
  '5': 'hardly anyone notices',
  '10': 'some talk in time',
  '20': 'the press gallery will hear',
  '35': 'a scandal waiting to happen',
};

function honestyWord(h: number): string {
  if (h >= 0.9) return 'honest as the day';
  if (h >= 0.8) return 'straight enough';
  if (h >= 0.6) return 'keeps its own books';
  return 'pads every bill';
}

export function contractorTerms(k: Contractor): string {
  const price = k.price === 1 ? 'usual prices' : k.price > 1 ? `${pct(k.price - 1)} dearer` : `${pct(1 - k.price)} cheaper`;
  const pace = `${Math.round(10 * k.pace)} miles a month`;
  const hills = k.hills < 1 ? ', half the hill premium' : k.hills > 1 ? ', slow in the hills' : '';
  return `${price}, ${pace}${hills}, ${honestyWord(k.honesty)}`;
}

/** Cash, bonds and new stock, each with a tick and a slider, always adding to the whole bill. */
export function PayMixPicker({ mix, setMix, total, game, railroad }: { mix: PayMix; setMix: (m: PayMix) => void; total: number; game: RailGameState; railroad: string }) {
  const [ticked, setTicked] = useState<Record<Part, boolean>>({ cash: mix.cash > 0, bonds: mix.bonds > 0, stock: mix.stock > 0 });
  const c = game.companies[railroad];
  const count = PARTS.filter((p) => ticked[p]).length;
  const label: Record<Part, string> = { cash: 'Treasury cash', bonds: 'Bonds', stock: 'New stock' };
  const shares = c && c.price > 0 ? Math.round((total * mix.stock) / (c.price * CONTRACTOR_STOCK_PRICE)) : 0;
  const note: Record<Part, string> = total > 0 ? {
    cash: `${formatDollars(total * mix.cash)}, paid as the work goes, of ${formatDollars(Math.max(0, c?.treasury ?? 0))} in the treasury`,
    bonds: `${formatDollars(total * mix.bonds)} of bonds at par, ${pct(CONTRACTOR_BOND_RATE)} interest; they add ${pct(PAYMENT_PREMIUM.bonds - 1)} to their part`,
    stock: `about ${shares.toLocaleString('en-US')} new shares at ${pct(CONTRACTOR_STOCK_PRICE)} of the market${c ? `, against ${c.shares.toLocaleString('en-US')} now` : ''}; they add ${pct(PAYMENT_PREMIUM.stock - 1)} to their part`,
  } : {
    cash: `paid as the work goes, from ${formatDollars(Math.max(0, c?.treasury ?? 0))} in the treasury`,
    bonds: `bonds at par, ${pct(CONTRACTOR_BOND_RATE)} interest; they add ${pct(PAYMENT_PREMIUM.bonds - 1)} to their part`,
    stock: `new shares at ${pct(CONTRACTOR_STOCK_PRICE)} of the market; they add ${pct(PAYMENT_PREMIUM.stock - 1)} to their part`,
  };
  const tick = (p: Part, on: boolean) => {
    if (!on && count <= 1) return;
    const next = { ...ticked, [p]: on };
    setTicked(next);
    if (!on) setMix(togglePart(mix, p, false));
  };
  return (
    <fieldset className="mix-picker span">
      <legend data-tip="Contractors paid in cash give the road credit only so far, and stop when the treasury and its credit run out. Paid in paper, they ask no credit. Hover a row for its terms.">Pay with</legend>
      {PARTS.map((p) => (
        <div key={p} className={`mix-row${ticked[p] ? '' : ' off'}`} data-tip={`${label[p]}: ${note[p]}`}>
          <label className="check small"><input type="checkbox" checked={ticked[p]} disabled={(ticked[p] && count <= 1) || (p === 'stock' && !!c && !c.shares)} onChange={(e) => tick(p, e.target.checked)} /> {label[p]}</label>
          <input type="range" min={0} max={100} step={5} aria-label={`${label[p]}, per cent of the bill`} disabled={!ticked[p] || count <= 1} value={Math.round(mix[p] * 100)}
            onChange={(e) => setMix(setPart(mix, p, Number(e.target.value) / 100, ticked))} />
          <span className="mix-pct">{Math.round(mix[p] * 100)}%</span>
          <span className="quiet small mix-note">{ticked[p] && mix[p] > 0 && total > 0 ? formatDollarsCompact(total * mix[p]) : ''}</span>
        </div>
      ))}
      <div className="mix-bar" role="img" aria-label={`Cash ${Math.round(mix.cash * 100)}%, bonds ${Math.round(mix.bonds * 100)}%, stock ${Math.round(mix.stock * 100)}%`}>
        <span className="cash" style={{ width: `${mix.cash * 100}%` }} />
        <span className="bonds" style={{ width: `${mix.bonds * 100}%` }} />
        <span className="stock" style={{ width: `${mix.stock * 100}%` }} />
      </div>
    </fieldset>
  );
}

/** Who holds the contract: any of the builders, or your own company at a markup. `localOnly` offers only local men and your company. */
/** What a contractor would bid for the work in hand: its price and the months it takes. */
export type ContractorQuote = (contractor: string) => { cost: number; months: number } | null;

/** The contractors, each in a box with its bid and its pace; hovering one tells what it is like to work with. */
export function ContractorPicker({ game, terms, setTerms, localOnly = false, quote }: { game: RailGameState; terms: ContractTerms; setTerms: (t: ContractTerms) => void; localOnly?: boolean; quote?: ContractorQuote }) {
  const shell = shellActive(game) ? game.shell!.name : undefined;
  const list = localOnly ? CONTRACTORS.filter((c) => c.id === 'local') : CONTRACTORS;
  const chosen = terms.contractor === 'shell' && !shell ? 'local' : terms.contractor;
  const k = contractorById(chosen);
  const box = (k: Contractor, name: string, mine = false) => {
    const q = quote?.(k.id);
    const on = chosen === k.id;
    return (
      <li key={k.id}>
        <button type="button" role="radio" aria-checked={on} className={`contractor-box${on ? ' active' : ''}`}
          data-tip={`${k.blurb} ${mine ? 'Its margin comes to you.' : `${contractorTerms(k)}.`}`}
          onClick={() => setTerms({ ...terms, contractor: k.id, markup: k.id === 'shell' ? terms.markup ?? '5' : undefined })}>
          <strong>{name}</strong>
          <span className="contractor-bid">{q ? formatDollarsCompact(q.cost) : k.price === 1 ? 'Usual prices' : k.price > 1 ? `${pct(k.price - 1)} dearer` : `${pct(1 - k.price)} cheaper`}</span>
          <span className="quiet small">{q ? `${q.months} months · ` : ''}{Math.round(10 * k.pace)} mi a month</span>
          <span className="quiet small">{mine ? 'yours' : honestyWord(k.honesty)}</span>
        </button>
      </li>
    );
  };
  return (
    <>
      <span className="label">Contractor</span>
      <ul className="plain contractor-boxes" role="radiogroup" aria-label="Contractor">
        {list.map((c) => box(c, c.name))}
        {shell && box(SHELL_CONTRACTOR, `${shell}`, true)}
      </ul>
      {terms.contractor === 'shell' && shell ? (
        <>
          <label className="road-pick" data-tip={`${SHELL_CONTRACTOR.blurb} Paid in bonds or stock, it keeps its margin in that paper, for you to hold or sell from its charter.`}>Markup
            <select value={terms.markup ?? '5'} onChange={(e) => setTerms({ ...terms, markup: e.target.value })}>
              {Object.entries(SHELL_MARKUPS).map(([m, x]) => <option key={m} value={m}>{m}% over cost: keep {pct(1 - 1 / x)}, {MARKUP_RISK[m] ?? ''}</option>)}
            </select>
          </label>
        </>
      ) : (
        <p className="quiet small"><em>{contractorTerms(k)}.</em></p>
      )}
    </>
  );
}

/** The terms an upgrade or a change of gauge is let on, in the shape the actions take. */
export function termsAction(t: ContractTerms): { contractor: string; markup?: string; mix?: PayMix } {
  const mix = payMix(t);
  return { contractor: t.contractor, ...(t.contractor === 'shell' ? { markup: t.markup ?? '5' } : {}), ...(mix.cash < 1 ? { mix } : {}) };
}
