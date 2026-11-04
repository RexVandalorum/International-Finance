import { REGIONS, SECTORS } from '../sim/game';
import type { GameState } from '../sim/types';
import { REGION_LABEL, SECTOR_LABEL } from './labels';

function describe(v: number): string {
  if (v > 0.5) return 'Euphoric';
  if (v > 0.15) return 'Buoyant';
  if (v < -0.5) return 'Panicked';
  if (v < -0.15) return 'Nervous';
  return 'Steady';
}

function MoodRow({ label, value }: { label: string; value: number }) {
  const width = Math.min(50, Math.abs(value) * 50);
  return (
    <div className="mood-row">
      <span className="mood-name">{label}</span>
      <span className="mood-bar" aria-hidden="true">
        <span className={`mood-fill ${value >= 0 ? 'pos' : 'neg'}`} style={value >= 0 ? { left: '50%', width: `${width}%` } : { right: '50%', width: `${width}%` }} />
      </span>
      <span className={`mood-word ${value > 0.15 ? 'up' : value < -0.15 ? 'down' : 'quiet'}`}>{describe(value)}</span>
    </div>
  );
}

/** How the City feels about each country and trade this month. */
export function MoodPanel({ game }: { game: GameState }) {
  return (
    <section className="panel moods" aria-labelledby="moods-title">
      <div className="panel-head">
        <h2 id="moods-title">Market mood</h2>
      </div>
      <div className="mood-groups">
        <div>
          <p className="label">The City overall</p>
          <MoodRow label="All markets" value={game.sentiment} />
          <p className="label">Countries</p>
          {REGIONS.map((r) => <MoodRow key={r} label={REGION_LABEL[r]} value={game.moods[r]} />)}
        </div>
        <div>
          <p className="label">Trades</p>
          {SECTORS.map((s) => <MoodRow key={s} label={SECTOR_LABEL[s]} value={game.moods[s]} />)}
        </div>
      </div>
    </section>
  );
}
