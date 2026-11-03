import { useState } from 'react';
import { instrumentsOf, ownership, quote } from '../sim/game';
import type { Action, GameState, InstrumentDef } from '../sim/types';
import { formatPounds } from './format';
import { NewsList } from './NewsList';
import { Sparkline } from './Sparkline';

const LOT_SIZES = [1, 10, 100, 500];

export function MarketTab({ game, act }: { game: GameState; act: (a: Action) => void }) {
  const [lot, setLot] = useState(10);
  return (
    <>
      <section className="news" aria-label="This month's news">
        <NewsList items={game.news} empty="No news of note in the City this month." />
      </section>

      <div className="lots" role="group" aria-label="Trade size">
        <span className="label">Trade in lots of</span>
        {LOT_SIZES.map((n) => (
          <button key={n} className={n === lot ? 'chip active' : 'chip'} onClick={() => setLot(n)}>{n}</button>
        ))}
      </div>

      <section className="market" aria-label="Market">
        {instrumentsOf(game).map((inst) => (
          <InstrumentCard key={inst.id} inst={inst} game={game} lot={lot} act={act} />
        ))}
      </section>
    </>
  );
}

function InstrumentCard({ inst, game, lot, act }: { inst: InstrumentDef; game: GameState; lot: number; act: (a: Action) => void }) {
  const market = game.markets[inst.id]!;
  const held = game.holdings[inst.id];
  const prev = market.history.at(-2) ?? market.price;
  const change = market.price === 0 ? 0 : (market.price - prev) / prev;
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const sellUnits = Math.min(lot, held?.units ?? 0);
  const buyCost = lot * quote(market, lot);
  const share = ownership(game, inst.id);
  const profit = held ? held.units * market.price - held.costBasis : 0;

  return (
    <article className="card">
      <div className="card-head">
        <h2>{inst.name}</h2>
        <span className={`price ${direction}`}>
          {formatPounds(market.price)} <small>{inst.unit}</small>
        </span>
      </div>
      <div className="card-body">
        <div>
          {inst.blurb && <p className="quiet blurb">{inst.blurb}</p>}
          <p className="quiet">
            {change !== 0 && <span className={direction}>{change > 0 ? '▲' : '▼'} {Math.abs(change * 100).toFixed(1)}% · </span>}
            {inst.annualIncome > 0 ? `pays ${formatPounds(inst.annualIncome)} a year` : 'pays nothing'}
            {market.shortInterest > 0 && ` · ${market.shortInterest.toLocaleString('en-GB')} sold short`}
          </p>
          {held && (
            <p className="holding">
              You hold {held.units.toLocaleString('en-GB')}
              {share >= 0.01 && ` (${Math.round(share * 100)}% of the float)`}, worth {formatPounds(held.units * market.price)}{' '}
              <span className={profit >= 0 ? 'up' : 'down'}>({profit >= 0 ? '+' : ''}{formatPounds(profit)})</span>
            </p>
          )}
        </div>
        <Sparkline values={market.history.slice(-36)} label={`${inst.name} price, last three years`} />
      </div>
      <div className="card-actions">
        <button disabled={game.finished || buyCost > game.cash} onClick={() => act({ type: 'buy', instrumentId: inst.id, units: lot })}>
          Buy {lot} <small>≈ {formatPounds(buyCost)}</small>
        </button>
        <button disabled={game.finished || sellUnits === 0} onClick={() => act({ type: 'sell', instrumentId: inst.id, units: sellUnits })}>
          Sell {sellUnits || lot}
        </button>
      </div>
    </article>
  );
}
