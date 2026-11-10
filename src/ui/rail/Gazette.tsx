import { useState } from 'react';
import { Help } from './Icons';
import { PLAYER } from '../../sim/rail/control';
import { MONTH_NAMES, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { formatDate } from '../format';
import { urgentNews } from './Clock';

// The Gazette is the log of the game: everything any road or baron does, a
// day at a time. The month's news is settled all at once but comes over the
// wire on its own day, so the log fills in as the clock runs. Its options say
// what to leave out and what to stop the clock for.

type Kind = RailNews['kind'];

export const NEWS_LABEL: Record<Kind, string> = {
  season: 'The season', dividend: 'Dividends', market: 'Trade', report: 'Notes', control: 'The boardroom', building: 'Construction', finance: 'The money market',
  rivals: 'The barons', pool: 'Pools', event: 'The country', scandal: 'Scandal', politics: 'Politics', advice: 'From your officers',
};

/** Kinds in the order the options list them. */
const KINDS: Kind[] = ['control', 'rivals', 'building', 'finance', 'dividend', 'politics', 'pool', 'event', 'scandal', 'market', 'season', 'advice', 'report'];

export type Side = 'yours' | 'others';

export interface GazettePrefs {
  /** Kinds left out of the log, for your affairs and for everyone else's. */
  hide: Record<Side, Kind[]>;
  /** Kinds that stop the clock when they come in. */
  pause: Kind[];
}

const PREFS_KEY = 'international-finance:rail:gazette';
const DEFAULT_PREFS: GazettePrefs = { hide: { yours: [], others: [] }, pause: ['control', 'scandal'] };

function loadPrefs(): GazettePrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<GazettePrefs>;
    return { hide: { yours: p.hide?.yours ?? [], others: p.hide?.others ?? [] }, pause: p.pause ?? DEFAULT_PREFS.pause };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useGazettePrefs() {
  const [prefs, setState] = useState(loadPrefs);
  const set = (p: GazettePrefs) => {
    setState(p);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(p));
    } catch {
      // Only a convenience.
    }
  };
  return [prefs, set] as const;
}

/** Whether an item is about you and your roads, or about someone else. */
export function sideOf(n: RailNews, game: RailGameState, network: Network): Side {
  const mine = Object.entries(game.companies).filter(([, c]) => c.controller === PLAYER).map(([id]) => id);
  if (n.railroad) return mine.includes(n.railroad) ? 'yours' : 'others';
  if (n.kind === 'advice' || /\b(you|your|yours|yourself)\b/i.test(n.text)) return 'yours';
  return mine.some((id) => {
    const rr = network.railroads.get(id);
    return !!rr && (n.text.includes(`${rr.short} `) || n.text.includes(`${rr.short}'`) || n.text.includes(`${rr.short}.`) || n.text.includes(rr.name));
  }) ? 'yours' : 'others';
}

export function shown(n: RailNews, prefs: GazettePrefs, game: RailGameState, network: Network): boolean {
  return !prefs.hide[sideOf(n, game, network)].includes(n.kind);
}

/** Whether this item should stop the clock. */
export function pausesFor(n: RailNews, prefs: GazettePrefs, bigNews: boolean): boolean {
  return prefs.pause.includes(n.kind) || (bigNews && urgentNews([n]) !== null);
}

/** Give a day to anything that happened just now, at your desk. */
export function stampToday(g: RailGameState, day: number): RailGameState {
  if (g.news.every((n) => n.day)) return g;
  return { ...g, news: g.news.map((n) => (n.day ? n : { ...n, day })) };
}

/** The month's news that has come in by this day. */
export function arrived(news: RailNews[], day: number): RailNews[] {
  return news.filter((n) => (n.day ?? 1) <= day);
}

const toggle = <T,>(list: T[], item: T, on: boolean): T[] => (on ? [...new Set([...list, item])] : list.filter((x) => x !== item));

