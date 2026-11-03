import { useEffect, useState } from 'react';
import { getScenario, netWorth, newGame, step } from '../sim/game';
import type { Action, GameState, InstrumentDef } from '../sim/types';
import { formatDate, formatPounds } from './format';

const SCENARIO_ID = 'london-1844';
const SAVE_KEY = 'international-finance:save';
const LOT_SIZES = [1, 10, 100];

function loadSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? (JSON.parse(raw) as GameState) : null;
  } catch {
    return null;
  }
}

function writeSave(state: GameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private browsing); the game still plays.
  }
}

function freshGame(): GameState {
  return newGame(SCENARIO_ID, Math.floor(Math.random() * 2 ** 32));
}

export function App() {
  const [game, setGame] = useState<GameState>(() => loadSave() ?? freshGame());
  const [lot, setLot] = useState(10);
  const scenario = getScenario(game.scenarioId);

  useEffect(() => writeSave(game), [game]);

  const act = (action: Action) => setGame((g) => step(g, action));
  const worth = netWorth(game);

  return (
    <div className="page">
      <header className="masthead">
        <p className="kicker">{scenario.city} · {scenario.name}</p>
        <h1>The Financier's Gazette</h1>
        <p className="dateline">{formatDate(game.year, game.month)}</p>
      </header>

      <section className="news" aria-label="News">
        {game.news.length > 0 ? (
          game.news.map((headline) => <p key={headline} className="headline">{headline}</p>)
        ) : (
          <p className="quiet">No news of note in the City this month.</p>
        )}
      </section>

      <section className="ledger" aria-label="Your ledger">
        <div><span className="label">Cash</span><strong>{formatPounds(game.cash)}</strong></div>
        <div><span className="label">Net worth</span><strong>{formatPounds(worth)}</strong></div>
      </section>

      <div className="lots" role="group" aria-label="Trade size">
        <span className="label">Trade in lots of</span>
        {LOT_SIZES.map((n) => (
          <button key={n} className={n === lot ? 'chip active' : 'chip'} onClick={() => setLot(n)}>{n}</button>
        ))}
      </div>

      <section className="market" aria-label="Market">
        {scenario.instruments.map((inst) => (
          <InstrumentCard key={inst.id} inst={inst} game={game} lot={lot} act={act} />
        ))}
      </section>

      <footer className="actions">
        {game.finished ? (
          <>
            <p className="headline">The game is over. You finished with {formatPounds(worth)}.</p>
            <button className="primary" onClick={() => setGame(freshGame())}>Start a new game</button>
          </>
        ) : (
          <button className="primary" onClick={() => act({ type: 'endTurn' })}>End the month</button>
        )}
      </footer>
    </div>
  );
}

function InstrumentCard({ inst, game, lot, act }: { inst: InstrumentDef; game: GameState; lot: number; act: (a: Action) => void }) {
  const market = game.markets[inst.id]!;
  const held = game.holdings[inst.id];
  const prev = market.history.at(-2) ?? market.price;
  const change = market.price - prev;
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';

  return (
    <article className="card">
      <div className="card-head">
        <h2>{inst.name}</h2>
        <span className={`price ${direction}`}>
          {formatPounds(market.price)} <small>{inst.unit}</small>
        </span>
      </div>
      <p className="quiet">
        {held ? `You hold ${held.units.toLocaleString('en-GB')}, worth ${formatPounds(held.units * market.price)}` : 'You hold none'}
        {inst.annualIncome > 0 && ` · pays ${formatPounds(inst.annualIncome)} a year`}
      </p>
      <div className="card-actions">
        <button disabled={game.finished} onClick={() => act({ type: 'buy', instrumentId: inst.id, units: lot })}>Buy {lot}</button>
        <button disabled={game.finished || !held} onClick={() => act({ type: 'sell', instrumentId: inst.id, units: Math.min(lot, held?.units ?? 0) })}>Sell {lot}</button>
      </div>
    </article>
  );
}
