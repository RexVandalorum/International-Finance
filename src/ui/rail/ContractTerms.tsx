import { useState } from 'react';
import {
  CONTRACTOR_STOCK_PRICE, contractorById, GENERAL, GENERAL_CONTRACTOR, CONTRACTORS, PAYMENT_PREMIUM, payMix, SHELL_CONTRACTOR, SHELL_MARKUPS,
  type Contractor, type ContractTerms, type PayMix, type Payment,
} from '../../sim/rail/building';
import type { RailGameState } from '../../sim/rail/railGame';
import { shellActive } from '../../sim/rail/shell';
import { formatDollars, formatDollarsCompact } from '../format';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import { MixSliders, wholeMix, type MixPart as Part } from './MixSliders';
import { generalOffered, generalProblem, generalShares } from '../../sim/rail/boom';
import { contractorBondTerms, paperLimits, stockLeft, stockProblem } from '../../sim/rail/contractPaper';

// Who builds and how the company pays: the same choices for new track, a
// second track or steel, and a change of gauge.

const pct = (x: number) => `${Math.round(x * 100)}%`;
const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`;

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
  const price = k.price === 1 ? 'usual prices' : k.price > 1 ? `${pct(k.price - 1)} more costly` : `${pct(1 - k.price)} cheaper`;
  const pace = `${Math.round(10 * k.pace)} miles a month`;
  const hills = k.hills < 1 ? ', half the hill premium' : k.hills > 1 ? ', slow in the hills' : '';
  return `${price}, ${pace}${hills}, ${honestyWord(k.honesty)}`;
}

/** The mix as the player set it, before the sim evens it out to the whole: the sliders show this, so one moves without the others. */
export function rawMix(spec: { payment?: Payment; mix?: PayMix } | undefined): PayMix {
  return spec?.mix ? { cash: spec.mix.cash, bonds: spec.mix.bonds, stock: spec.mix.stock } : payMix(spec);
}

/** Why a contract cannot be let on these terms of payment, or null: the three parts must come to the whole bill. */
export function mixProblem(spec: { payment?: Payment; mix?: PayMix } | undefined): string | null {
  return wholeMix(rawMix(spec)) ? null : 'The contract needs to equal 100%.';
}

/** Cash, bonds and new stock, each a slider with a lock, and a warning until they come to the whole bill. */
export function PayMixPicker({ mix, setMix, total, game, railroad }: { mix: PayMix; setMix: (m: PayMix) => void; total: number; game: RailGameState; railroad: string }) {
  const c = game.companies[railroad];
  const noStock = !!c && !c.shares;
  const label: Record<Part, string> = { cash: 'Treasury cash', bonds: 'Bonds', stock: 'New stock' };
  const shareCount = (dollars: number) => (c && c.price > 0 ? Math.round(dollars / (Math.max(1, c.price) * CONTRACTOR_STOCK_PRICE)) : 0);
  // What the contractors would take in paper today, and why not.
  const bondQuote = c ? contractorBondTerms(game, railroad, Math.max(100_000, Math.round(total * mix.bonds))) : { why: 'The contractors will name their terms once the company is founded.' };
  const bondRate = 'rate' in bondQuote ? bondQuote.rate : null;
  const bondNote = bondRate === null ? null : `${pct1(bondRate)} interest`;
  const bondWhy = 'why' in bondQuote ? bondQuote.why : '';
  const stockWhy = c ? stockProblem(game, railroad) : null;
  const refusal: Record<Part, string | null> = {
    cash: null,
    bonds: null,
    stock: mix.stock > 0 && stockWhy ? stockWhy : mix.stock > 0 && c ? (stockLeft(game, railroad) < shareCount(total * mix.stock) ? `They will take about ${stockLeft(game, railroad).toLocaleString('en-US')} more shares this year.` : null) : null,
  };
  const shares = c && c.price > 0 ? Math.round((total * mix.stock) / (c.price * CONTRACTOR_STOCK_PRICE)) : 0;
  const bondAdd = `They add ${pct(PAYMENT_PREMIUM.bonds - 1)} to their part.`;
  const stockAdd = `They add ${pct(PAYMENT_PREMIUM.stock - 1)} to their part.`;
  const note: Record<Part, string> = total > 0 ? {
    cash: `${formatDollars(total * mix.cash)} paid as the work goes, from ${formatDollars(Math.max(0, c?.treasury ?? 0))} in the treasury`,
    bonds: bondNote ? `${formatDollars(total * mix.bonds)} of bonds at par and ${bondNote}. ${bondAdd}` : `Refused. ${bondWhy} Bonds asked for are paid in cash.`,
    stock: `About ${shares.toLocaleString('en-US')} new shares at ${pct(CONTRACTOR_STOCK_PRICE)} of the market${c ? `, against ${c.shares.toLocaleString('en-US')} now` : ''}. ${stockAdd}`,
  } : {
    cash: `Paid as the work goes, from ${formatDollars(Math.max(0, c?.treasury ?? 0))} in the treasury`,
    bonds: bondNote ? `Bonds at par and ${bondNote}. ${bondAdd}` : `Refused. ${bondWhy} Bonds asked for are paid in cash.`,
    stock: `New shares at ${pct(CONTRACTOR_STOCK_PRICE)} of the market. ${stockAdd}`,
  };
  const limits = paperLimits(game, railroad, total);
  return (
    <MixSliders mix={mix} setMix={setMix} label={label} whole="the bill" wholeName="The contract" className="span" legend="Pay with" barred={(p) => p === 'stock' && noStock}
      legendTip="Contractors paid in cash give the road credit only so far, and stop when the treasury and its credit run out. Paid in paper, they ask no credit. The three parts must come to 100%. Lock a part, or double-click its slider, to hold it where it is. A small line on a slider marks the most the contractors will take."
      limit={(p) => (p === 'cash' ? null : limits[p])}
      note={(p) => note[p]}
      refusal={(p) => (refusal[p] ? `${refusal[p]} What they refuse is paid in cash.` : null)} />
  );
}

/** Who holds the contract: any of the builders, or your own company at a markup. `localOnly` offers only local men and your company. */
/** What a contractor would bid for the work in hand: its price and the months it takes. */
export type ContractorQuote = (contractor: string) => { cost: number; months: number } | null;

/** The contractors, each in a box with its bid and its pace; hovering one tells what it is like to work with. */
export function ContractorPicker({ game, terms, setTerms, localOnly = false, wholeLine = false, quote }: { game: RailGameState; terms: ContractTerms; setTerms: (t: ContractTerms) => void; localOnly?: boolean; wholeLine?: boolean; quote?: ContractorQuote }) {
  const shell = shellActive(game) ? game.shell!.name : undefined;
  // In the founders' years a whole new line can be let to a general contractor.
  const list = localOnly ? CONTRACTORS.filter((c) => c.id === 'local') : wholeLine && generalOffered(game) ? [...CONTRACTORS, GENERAL_CONTRACTOR] : CONTRACTORS;
  const chosen = terms.contractor === 'shell' && !shell ? 'local' : terms.contractor;
  const box = (k: Contractor, name: string, mine = false) => {
    const q = quote?.(k.id);
    const on = chosen === k.id;
    return (
      <li key={k.id} role="none">
        <button type="button" role="radio" aria-checked={on} className={`contractor-box${on ? ' active' : ''}`}
          data-tip={`${k.blurb} ${mine ? 'Its margin comes to you.' : `${contractorTerms(k)}.`}`}
          onClick={() => setTerms({ ...terms, contractor: k.id, markup: k.id === 'shell' ? terms.markup ?? '5' : undefined })}>
          <strong>{name}</strong>
          <span className="contractor-bid">{q ? formatDollarsCompact(q.cost) : k.price === 1 ? 'Usual prices' : k.price > 1 ? `${pct(k.price - 1)} more costly` : `${pct(1 - k.price)} cheaper`}</span>
          {/* The months keep their own line, blank until the work is priced, so the boxes do not change height when a route is picked. */}
          <span className="quiet small">{q ? `${q.months} months` : '\u00a0'}</span>
          <span className="quiet small">{Math.round(10 * k.pace)} mi a month</span>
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
              {Object.entries(SHELL_MARKUPS).map(([m, x]) => <option key={m} value={m}>{m}% over cost, keeping {pct(1 - 1 / x)}, {MARKUP_RISK[m] ?? ''}</option>)}
            </select>
          </label>
        </>
      ) : null}
    </>
  );
}

/** What a general contractor is paid, in the place where the others' pay is mixed. */
export function GeneralPay({ game, railroad, total }: { game: RailGameState; railroad: string; total: number }) {
  const c = game.companies[railroad];
  const why = generalProblem(game, railroad, { contractor: GENERAL });
  if (!c) return null;
  const n = generalShares(game, railroad, total);
  const honest = total / GENERAL_CONTRACTOR.price;
  return (
    <p className="span small" data-tip={bullets('He sells them as he gets them, and the price feels it', 'Your part of the votes shrinks with every one', `The same line costs about ${formatDollars(honest)} from local contractors`, 'No cash leaves the treasury')}>
      {why ?? (total > 0 ? <>Paid with <strong>{n.toLocaleString('en-US')} new shares</strong> at par, against {c.shares.toLocaleString('en-US')} now.</> : 'Paid in new shares at par.')}<Help topic="founders" />
    </p>
  );
}

/** The terms an upgrade or a change of gauge is let on, in the shape the actions take. */
export function termsAction(t: ContractTerms): { contractor: string; markup?: string; mix?: PayMix } {
  const mix = payMix(t);
  return { contractor: t.contractor, ...(t.contractor === 'shell' ? { markup: t.markup ?? '5' } : {}), ...(mix.cash < 1 ? { mix } : {}) };
}

/** The terms in a few words: who builds and how the bill is paid. */
export function termsSummary(game: RailGameState, t: ContractTerms): string {
  const who = t.contractor === 'shell' ? `${game.shell?.name ?? 'your company'} at ${t.markup ?? '5'}% over cost` : contractorById(t.contractor).name;
  if (t.contractor === GENERAL) return `${who}, in shares at par`;
  const m = payMix(t);
  const paid = m.cash >= 1 ? 'all in cash' : [m.cash && `${pct(m.cash)} cash`, m.bonds && `${pct(m.bonds)} bonds`, m.stock && `${pct(m.stock)} stock`].filter(Boolean).join(', ');
  return `${who}, ${paid}`;
}

/**
 * Who builds and how it is paid, folded to a line until opened: the same choices as new track, for an engineer's request.
 * Local men for cash is the default, and what the request asked for.
 */
export function ContractOptions({ game, railroad, terms, setTerms, total, quote }: { game: RailGameState; railroad: string; terms: ContractTerms; setTerms: (t: ContractTerms) => void; total: number; quote?: ContractorQuote }) {
  const [open, setOpen] = useState(false);
  return (
    <fieldset className={`contract terms contract-options${open ? ' open' : ''}`}>
      <legend>
        <button type="button" className="fold-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span aria-hidden="true">{open ? '▾' : '▸'}</span> Contractor and payment
        </button>
      </legend>
      {!open ? (
        <p className="small contract-sum">{termsSummary(game, terms)}. <button type="button" className="link small" onClick={() => setOpen(true)}>Change</button></p>
      ) : (
        <>
          <ContractorPicker game={game} terms={terms} quote={quote} setTerms={(t) => setTerms({ ...terms, contractor: t.contractor, markup: t.markup })} />
          <PayMixPicker key={railroad} mix={rawMix(terms)} setMix={(mix) => setTerms({ ...terms, mix })} total={total} game={game} railroad={railroad} />
        </>
      )}
    </fieldset>
  );
}
