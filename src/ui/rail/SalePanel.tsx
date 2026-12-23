import { formatDollars, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import { Tile } from './FinanceTab';
import { PLAYER } from '../../sim/rail/control';
import {
  BLOCK, blocks, CONSOL, lawful, LAW_YEARS, LESS, MORE, moreOdds, offerPrice, prussianMiles, REFUSED_CUT, SALE_VOTE_MONTHS, saleProblem, saleVerdict, SQUEEZE, yourPart, type SaleAnswer,
} from '../../sim/rail/theSale';
import { MONTH_NAMES, worldOf, parOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import type { Selection } from './selection';

// Maybach's letters. One road's letter shows in the popup that brings it and
// on the road's own Control tab, and all of them over the governments, with
// how much of private railroading in Prussia is left.

interface Props { game: RailGameState; act: (a: RailAction) => void }

const per100 = (pct: number) => String(Math.round(pct * 100));

/** The offer for one road, and your answers to it. */
export function SaleLetter({ game, act, railroad, popup }: Props & { railroad: string; popup?: boolean }) {
  const o = game.germany?.sale?.offers[railroad];
  const c = game.companies[railroad];
  if (!o || !c) return null;
  const part = yourPart(game, railroad);
  const price = offerPrice(game, railroad);
  const force = lawful(game, railroad);
  const button = popup ? 'bevel' : 'secondary';
  const say = (answer: SaleAnswer, label: string, tip: string) => {
    const why = saleProblem(game, railroad, answer);
    return (
      <button key={answer} className={`${button}${o.answer === answer ? ' active' : ''}`} aria-pressed={answer === 'more' ? undefined : o.answer === answer} disabled={!!why} data-tip={why ?? tip} onClick={() => act({ type: 'answerSale', railroad, answer })}>
        {label}
      </button>
    );
  };
  const refuse = force
    ? bullets(`The law of 1838 lets the state take a road ${LAW_YEARS} years old all the same`, 'Only the chamber can stop it')
    : bullets('The road stays private if the bill passes', `The state's lines take up to ${formatPct(SQUEEZE, 0)} of its traffic`, `The next offer is at least ${formatPct(REFUSED_CUT, 0)} lower`);
  return (
    <div className={popup ? 'defect' : 'sale-letter'}>
      {!popup && (
        <dl className="fin-tiles">
          <Tile label="The state offers" value={per100(o.pct)} sub="for each 100 of stock" tip={`${formatDollars(price)} a share in ${formatPct(CONSOL, 0)} consols`} />
          <Tile label="The Exchange says" value={per100(c.price / parOf(c))} tip={`${formatDollars(c.price)} a share`} />
          <Tile label="Your votes" value={formatPct(part, 1)} tone={blocks(game, railroad) ? undefined : 'down'} tip={`More than ${formatPct(BLOCK, 0)} stops a sale`} />
        </dl>
      )}
      {blocks(game, railroad) ? (
        <div className={popup ? 'defect-bids' : 'control-actions'} role="group" aria-label="Answer the minister">
          {say('take', `Take ${per100(o.pct)}`, bullets(`${formatDollars(((game.holdings[railroad] ?? 0)) * price)} for your shares, if the chamber votes the money`))}
          {!o.asked && say('more', 'Ask for more', bullets(`${Math.round(moreOdds(game) * 100)}% he adds ${formatPct(MORE, 0)}`, `Otherwise he takes off ${formatPct(LESS, 0)}`, 'Once only'))}
          {say('refuse', 'Refuse', refuse)}
        </div>
      ) : <p className="quiet small">The other shareholders will sell.</p>}
      {blocks(game, railroad) && !o.answer && <p className="quiet small">No answer is a refusal.</p>}
    </div>
  );
}

/** A road's letter on its Control tab, or what came of the last one. */
export function SaleSection({ game, act, railroad }: Props & { railroad: string }) {
  const s = game.germany?.sale;
  if (!s) return null;
  const refused = s.refused[railroad];
  if (!s.offers[railroad] && !refused) return null;
  return (
    <>
      <h3>The State's Offer<Help topic="purchase" /></h3>
      {s.offers[railroad] ? <SaleLetter game={game} act={act} railroad={railroad} />
        : <p className="small" data-tip={s.until !== undefined ? 'The state is not working against it while the purchase is stopped' : 'The state sends its own traffic round it'}>Refused {per100(refused!.pct)}.</p>}
    </>
  );
}

/** The purchase as a whole, over the governments. */
export function PurchasePanel({ game, onSelect }: { game: RailGameState; onSelect: (s: Selection) => void }) {
  const s = game.germany?.sale;
  const v = saleVerdict(game);
  if (!s || !v) return null;
  const { network } = worldOf(game);
  const { priv, crown } = prussianMiles(game);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const month = (t: number) => `${MONTH_NAMES[t % 12]} ${Math.floor(t / 12) + (game.sandbox?.shift ?? 0)}`;
  const letters = Object.entries(s.offers).filter(([id]) => game.companies[id]).sort((a, b) => Number(yourPart(game, b[0]) > 0) - Number(yourPart(game, a[0]) > 0) || b[1].pct - a[1].pct);
  const state = s.laid ? 'The bill is before the chamber.' : s.bill !== undefined ? `The bill goes before the chamber in ${month(s.bill)}.` : s.until !== undefined ? `Beaten. No more letters before ${month(s.until)}.` : null;
  const left = Math.min(100, (v.now / Math.max(1, v.then)) * 100);
  return (
    <div className="sale-panel">
      <h4>The State Buys <Help topic="purchase" /></h4>
      <div className="sale-meter" role="meter" aria-label="Private miles left in Prussia" aria-valuemin={0} aria-valuemax={v.then} aria-valuenow={v.now}
        data-tip={bullets(`${priv.toLocaleString('en-US')} private miles in Prussia, of ${v.then.toLocaleString('en-US')} in 1879`, `${crown.toLocaleString('en-US')} miles run by a state`, 'Private railroads last if more than half are left at the end of 1889')}>
        <span>Private</span>
        <div className="track"><span className={v.lasts ? 'for' : 'against'} style={{ width: `${left}%` }} /></div>
        <span>{Math.round(left)}%</span>
      </div>
      {state && <p className="small" data-tip={s.laid ? undefined : s.bill !== undefined ? `It votes ${SALE_VOTE_MONTHS} months after` : undefined}>{state}</p>}
      {letters.length > 0 && (
        <table className="sale-letters">
          <thead><tr><th scope="col">Road</th><th scope="col" className="num" data-tip="For each 100 of its stock">Offer</th><th scope="col" className="num" data-tip="What the Exchange says">Price</th><th scope="col" className="num">Yours</th><th scope="col">Answer</th></tr></thead>
          <tbody>
            {letters.map(([id, o]) => {
              const c = game.companies[id]!;
              const part = yourPart(game, id);
              return (
                <tr key={id} className={c.controller === PLAYER ? 'you' : ''}>
                  <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{short(id)}</button></td>
                  <td className="num">{per100(o.pct)}</td>
                  <td className="num">{per100(c.price / parOf(c))}</td>
                  <td className="num">{part > 0 ? formatPct(part, part < 0.1 ? 1 : 0) : ''}</td>
                  <td>{!blocks(game, id) || o.answer === 'take' ? 'Sells' : lawful(game, id) ? <span data-tip={`More than ${LAW_YEARS} years old, so the law of 1838 reaches it`}>Taken</span> : o.answer === 'refuse' ? 'Refuses' : <strong>You decide</strong>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
