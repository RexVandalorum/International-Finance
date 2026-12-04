import { blockCost, blockMax, blockProblem, bondBlocks, type BondBlock } from '../../sim/rail/bondBlocks';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { BOND_LOT, BOND_STEPS, bondQuote, bondSellProceeds, bondsIncome, bondsWorth, bondTradeProblem } from '../../sim/rail/wrecking';
import { formatDollars } from '../format';
import { FoldHead, useFold } from './Controls';
import { Help } from './Icons';

// Railroad bonds as a financier sees them: the blocks the banking houses put
// out to the market, and the bonds you hold.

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

/** The blocks of railroad bonds on offer from the banking houses. */
export function BondBlocksPanel({ game, act, onRoad }: { game: RailGameState; act: (a: RailAction) => void; onRoad?: (id: string) => void }) {
  const blocks = bondBlocks(game);
  const [shut, setShut] = useFold('bond-blocks', false);
  return (
    <section className="panel lending bond-blocks">
      <FoldHead shut={shut} setShut={setShut} title="Railroad bonds offered" help={<Help topic="bond_blocks" />}
        sum={blocks.length ? `${blocks.length} ${blocks.length === 1 ? 'block' : 'blocks'} on offer` : 'No house is selling just now'} />
      {!shut && (blocks.length ? (
        <ul className="plain loan-requests">
          {blocks.map((b) => <BlockCard key={b.id} game={game} act={act} b={b} onRoad={onRoad} />)}
        </ul>
      ) : (
        <p className="quiet small">
          No banking house is offering railroad bonds to the market just now. A house puts out a block of a road's bonds now and then, more often when money is tight
          or a road's earnings look thin, and the Gazette reports each offer.
        </p>
      ))}
    </section>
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
    <li className="loan-request">
      <div>
        {onRoad ? <button className="link" onClick={() => onRoad(b.railroad)}><strong>{name}</strong></button> : <strong>{name}</strong>}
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
    </li>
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
