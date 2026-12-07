import { Fragment, useState, type ReactNode } from 'react';
import { blockCost, blockLabel, blockMax, blockProblem, bondBlocks, listedRoadBonds, roadBondHistory, roadBondName, roadCoupon, type BondBlock } from '../../sim/rail/bondBlocks';
import { cur } from '../../sim/rail/money';
import { Sparkline } from '../Sparkline';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { BOND_COMMISSION_STREET, BOND_LOT, BOND_STEPS, bondBuyCost, bondQuote, bondSellProceeds, bondsIncome, bondsWorth, bondTradeProblem } from '../../sim/rail/wrecking';
import { formatDollars } from '../format';
import { FoldHead, useFold } from './Controls';
import { Help, IconButton } from './Icons';
import { sortRows, type TableSort } from './tableSort';

// Railroad bonds as a financier sees them: the blocks the banking houses put
// out to the market, shown under the Exchange's corporate bonds, and the
// bonds you hold.

const pct = (x: number) => `${(x * 100).toFixed(1).replace(/\.0$/, '')}%`;
const lot = (x: number) => Math.floor(x / BOND_LOT) * BOND_LOT;

function roadShort(game: RailGameState, id: string): string {
  return worldOf(game).network.railroads.get(id)?.short ?? id;
}

/** What a road's bonds pay a year on their face. */
function couponRate(game: RailGameState, id: string): number {
  const c = game.companies[id];
  return c && c.bonds > 0 ? c.bondInterest / c.bonds : 0;
}

const signed = (n: number) => (Math.abs(n) < 0.0005 ? 'unch.' : `${n > 0 ? '+' : '−'}${(Math.abs(n) * 100).toFixed(1)}%`);
const moved = (n: number) => (n > 0.0005 ? 'up' : n < -0.0005 ? 'down' : 'quiet');

/** What a listed road bond sorts by under one of the Exchange's columns, as its cells show it. */
function roadBondSortValue(game: RailGameState, id: string, k: string): number | string | undefined {
  const c = game.companies[id]!;
  const q = bondQuote(game, id);
  const history = roadBondHistory(game, id);
  const back = (months: number) => {
    const prev = history.length > months ? history[history.length - 1 - months]! : history[0] ?? q;
    return prev > 0 ? q / prev - 1 : 0;
  };
  const held = game.bondsHeld?.[id];
  const face = held?.face ?? 0;
  const coupon = roadCoupon(game, id);
  const dead = c.receivership > 0;
  const worth = face * q;
  switch (k) {
    case 'name': return roadBondName(game, id);
    case 'price': return q;
    case 'month': return back(1);
    case 'year': return back(12);
    case 'chart': return back(24);
    case 'pays': return dead ? -1 : coupon / Math.max(0.01, q);
    case 'lot': return BOND_LOT * q;
    case 'held': return Math.floor(face / BOND_LOT) || undefined;
    case 'value': return face ? worth : undefined;
    case 'cost': return face ? held!.cost : undefined;
    case 'gain': return face ? worth - held!.cost : undefined;
    case 'gainPct': return face && held!.cost ? (worth - held!.cost) / held!.cost : undefined;
    case 'debt': return c.bonds;
    case 'income': return face && !dead ? face * coupon : undefined;
    default: return undefined;
  }
}

/**
 * The scenario roads' bonds that a house has let go to the brokers, each with
 * a line among the Exchange's corporate bonds, in the columns the player has
 * chosen. A lot is a parcel of the face the Street deals in.
 */