export function GazetteOptions({ prefs, setPrefs, bigNews, setBigNews, bubble, setBubble }: {
  prefs: GazettePrefs; setPrefs: (p: GazettePrefs) => void; bigNews: boolean; setBigNews: (on: boolean) => void; bubble: boolean; setBubble: (on: boolean) => void;
}) {
  const setHide = (side: Side, k: Kind, show: boolean) => setPrefs({ ...prefs, hide: { ...prefs.hide, [side]: toggle(prefs.hide[side], k, !show) } });
  return (
    <details className="alert-menu gazette-options">
      <summary>Options</summary>
      <div className="alert-pop gazette-pop">
        <p className="quiet small">Pause the game for big news, and for any kind ticked under Pause below.</p>
        <label className="check">
          <input type="checkbox" checked={bigNews} onChange={(e) => setBigNews(e.target.checked)} />
          Big news: strikes, raids, wrecks, rate wars, takeovers and charter votes
        </label>
        <table className="gazette-kinds">
          <thead>
            <tr><th scope="col">News</th><th scope="col">Yours</th><th scope="col">Others'</th><th scope="col">Pause</th></tr>
          </thead>
          <tbody>
            {KINDS.map((k) => (
              <tr key={k}>
                <th scope="row">{NEWS_LABEL[k]}</th>
                <td><input type="checkbox" aria-label={`Show ${NEWS_LABEL[k]} about you`} checked={!prefs.hide.yours.includes(k)} onChange={(e) => setHide('yours', k, e.target.checked)} /></td>
                <td><input type="checkbox" aria-label={`Show ${NEWS_LABEL[k]} about others`} checked={!prefs.hide.others.includes(k)} onChange={(e) => setHide('others', k, e.target.checked)} /></td>
                <td><input type="checkbox" aria-label={`Pause for ${NEWS_LABEL[k]}`} checked={prefs.pause.includes(k)} onChange={(e) => setPrefs({ ...prefs, pause: toggle(prefs.pause, k, e.target.checked) })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <label className="check">
          <input type="checkbox" checked={bubble} onChange={(e) => setBubble(e.target.checked)} />
          A red bubble on the Gazette tab when news comes in
        </label>
        <p className="quiet small">Untick a box to leave that kind of news out of the log: a rival's new grain elevator, say, under Construction for others.</p>
      </div>
    </details>
  );
}

/** The log: this month so far, then the months before it. */
export function Gazette({ game, network, day, prefs }: { game: RailGameState; network: Network; day: number; prefs: GazettePrefs }) {
  const [side, setSide] = useState<'all' | Side>('all');
  const keep = (n: RailNews) => shown(n, prefs, game, network) && (side === 'all' || sideOf(n, game, network) === side);
  const months = [
    { year: game.year, month: game.month, items: (game.finished ? game.news : arrived(game.news, day)).filter(keep), now: true },
    ...game.archive.map((a) => ({ ...a, items: a.items.filter(keep), now: false })),
  ];
  const hidden = Object.values(prefs.hide).some((l) => l.length > 0);
  return (
    <section className="panel news gazette-log">
      <div className="panel-head">
        <h2>The Day's News<Help topic="gazette" /></h2>
        <div className="segmented" role="group" aria-label="Whose news">
          <button className={side === 'all' ? 'active' : ''} onClick={() => setSide('all')}>All</button>
          <button className={side === 'yours' ? 'active' : ''} onClick={() => setSide('yours')}>Yours</button>
          <button className={side === 'others' ? 'active' : ''} onClick={() => setSide('others')}>Others'</button>
        </div>
      </div>
      {hidden && <p className="quiet small">Some kinds of news are left out. Change that under Options.</p>}
      {months.map((m) => (
        <div key={`${m.year}-${m.month}`} className="gazette-month">
          <h3>{formatDate(m.year, m.month)}{m.now && !game.finished ? ', So Far' : ''}</h3>
          {m.items.length === 0 ? (
            <p className="quiet small">{m.now ? 'Nothing over the wire yet.' : hidden ? 'Nothing you asked to see.' : 'Quiet on the lines.'}</p>
          ) : (
            <ol className="news-list log">
              {[...m.items].reverse().map((n, i) => (
                <li key={i} className={`news-item ${n.kind} ${sideOf(n, game, network)}`}>
                  <span className="news-kind">
                    {n.day ? <time>{n.day} {MONTH_NAMES[m.month - 1]!.slice(0, 3)}</time> : null}
                    {NEWS_LABEL[n.kind]}
                  </span>
                  <span className="news-text">{n.text}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      ))}
    </section>
  );
}
