import { useEffect, useState } from 'react';
import { finalScore, getScenario, netWorth, newGame, step } from '../sim/game';
import type { Action, GameState } from '../sim/types';
import { formatDate, formatPounds } from './format';
import { GazetteTab } from './GazetteTab';
import { MarketTable } from './MarketTable';
import { MoodPanel } from './MoodPanel';
import { NewsList } from './NewsList';
import { Sparkline } from './Sparkline';
import { VenturesTab } from './VenturesTab';

const SCENARIO_ID = 'london-1844';
const SAVE_KEY = 'international-finance:save:v3';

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
  const [newsView, setNewsView] = useState<'month' | 'archive'>('month');
  const scenario = getScenario(game.scenarioId);

  useEffect(() => writeSave(game), [game]);

  const act = (action: Action) => setGame((g) => step(g, action));
  const restart = () => setGame(freshGame());
  const worth = netWorth(game);

  return (
    <div className="desk">
      <header className="topbar">
        <div className="brand">
          <h1>The Financier's Gazette</h1>
          <p className="kicker">{scenario.city} · {scenario.name}</p>
        </div>
        <p className="dateline">{game.finished ? 'The game is over' : formatDate(game.year, game.month)}</p>
        <dl className="stats">
          <div><dt>Cash</dt><dd className={game.cash < 0 ? 'down' : ''}>{formatPounds(game.cash)}</dd></div>
          <div><dt>Net worth</dt><dd>{formatPounds(worth)}</dd></div>
          <div><dt>Respectability</dt><dd>{Math.round(game.reputation.respectability)}</dd></div>
          <div><dt>Notoriety</dt><dd>{Math.round(game.reputation.notoriety)}</dd></div>
        </dl>
        {game.finished ? (
          <button className="primary" onClick={restart}>Start a new game</button>
        ) : (
          <button className="primary" onClick={() => act({ type: 'endTurn' })}>End the month</button>
        )}
      </header>

      <main className="layout">
        <div className="main-col">
          {game.finished && <EndCard game={game} restart={restart} />}
          <MarketTable game={game} act={act} />
          <div className="lower-row">
          <MoodPanel game={game} />
          <section className="panel fortune" aria-labelledby="fortune-title">
            <div className="panel-head">
              <h2 id="fortune-title">Your fortune</h2>
              <span className="quiet">Net worth at the end of each month since January 1844</span>
            </div>
            <Sparkline values={game.worthHistory} width={900} height={120} label="Your net worth by month" />
          </section>
          </div>
        </div>

        <aside className="side-col">
          <section className="panel news" aria-labelledby="news-title">
            <div className="panel-head">
              <h2 id="news-title">{newsView === 'month' ? 'This month' : 'Back issues'}</h2>
              <div className="segmented" role="group" aria-label="News view">
                <button className={newsView === 'month' ? 'active' : ''} onClick={() => setNewsView('month')}>This month</button>
                <button className={newsView === 'archive' ? 'active' : ''} onClick={() => setNewsView('archive')}>Back issues</button>
              </div>
            </div>
            <div className="news-scroll">
              {newsView === 'month' ? (
                <NewsList items={game.news} empty="No news of note in the City this month." />
              ) : (
                <GazetteTab game={game} />
              )}
            </div>
          </section>
          <VenturesTab game={game} act={act} />
        </aside>
      </main>
    </div>
  );
}

function EndCard({ game, restart }: { game: GameState; restart: () => void }) {
  const score = finalScore(game);
  return (
    <section className="panel end-card" aria-label="Final result">
      <p className="label">December 1850 · Final reckoning</p>
      <h2>{score.title}</h2>
      <p className="big">{formatPounds(score.worth)}</p>
      <p className="quiet">You began with {formatPounds(game.worthHistory[0] ?? 0)} in January 1844.</p>
      <button className="secondary" onClick={restart}>Play again</button>
    </section>
  );
}