export function RoadBondRows({ game, act, cols, lot, onRoad, sort }: { game: RailGameState; act: (a: RailAction) => void; cols: string[]; lot: number; onRoad?: (id: string) => void; sort?: TableSort }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      {sortRows(listedRoadBonds(game), sort ?? { key: null, desc: false }, (id, k) => roadBondSortValue(game, id, k)).map((id) => {
        const c = game.companies[id]!;
        const q = bondQuote(game, id);
        const history = roadBondHistory(game, id);
        const back = (months: number) => {
          const prev = history.length > months ? history[history.length - 1 - months]! : history[0] ?? q;
          return prev > 0 ? q / prev - 1 : 0;
        };
        const held = game.bondsHeld?.[id];
        const face = held?.face ?? 0;
        const lots = Math.floor(face / BOND_LOT);
        const coupon = roadCoupon(game, id);
        const dead = c.receivership > 0;
        const worth = face * q;
        const gain = worth - (held?.cost ?? 0);
        const gainPct = held?.cost ? gain / held.cost : 0;
        const cells: Record<string, [ReactNode, string?]> = {
          price: [`${cur()}${(q * 100).toFixed(2)}`, 'strong'],
          month: [signed(back(1)), moved(back(1))],
          year: [signed(back(12)), moved(back(12))],
          chart: [<Sparkline values={history} width={72} height={18} label={`${roadBondName(game, id)} price by month`} />],
          pays: [dead ? 'In default' : `${((coupon / Math.max(0.01, q)) * 100).toFixed(1)}%`, dead ? 'down' : ''],
          lot: [formatDollars(BOND_LOT * q)],
          held: [lots ? lots.toLocaleString('en-US') : ''],
          value: [face ? formatDollars(worth) : ''],
          cost: [face ? formatDollars(held!.cost) : ''],
          gain: [face ? `${Math.abs(gain) < 0.5 ? '' : gain < 0 ? '−' : '+'}${formatDollars(Math.abs(gain))}` : '', face ? moved(gainPct) : ''],
          gainPct: [face ? signed(gainPct) : '', face ? moved(gainPct) : ''],
          debt: [formatDollars(c.bonds)],
          income: [face && !dead ? formatDollars(face * coupon) : ''],
        };
        const buyFace = lot * BOND_LOT;
        const buyWhy = lot <= 0 ? 'Set how many at the top first' : bondTradeProblem(game, id, buyFace, 'buy');
        const sellFace = Math.min(buyFace, lots * BOND_LOT);
        const sellWhy = !lots ? 'You hold none to sell' : lot <= 0 ? 'Set how many at the top first' : bondTradeProblem(game, id, sellFace, 'sell');
        const allWhy = !lots ? 'You hold none to sell' : bondTradeProblem(game, id, lots * BOND_LOT, 'sell');
        const n = (k: number) => `${k} ${k === 1 ? 'lot' : 'lots'}`;
        const isOpen = open === id;
        const toggle = () => setOpen(isOpen ? null : id);
        return (
          <Fragment key={id}>
            <tr className={`road-bond${isOpen ? ' open' : ''}${lots ? ' held' : ''}`} onClick={(e) => { if (!(e.target as HTMLElement).closest('button, a, input, select')) toggle(); }}>
              <th scope="row"><div className="inst-line"><span className="inst-label"><button className="name" aria-expanded={isOpen} onClick={toggle}>{roadBondName(game, id)}</button></span>
                <span className="icon-row trade">
                  <IconButton icon="buy" className="buy" disabled={!!buyWhy} label={`Buy ${n(lot)} of ${roadBondName(game, id)}`}
                    tip={buyWhy ?? `Buy ${formatDollars(buyFace)} of face for about ${formatDollars(bondBuyCost(game, id, buyFace))}`}
                    onClick={() => act({ type: 'tradeBonds', railroad: id, face: buyFace, side: 'buy' })} />
                  <IconButton icon="sell" className="sell" disabled={!!sellWhy} label={`Sell ${n(Math.max(1, sellFace / BOND_LOT))} of ${roadBondName(game, id)}`}
                    tip={sellWhy ?? `Sell ${formatDollars(sellFace)} of face for about ${formatDollars(bondSellProceeds(game, id, sellFace))}`}
                    onClick={() => act({ type: 'tradeBonds', railroad: id, face: sellFace, side: 'sell' })} />
                  <IconButton icon="sellAll" className="sell" disabled={!!allWhy} label={`Sell all ${roadBondName(game, id)}`}
                    tip={allWhy ?? `Sell all ${n(lots)} for about ${formatDollars(bondSellProceeds(game, id, lots * BOND_LOT))}`}
                    onClick={() => act({ type: 'tradeBonds', railroad: id, face: lots * BOND_LOT, side: 'sell' })} />
                </span></div></th>
              {cols.map((k) => <td key={k} className={`${k === 'chart' ? '' : 'num'} ${cells[k]?.[1] ?? ''}`}>{cells[k]?.[0] ?? (k === 'chart' ? '' : '—')}</td>)}
            </tr>
            {isOpen && (
              <tr className="desk"><td colSpan={cols.length + 1}>
                <strong>{onRoad ? <button className="link" onClick={() => onRoad(id)}>{roadShort(game, id)}</button> : roadShort(game, id)} bonds</strong>
                <div className="quiet small">The road's bonded debt of {formatDollars(c.bonds)}, quoted on the Exchange since a banking house let the last of its block go to the brokers.</div>
                <div className="small">
                  Priced for each {cur()}100 of face, at the month's end. A lot is {formatDollars(BOND_LOT)} of face, {formatDollars(BOND_LOT * q)} at today's price, and the broker takes {(BOND_COMMISSION_STREET * 100).toFixed(1)}% each way.
                  {dead ? ' The road is with a receiver and pays no coupons.' : ` They pay ${pct(coupon)} a year on the face, monthly.`}
                  {face ? ` You hold ${formatDollars(face)} of face, bought for ${formatDollars(held!.cost)}.` : ''}
                </div>
                <div className="desk-chart"><Sparkline values={history} width={300} height={44} label={`${roadBondName(game, id)} price by month, two years`} /></div>
              </td></tr>
            )}
          </Fragment>
        );
      })}
    </>
  );
}

