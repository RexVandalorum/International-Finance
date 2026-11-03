import { useEffect, useState } from 'react';
import { finalScore, getScenario, netWorth, newGame, step } from '../sim/game';
import type { Action, GameState } from '../sim/types';
import { formatDate, formatPounds } from './format';
import { GazetteTab } from './GazetteTab';
import { MarketTab } from './MarketTab';
import { Sparkline } from './Sparkline';
import { VenturesTab } from './VenturesTab';

const SCENARIO_ID = 'london-1844';
const SAVE_KEY = 'international-finance:save:v2';

type Tab = 'market' | 'ventures' | 'gazette';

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
  const [tab, setTab] = useState<Tab>('market');
  const scenario = getScenario(game.scenarioId);

  useEffect(() => writeSave(game), [game]);

  const act = (action: Action) => setGame((g) => step(g, action));
  const restart = () => {
    setGame(freshGame());
    setTab('market');
  };

  return (
    <div className="page">
      <header className="masthead">
        <p className="kicker">{scenario.city} · {scenario.name}</p>
        <h1>The Financier's Gazette</h1>
        <p className="dateline">{game.finished ? 'The game is over' : formatDate(game.year, game.month)}</p>
      </header>

      <section className="ledger" aria-label="Your ledger">
        <div><span className="label">Cash</span><strong className={game.cash < 0 ? 'down' : ''}>{formatPounds(game.cash)}</strong></div>
        <div><span className="label">Net worth</span><strong>{formatPounds(netWorth(game))}</strong></div>
        <div><span className="label">Respectability</span><strong>{Math.round(game.reputation.respectability)}</strong></div>
        <div><span className="label">Notoriety</span><strong>{Math.round(game.reputation.notoriety)}</strong></div>
      </section>

      <nav className="tabs" aria-label="Sections">
        <button className={tab === 'market' ? 'tab active' : 'tab'} onClick={() => setTab('market')}>Exchange</button>
        <button className={tab === 'ventures' ? 'tab active' : 'tab'} onClick={() => setTab('ventures')}>Ventures</button>
        <button className={tab === 'gazette' ? 'tab active' : 'tab'} onClick={() => setTab('gazette')}>Gazette</button>
      </nav>

      {game.finished && <EndCard game={game} restart={restart} />}
      {tab === 'market' && <MarketTab game={game} act={act} />}
      {tab === 'ventures' && <VenturesTab game={game} act={act} />}
      {tab === 'gazette' && <GazetteTab game={game} />}

      <footer className="actions">
        {game.finished ? (
          <button className="primary" onClick={restart}>Start a new game</button>
        ) : (
          <button className="primary" onClick={() => act({ type: 'endTurn' })}>End the month</button>
        )}
      </footer>
    </div>
  );
}

function EndCard({ game, restart }: { game: GameState; restart: () => void }) {
  const score = finalScore(game);
  return (
    <section className="card end-card" aria-label="Final result">
      <p className="label">December 1850 · Final reckoning</p>
      <h2>{score.title}</h2>
      <p className="big">{formatPounds(score.worth)}</p>
      <Sparkline values={game.worthHistory} width={300} height={60} label="Net worth over the game" />
      <p className="quiet">You began with {formatPounds(game.worthHistory[0] ?? 0)} in January 1844.</p>
      <button className="secondary" onClick={restart}>Play again</button>
    </section>
  );
}
