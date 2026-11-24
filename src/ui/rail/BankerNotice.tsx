import { exchangeOf, instrument } from '../../sim/rail/exchange';
import { isMania } from '../../sim/rail/era';
import { loanRate } from '../../sim/rail/loans';
import type { Network } from '../../sim/rail/network';
import { ITEMS, type ItemId } from '../../sim/rail/personal';
import { sellProceeds, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { closableShorts, overdraftLoan } from '../../sim/rail/shortfall';
import { shortEquity } from '../../sim/rail/street';
import { formatDollars } from '../format';
import { Icon } from './Icons';

/**
 * Your cash is overdrawn and you own something that would fetch money: your banker writes,
 * and nothing else is done until you are square. It cannot be closed; it goes when the cash does.
 */
export function BankerNotice({ network, game, act }: { network: Network; game: RailGameState; act: (a: RailAction) => void }) {
  const short = Math.max(0, -game.cash);
  const loan = overdraftLoan(game);
  const owned = (Object.keys(game.personal?.owned ?? {}) as ItemId[]).filter((id) => ITEMS[id].resale > 0);
  const roads = Object.entries(game.holdings).filter(([id, n]) => n > 0 && game.companies[id]).sort((a, b) => b[1] * game.companies[b[0]]!.price - a[1] * game.companies[a[0]]!.price);
  const x = exchangeOf(game);
  const lots = Object.entries(x.held).filter(([id, n]) => n > 0 && instrument(id));
  const sharesFor = (id: string, held: number) => {
    // Enough to cover the overdraft, in hundreds, or all of them.
    const c = game.companies[id]!;
    for (let n = 100; n < held; n += 100) if (sellProceeds(c, n) >= short) return n;
    return held;
  };
  const shorts = closableShorts(game).map((id) => [id, x.short![id]!.lots, shortEquity(x, id)] as const);
  const coverFor = (lots: number, equity: number) => Math.min(lots, Math.max(1, Math.ceil(short / Math.max(1, equity / lots))));
  const lotsFor = (id: string, held: number) => {
    const i = instrument(id)!;
    const each = (x.prices[id] ?? i.base) * i.lot;
    return Math.min(held, Math.max(1, Math.ceil(short / Math.max(1, each))));
  };
  const name = isMania(game.scenarioId) ? 'Coutts and Company' : 'Your banker';
  return (
    <div className="modal-back" role="presentation">
      <div className="modal banker-notice" role="alertdialog" aria-modal="true" aria-labelledby="banker-title">
        <p className="label"><Icon name="bank" /> A letter from {name.toLowerCase().startsWith('your') ? 'your banker' : name}</p>
        <h2 id="banker-title">Your Account Is Overdrawn</h2>
        <p className="small">
          You are <strong className="down">{formatDollars(short)}</strong> short. {name === 'Your banker' ? 'He' : 'They'} will honour no more of your drafts until the account is square: sell something, or sign a note.
          {' '}Nothing else can be done until then.
        </p>
        {loan > 0 && (
          <div className="banker-loan">
            <button className="primary" onClick={() => act({ type: 'takeLoan', amount: loan })}>Sign a note for {formatDollars(loan)}</button>
            <span className="quiet small">at {(loanRate(game) * 100).toFixed(1)}% a year, against your shares and possessions</span>
          </div>
        )}
        {loan === 0 && <p className="small quiet">{name === 'Your banker' ? 'He' : 'They'} will lend nothing more on what you own. Something must be sold.</p>}
        {roads.length > 0 && (
          <>
            <h3>Shares</h3>
            <ul className="plain sale-list">
              {roads.map(([id, held]) => {
                const c = game.companies[id]!;
                const n = sharesFor(id, held);
                const road = network.railroads.get(id)?.short ?? id;
                return (
                  <li key={id} className="sale-shares">
                    <span>{road} <span className="quiet small">{held.toLocaleString('en-US')} held{game.companies[id]!.controller === 'player' ? ', and you run it' : ''}</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'sell', railroad: id, shares: n })}>Sell {n.toLocaleString('en-US')} for {formatDollars(sellProceeds(c, n))}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {lots.length > 0 && (
          <>
            <h3>On the Exchange</h3>
            <ul className="plain sale-list">
              {lots.map(([id, held]) => {
                const i = instrument(id)!;
                const n = lotsFor(id, held);
                return (
                  <li key={id} className="sale-shares">
                    <span>{i.short} <span className="quiet small">{held} {held === 1 ? 'lot' : 'lots'}</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'tradeAsset', id, lots: -n })}>Sell {n} {n === 1 ? 'lot' : 'lots'}, about {formatDollars(n * i.lot * (x.prices[id] ?? i.base))}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {shorts.length > 0 && (
          <>
            <h3>Sold short</h3>
            <ul className="plain sale-list">
              {shorts.map(([id, lots, equity]) => {
                const i = instrument(id)!;
                const n = coverFor(lots, equity);
                return (
                  <li key={id} className="sale-shares">
                    <span>{i.short} <span className="quiet small">short {lots} {lots === 1 ? 'lot' : 'lots'}, your broker holds the margin</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'coverShort', id, lots: n })}>Buy in {n} {n === 1 ? 'lot' : 'lots'}, frees about {formatDollars((equity * n) / lots)}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {owned.length > 0 && (
          <>
            <h3>Possessions</h3>
            <ul className="plain sale-list">
              {owned.map((id) => (
                <li key={id} className="sale-shares">
                  <span>{ITEMS[id].label} <span className="quiet small">saves {formatDollars(ITEMS[id].upkeep)} a month, costs standing</span></span>
                  <span className="sale-lot"><button className="secondary small" onClick={() => act({ type: 'sellItem', item: id })}>Sell for {formatDollars(ITEMS[id].cost * ITEMS[id].resale)}</button></span>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="quiet small">If you have nothing left to sell and {name === 'Your banker' ? 'he' : 'they'} will not lend, you are a bankrupt and the game ends.</p>
      </div>
    </div>
  );
}
