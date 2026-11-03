import type { GameState } from '../sim/types';
import { formatDate } from './format';
import { NewsList } from './NewsList';

/** Every story printed so far, grouped by month, newest first. */
export function GazetteTab({ game }: { game: GameState }) {
  const months: { key: string; year: number; month: number; items: GameState['gazette'] }[] = [];
  for (const item of game.gazette) {
    const key = `${item.year}-${item.month}`;
    const last = months.at(-1);
    if (last?.key === key) last.items.push(item);
    else months.push({ key, year: item.year, month: item.month, items: [item] });
  }
  return (
    <section aria-label="Back issues">
      {months.length === 0 && <p className="quiet">Nothing has been printed yet.</p>}
      {months.map((m) => (
        <div key={m.key} className="gazette-month">
          <h3>{formatDate(m.year, m.month)}</h3>
          <NewsList items={m.items} empty="" />
        </div>
      ))}
    </section>
  );
}