/**
 * The banking houses' blocks of railroad bonds, as rows under the Exchange's
 * corporate bonds: a banker's offering at the house's own price, set apart
 * from the bonds that trade on the Exchange itself.
 */
export function OfferingRows({ game, act, span, onRoad }: { game: RailGameState; act: (a: RailAction) => void; span: number; onRoad?: (id: string) => void }) {
  const blocks = bondBlocks(game);
  return (
    <>
      <tr className="offerings-head">
        <th scope="colgroup" colSpan={span}>
          <div className="offering-fit">
            <span className="offer-tag">Banker's offerings</span><Help topic="bond_blocks" />
            <span className="quiet small"> {blocks.length
              ? 'Railroad bonds a banking house is selling from its own shelves, at a price it names, with no broker\'s commission. The bonds above trade on the Exchange.'
              : 'No banking house is offering railroad bonds just now. The Gazette reports each offer.'}</span>
          </div>
        </th>
      </tr>
      {blocks.map((b) => (
        <tr key={b.id} className="offering"><td colSpan={span}><div className="offering-fit"><BlockCard game={game} act={act} b={b} onRoad={onRoad} /></div></td></tr>
      ))}
    </>
  );
}

function BlockCard({ game, act, b, onRoad }: { game: RailGameState; act: (a: RailAction) => void; b: BondBlock; onRoad?: (id: string) => void }) {
  const max = blockMax(game, b);
  const street = bondQuote(game, b.railroad);
  const coupon = couponRate(game, b.railroad);
  const c = game.companies[b.railroad];
  const steps = [...BOND_STEPS.filter((f) => f < max), max].filter((f) => f >= BOND_LOT);
  const name = roadShort(game, b.railroad);
  return (
    <div className="loan-request">
      <div>
        {onRoad ? <button className="link" onClick={() => onRoad(b.railroad)}><strong>{name} bonds</strong></button> : <strong>{name} bonds</strong>}
        <span className="offer-tag" data-tip={b.assignees ? 'The house has failed: its assignees sell its paper for the creditors' : 'Sold by the house at its own counter, not on the Exchange'}>{blockLabel(b)}</span>
        {' '}<span className="quiet small">· {b.seller} · {b.months} {b.months === 1 ? 'month' : 'months'} left</span>
      </div>
      <p className="small">
        {formatDollars(max)} of bonds at <strong>{Math.round(b.price * 100)}</strong>, against {Math.round(street * 100)} on the Street.
        {' '}They pay {pct(coupon)} on the face{c && c.receivership > 0 ? ', but nothing while the road is with a receiver' : ''}: <strong>{pct(b.price > 0 ? coupon / b.price : 0)}</strong> on the price.
        <span className="quiet"> {b.why}</span>
      </p>
      <div className="chips">
        {steps.map((face) => {
          const problem = blockProblem(game, b.id, face);
          return (
            <button key={face} className="chip" disabled={!!problem}
              data-tip={problem ?? `${formatDollars(blockCost(b, face))}, paying ${formatDollars(face * coupon)} a year`}
              onClick={() => act({ type: 'buyBondBlock', block: b.id, face })}>
              {face === max ? `All ${formatDollars(face)}` : formatDollars(face)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The railroad bonds you hold, for the Portfolio. */
export function RailBondsHeld({ game, act, onRoad }: { game: RailGameState; act: (a: RailAction) => void; onRoad?: (id: string) => void }) {
  const held = Object.entries(game.bondsHeld ?? {}).filter(([, h]) => h.face > 0).sort((x, y) => y[1].face - x[1].face);
  const [shut, setShut] = useFold('rail-bonds-held', false);
  if (!held.length) return null;
  return (
    <section className="panel lending rail-bonds">
      <FoldHead shut={shut} setShut={setShut} title="Railroad bonds" help={<Help topic="bond_blocks" />}
        sum={`${formatDollars(bondsWorth(game))}, ${formatDollars(bondsIncome(game))} a year`} />
      {!shut && (
        <table className="accounts lending-notes">
          <thead>
            <tr>
              <th scope="col">Road</th>
              <th scope="col" className="num" data-tip="Face value, and what you paid">Face</th>
              <th scope="col" className="num" data-tip="What they fetch on the Street, for 100 of face">Price</th>
              <th scope="col" className="num" data-tip="Coupons a year at the road's interest">A year</th>
              <th scope="col" className="num" data-tip="Worth at the Street price">Worth</th>
              <th scope="col" />
            </tr>
          </thead>
          <tbody>
            {held.map(([id, h]) => {
              const c = game.companies[id];
              const quote = bondQuote(game, id);
              const face = lot(h.face);
              const problem = face >= BOND_LOT ? bondTradeProblem(game, id, face, 'sell') : 'Too small a parcel for the Street.';
              const stopped = !c || c.receivership > 0;
              return (
                <tr key={id} className={stopped ? 'down' : ''}>
                  <th scope="row">{onRoad ? <button className="link" onClick={() => onRoad(id)}>{roadShort(game, id)}</button> : roadShort(game, id)}</th>
                  <td className="num">{formatDollars(h.face)}<br /><span className="quiet small">cost {formatDollars(h.cost)}</span></td>
                  <td className="num">{Math.round(quote * 100)}</td>
                  <td className="num" data-tip={stopped ? 'With a receiver: no coupons until the road is reorganised' : undefined}>{stopped ? 'Stopped' : formatDollars(h.face * couponRate(game, id))}</td>
                  <td className="num">{formatDollars(h.face * quote)}</td>
                  <td className="num">
                    <button className="secondary small" disabled={!!problem} data-tip={problem ?? `About ${formatDollars(bondSellProceeds(game, id, face))} after the commission`}
                      onClick={() => act({ type: 'tradeBonds', railroad: id, face, side: 'sell' })}>Sell</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
