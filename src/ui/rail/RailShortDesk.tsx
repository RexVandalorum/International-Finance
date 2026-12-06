import { buyCost, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { thin, unopened } from '../../sim/rail/prospects';
import { railBuyInPrice, railShortFee, squeezeChance, railCoverProblem, railShortDeposit, railShortEquity, railShortOf, railShortProblem, railShortValue } from '../../sim/rail/railShort';
import { cur } from '../../sim/rail/money';
import { formatDollars } from '../format';
import { Help } from './Icons';

/** Selling a road's shares short and buying them back, under its order form. */
export function RailShortDesk({ game, act, railroad, n, statusOnly = false }: { game: RailGameState; act: (a: RailAction) => void; railroad: string; n: number; statusOnly?: boolean }) {
  const p = railShortOf(game, railroad);
  const c = game.companies[railroad];
  if (!c || (statusOnly && !p)) return null;
  const why = railShortProblem(game, railroad, n);
  const gain = p ? railShortEquity(game, railroad) - p.deposit : 0;
  const back = p ? Math.min(n, p.shares) : 0;
  return (
    <div className="short-desk">
      <div className="small"><strong>Selling short<Help topic="shortSelling" /></strong></div>
      {p && (
        <div className="small">
          You are short {p.shares.toLocaleString('en-US')} shares, sold for {formatDollars(p.proceeds)}. To buy them back today would cost {formatDollars(railShortValue(game, railroad))}:{' '}
          {Math.abs(gain) < 1 ? <span>about even</span> : <span className={gain < 0 ? 'down' : 'up'}>{gain < 0 ? 'a loss' : 'a gain'} of {formatDollars(Math.abs(gain))}</span>}.
          {' '}Your broker holds {formatDollars(p.deposit)} of yours, and buys you in if the price reaches {cur()}{railBuyInPrice(game, railroad).toFixed(2)}. You owe the dividends while you are short.
        </div>
      )}
      {thin(c) && (
        <div className="small quiet">
          {unopened(c) ? 'This road has no trains running yet.' : 'This road has run its trains less than a year.'} Its stock is closely held: there is little to borrow, the loan costs {Math.round(railShortFee(game, railroad) * 100)}% a year, and the insiders may call it in and corner you{p ? ` (about a ${Math.max(1, Math.round(squeezeChance(game, railroad) * 100))}% chance this month)` : ''}.
        </div>
      )}
      {!statusOnly && <div className="desk-row short-buttons">
        <button className="secondary" disabled={!!why} data-tip={why ?? 'Your broker borrows the shares and sells them; buy them back cheaper later to profit'} onClick={() => act({ type: 'shortRail', railroad, shares: n })}>
          Sell {n.toLocaleString('en-US')} short, putting up {formatDollars(railShortDeposit(game, railroad, n))}
        </button>
        {p && <button className="secondary" disabled={!!railCoverProblem(game, railroad, back)} data-tip={railCoverProblem(game, railroad, back) ?? undefined} onClick={() => act({ type: 'coverRail', railroad, shares: back })}>Buy in {back.toLocaleString('en-US')} for {formatDollars(buyCost(c, back))}</button>}
        {p && back < p.shares && <button className="secondary" onClick={() => act({ type: 'coverRail', railroad, shares: p.shares })}>Buy in all {p.shares.toLocaleString('en-US')}</button>}
      </div>}
      {!statusOnly && why && !p && <div className="quiet small">{why}</div>}
    </div>
  );
}
