import { arrivalDay, arrivedNews } from './pauseNews';
import { STRATEGIC_DAYS } from '../../sim/rail/strategicTrades';
import { useEffect, useRef, useState } from 'react';
import { southGoals } from '../../sim/rail/morgan';
import { germanGoals } from '../../sim/rail/theSale';
import { japanGoals } from '../../sim/rail/japanPurchase';
import { warGoals } from '../../sim/rail/japanEnds';
import { interestGoals } from '../../sim/rail/lastYears';
import { gatewayGoals } from '../../sim/rail/trunks';
import { Help, Icon, type IconName } from './Icons';
import { PLAYER } from '../../sim/rail/control';
import { inNation } from '../../sim/rail/era';
import { standings } from '../../sim/rail/ending';
import { baronActivity } from '../../sim/rail/rivals';
import { RivalTiles } from './RivalTiles';
import { MONTH_NAMES, type Deal, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import { instrument } from '../../sim/rail/exchange';
import type { Network } from '../../sim/rail/network';
import { formatDate } from '../format';
import { RoadText } from './RoadText';
import { baronColor, playerColor, type Selection } from './selection';
import { formatDollarsCompact } from '../format';

// The Gazette is the log of the game: everything any road or baron does, a
// day at a time. The month's news is settled all at once but comes over the
// wire on its own day, so the log fills in as the clock runs. Its options say
// what to leave out.

type Kind = RailNews['kind'];

export const NEWS_LABEL: Record<Kind, string> = {
  season: 'The season', dividend: 'Dividends', market: 'Trade', report: 'Notes', control: 'The boardroom', building: 'Construction', finance: 'The money market',
  rivals: 'The barons', pool: 'Pools', event: 'The country', scandal: 'Scandal', politics: 'Politics', advice: 'From your officers', personal: 'Private life',
};

/** A small picture for each kind, in the margin of the log; the word is in its tooltip. */
const NEWS_ICON: Record<Kind, IconName> = {
  season: 'sun', dividend: 'pay', market: 'chart', report: 'ledger', control: 'control', building: 'shovel', finance: 'bonds',
  rivals: 'rivals', pool: 'join', event: 'map', scandal: 'mask', politics: 'lobby', advice: 'charter', personal: 'yours',
};

function KindMark({ kind }: { kind: Kind }) {
  return <span className="kind-mark" data-tip={NEWS_LABEL[kind]}><Icon name={NEWS_ICON[kind]} size={13} /><span className="sr-only">{NEWS_LABEL[kind]}</span></span>;
}

/** All news, your own, or everyone else's: three icons. */
function SideFilter({ side, setSide }: { side: 'all' | Side; setSide: (s: 'all' | Side) => void }) {
  const opts: { id: 'all' | Side; icon: IconName; tip: string }[] = [
    { id: 'all', icon: 'allRoads', tip: 'All the news' },
    { id: 'yours', icon: 'yours', tip: 'Only your own news' },
    { id: 'others', icon: 'rivals', tip: "Only everyone else's news" },
  ];
  return (
    <div className="segmented icon-seg" role="group" aria-label="Whose news">
      {opts.map((o) => <button key={o.id} type="button" aria-pressed={side === o.id} aria-label={o.tip} data-tip={o.tip} className={side === o.id ? 'active' : ''} onClick={() => setSide(o.id)}><Icon name={o.icon} /></button>)}
    </div>
  );
}

/** The papers on the stand: each prints only its own kinds of news. */
export type Paper = 'digest' | 'economic' | 'capitol' | 'muck';
const PAPERS: { id: Paper; name: string; mania: string; german: string; japanese: string; tip: string }[] = [
  { id: 'digest', name: 'The Digest', mania: 'The Digest', german: 'The Digest', japanese: 'The Digest', tip: 'Everything, as it comes over the wire' },
  { id: 'economic', name: 'The Economic Times', mania: 'The Economist', german: 'The Berlin Exchange Gazette', japanese: 'The Commercial Prices Current', tip: 'Trade, money, dividends, pools, the harvest and the market' },
  { id: 'capitol', name: 'The Capitol News', mania: 'The Parliamentary Gazette', german: 'The Cologne Gazette', japanese: 'The Tokyo Daily News', tip: 'Politics, charters, laws and what the lobbyists are about' },
  { id: 'muck', name: 'The Muck Sheet', mania: 'The Scandal Sheet', german: 'Kladderadatsch', japanese: 'Marumaru Chimbun', tip: 'Scandals, whispers of wrongdoing, suits and warrants' },
];
const ECONOMIC: Kind[] = ['market', 'finance', 'dividend', 'pool', 'season', 'event'];
const CAPITOL_WORDS = /charter|legislat|lobby|bill\b|congress|parliament|\blaws?\b|senat|governor|concession|minist|chamber|customs union|diet\b|election|committee/i;
const MUCK_WORDS = /\bsu(it|ed|es|ing)\b|warrant|whisper|rumou?r|indict|scandal|bribe|court|prosecut|contempt|swindl|fraud/i;

/** Whether a paper prints this item. */
export function inPaper(paper: Paper, n: RailNews): boolean {
  if (paper === 'digest') return true;
  if (paper === 'economic') return ECONOMIC.includes(n.kind);
  if (paper === 'capitol') return n.kind === 'politics' || (n.kind !== 'scandal' && CAPITOL_WORDS.test(n.text));
  return n.kind === 'scandal' || MUCK_WORDS.test(n.text);
}

const PAPER_KEY = 'international-finance:rail:paper';
function loadPaper(): Paper {
  try {
    const p = localStorage.getItem(PAPER_KEY);
    return PAPERS.some((x) => x.id === p) ? (p as Paper) : 'digest';
  } catch {
    return 'digest';
  }
}

/** Kinds in the order the options list them. */
const KINDS: Kind[] = ['control', 'rivals', 'building', 'finance', 'dividend', 'politics', 'pool', 'event', 'scandal', 'market', 'season', 'advice', 'personal', 'report'];

export type Side = 'yours' | 'others';

export interface GazettePrefs {
  /** Kinds left out of the log, for your affairs and for everyone else's. */
  hide: Record<Side, Kind[]>;
  /** Kinds that stop the clock on the day they come in, if they are shown. */
  pause: Kind[];
}

const PREFS_KEY = 'international-finance:rail:gazette';
const DEFAULT_PREFS: GazettePrefs = { hide: { yours: [], others: [] }, pause: [] };

function loadPrefs(): GazettePrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<GazettePrefs>;
    return { hide: { yours: p.hide?.yours ?? [], others: p.hide?.others ?? [] }, pause: Array.isArray(p.pause) ? p.pause : [] };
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
  if (n.kind === 'advice' || n.kind === 'personal' || /\b(you|your|yours|yourself)\b/i.test(n.text)) return 'yours';
  return mine.some((id) => {
    const rr = network.railroads.get(id);
    return !!rr && (n.text.includes(`${rr.short} `) || n.text.includes(`${rr.short}'`) || n.text.includes(`${rr.short}.`) || n.text.includes(rr.name));
  }) ? 'yours' : 'others';
}

export function shown(n: RailNews, prefs: GazettePrefs, game: RailGameState, network: Network): boolean {
  return !prefs.hide[sideOf(n, game, network)].includes(n.kind);
}

/** The first item coming in on this day that the options say to stop the clock for, or null. */
export function pauseFor(news: RailNews[], day: number, prefs: GazettePrefs, game: RailGameState, network: Network): RailNews | null {
  if (!prefs.pause.length) return null;
  return news.find((n) => arrivalDay(n, game) === day && prefs.pause.includes(n.kind) && shown(n, prefs, game, network)) ?? null;
}

/** Give a day to anything that happened just now, at your desk. */
export function stampToday(g: RailGameState, day: number): RailGameState {
  if (g.news.every((n) => n.day)) return g;
  return { ...g, news: g.news.map((n) => (n.day ? n : { ...n, day })) };
}

/** The month's news that has come in by this day. */
export function arrived(news: RailNews[], day: number, month?: { year: number; month: number }): RailNews[] {
  if (month) return arrivedNews(news, { ...month, day });
  return news.filter((n) => (n.day ?? 1) <= day);
}

const toggle = <T,>(list: T[], item: T, on: boolean): T[] => (on ? [...new Set([...list, item])] : list.filter((x) => x !== item));

/** Which kinds of news are shown, about you and about others, and which stop the clock. */
export function GazetteKinds({ prefs, setPrefs }: { prefs: GazettePrefs; setPrefs: (p: GazettePrefs) => void }) {
  const setHide = (side: Side, k: Kind, show: boolean) => setPrefs({ ...prefs, hide: { ...prefs.hide, [side]: toggle(prefs.hide[side], k, !show) } });
  return (
        <table className="gazette-kinds">
          <thead>
            <tr><th scope="col">News</th><th scope="col">Yours</th><th scope="col">Others'</th><th scope="col" data-tip="Stop the clock when this kind of news comes in">Pause</th></tr>
          </thead>
          <tbody>
            {KINDS.map((k) => (
              <tr key={k}>
                <th scope="row">{NEWS_LABEL[k]}</th>
                <td><input type="checkbox" aria-label={`Show ${NEWS_LABEL[k]} about you`} checked={!prefs.hide.yours.includes(k)} onChange={(e) => setHide('yours', k, e.target.checked)} /></td>
                <td><input type="checkbox" aria-label={`Show ${NEWS_LABEL[k]} about others`} checked={!prefs.hide.others.includes(k)} onChange={(e) => setHide('others', k, e.target.checked)} /></td>
                <td className="pause-col"><input type="checkbox" aria-label={`Pause the game for ${NEWS_LABEL[k]}`} checked={prefs.pause.includes(k)} onChange={(e) => setPrefs({ ...prefs, pause: toggle(prefs.pause, k, e.target.checked) })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
  );
}

export function GazetteOptions({ prefs, setPrefs, bubble, setBubble }: {
  prefs: GazettePrefs; setPrefs: (p: GazettePrefs) => void; bubble: boolean; setBubble: (on: boolean) => void;
}) {
  return (
    <details className="alert-menu gazette-options">
      <summary>Options</summary>
      <div className="alert-pop gazette-pop">
        <GazetteKinds prefs={prefs} setPrefs={setPrefs} />
        <label className="check">
          <input type="checkbox" checked={bubble} onChange={(e) => setBubble(e.target.checked)} />
          A red bubble on the Gazette tab when news comes in
        </label>
      </div>
    </details>
  );
}

/** The Gazette's two pages: the news, and how the barons stand. */
export function Gazette(props: { game: RailGameState; network: Network; day: number; prefs: GazettePrefs; setPrefs: (p: GazettePrefs) => void; onSelect?: (s: Selection) => void }) {
  const [page, setPage] = useState<'news' | 'barons'>('news');
  return (
    <>
      <div className="segmented gazette-tabs" role="tablist" aria-label="Gazette pages">
        <button role="tab" aria-selected={page === 'news'} className={page === 'news' ? 'active' : ''} onClick={() => setPage('news')}>The news</button>
        <button role="tab" aria-selected={page === 'barons'} className={page === 'barons' ? 'active' : ''} onClick={() => setPage('barons')}>The barons</button>
      </div>
      {page === 'news' ? <NewsLog {...props} /> : <BaronsPage game={props.game} network={props.network} onSelect={props.onSelect} />}
    </>
  );
}

/** A fortune as the papers guess it: two figures and no more. */
export function estimate(n: number): number {
  if (n <= 0) return 0;
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / unit) * unit;
}

/** Everyone in the game by fortune, with what each runs and what he is about. */
function BaronsPage({ game, network, onSelect }: { game: RailGameState; network: Network; onSelect?: (s: Selection) => void }) {
  const list = standings(game);
  const top = Math.max(1, ...list.map((s) => s.worth));
  const goals = [...gatewayGoals(game), ...southGoals(game), ...germanGoals(game), ...japanGoals(game), ...warGoals(game), ...interestGoals(game)];
  const nextReview = STRATEGIC_DAYS.find(day => day > game.clock.day);
  const coming = network.scenario.barons.filter((b) => b.id !== game.playingAs && !b.firm && !b.debut && b.arrives && game.year < b.arrives);
  return (
    <section className="panel barons-page">
      <div className="panel-head"><h2>The Barons<Help topic="barons" /></h2></div>
      {!game.finished && <p className="quiet small" data-tip="Rival share purchases and defensive buying are reviewed on the 8th, 15th, 22nd and 28th. Rates, dividends, meetings and other monthly business retain their usual schedules.">
        {nextReview ? `Rivals next go to market on ${MONTH_NAMES[game.month - 1]} ${nextReview}.` : 'Rivals have done their buying for this month.'}
      </p>}
      <table className="standings">
        <thead><tr><th scope="col">#</th><th scope="col">Name</th><th scope="col" className="num">Worth</th><th scope="col" className="num">Roads</th><th scope="col" className="num">Miles</th></tr></thead>
        <tbody>
          {list.map((s, i) => {
            const doing = s.player || s.gone ? [] : baronActivity(game, s.id);
            const color = s.player ? playerColor() : baronColor(network, s.id);
            return (
              <tr key={s.id} className={s.player ? 'you' : s.gone ? 'gone' : ''}>
                <td>{i + 1}</td>
                <td>
                  {s.player ? <strong>{s.name} (you)</strong> : <button className="link" onClick={() => onSelect?.({ kind: 'baron', id: s.id })}>{s.name}</button>}
                  {s.gone && <span className="quiet small"> · gone from the Street</span>}
                  <span className="worth-bar" style={{ width: `${Math.max(2, (100 * Math.max(0, s.worth)) / top)}%`, background: color }} />
                  {doing.length > 0 && <span className="doing quiet small">{doing.join('. ')}.</span>}
                </td>
                <td className="num">{s.player ? formatDollarsCompact(s.worth) : `about ${formatDollarsCompact(estimate(s.worth))}`}</td>
                <td className="num">{s.roads}</td>
                <td className="num">{s.miles.toLocaleString('en-US')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!game.finished && <RivalTiles game={game} network={network} onSelect={onSelect} />}
      {coming.length > 0 && <p className="quiet small">Not yet on the Street are {coming.map((b) => `${b.name} (${b.arrives})`).join(', ')}.</p>}
      {goals.length > 0 && (
        <>
          <h3 data-tip={inNation(game.scenarioId, 'Besides your fortune, two ways to win the Gateway to Chicago, and they pull opposite ways. Build a trunk line of your own, or sell the link everyone needs at the top of the bidding.', '', 'Besides your fortune, three ways to win, and they pull apart. Build a road across the kingdom, sell to the state at the top, or beat it.', '')}>Goals</h3>
          <dl className="exploits">
            {goals.map((g) => <div key={g.label} data-tip={g.tip}><dt>{g.label}</dt><dd>{g.value}</dd></div>)}
          </dl>
        </>
      )}
    </section>
  );
}

/** The window a click on a news item opens: how that kind of news is shown, and whether it stops the clock. */
function NewsItemWindow({ item, side, prefs, setPrefs, network, onClose }: {
  item: RailNews; side: Side; prefs: GazettePrefs; setPrefs: (p: GazettePrefs) => void; network: Network; onClose: () => void;
}) {
  const k = item.kind;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  const setHide = (s: Side, show: boolean) => setPrefs({ ...prefs, hide: { ...prefs.hide, [s]: toggle(prefs.hide[s], k, !show) } });
  return (
    <div className="news-window" role="dialog" aria-label={`${NEWS_LABEL[k]} news`}>
      <div className="news-window-head">
        <strong>{NEWS_LABEL[k]}</strong>
        <button type="button" className="link" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <p className="small news-window-text"><RoadText text={item.text} network={network} /></p>
      <p className="quiet small">This is {side === 'yours' ? 'news of your own affairs' : "news of everyone else's affairs"}. For every item under {NEWS_LABEL[k]}:</p>
      <label className="check"><input type="checkbox" checked={!prefs.hide.yours.includes(k)} onChange={(e) => setHide('yours', e.target.checked)} /> Show it about you</label>
      <label className="check"><input type="checkbox" checked={!prefs.hide.others.includes(k)} onChange={(e) => setHide('others', e.target.checked)} /> Show it about others</label>
      <label className="check"><input type="checkbox" checked={prefs.pause.includes(k)} onChange={(e) => setPrefs({ ...prefs, pause: toggle(prefs.pause, k, e.target.checked) })} /> Pause the game when it comes in</label>
      {prefs.hide[side].includes(k) && <p className="quiet small">Items like this one will leave the log once you close this.</p>}
    </div>
  );
}

/** The log: this month so far, then the months before it. */
/** How long a fresh item keeps its arrival class: longer than its slide and fade in the stylesheet. */
const NEWS_IN_MS = 5000;

function NewsLog({ game, network, day, prefs, setPrefs, onSelect }: { game: RailGameState; network: Network; day: number; prefs: GazettePrefs; setPrefs: (p: GazettePrefs) => void; onSelect?: (s: Selection) => void }) {
  const [side, setSide] = useState<'all' | Side>('all');
  const [paper, setPaperState] = useState<Paper>(loadPaper);
  const setPaper = (p: Paper) => {
    setPaperState(p);
    try {
      localStorage.setItem(PAPER_KEY, p);
    } catch {
      // Only a convenience.
    }
  };
  const thePaper = PAPERS.find((x) => x.id === paper)!;
  // The item whose window is open. Its own kind stays in the log while the window is open, so unticking a box does not pull it away.
  const [open, setOpen] = useState<RailNews | null>(null);
  const keep = (n: RailNews) => (n === open || (shown(n, prefs, game, network) && inPaper(paper, n))) && (side === 'all' || sideOf(n, game, network) === side);
  const terminal = game.finished ? game.archive.find(a => a.year === game.year && a.month === game.month) : undefined;
  const months = [
    { year: game.year, month: game.month, items: [...(terminal?.items ?? []), ...(game.finished ? game.news : arrived(game.news, day, game))].filter(keep), now: true },
    ...game.archive.filter(a => a !== terminal).map((a) => ({ ...a, items: a.items.filter(keep), now: false })),
  ];
  const hidden = Object.values(prefs.hide).some((l) => l.length > 0);
  // When each of this month's items first came in while the paper was open. What was there when it opened has no time and
  // simply stands; what comes in after slides the list down slowly and fades in.
  const seenAt = useRef<Map<string, number> | null>(null);
  const keyOf = (n: RailNews) => n.id ?? `${game.year}-${game.month}-${game.news.indexOf(n)}`;
  const now = Date.now();
  const nowItems = game.finished ? game.news : arrived(game.news, day, game);
  if (!seenAt.current) seenAt.current = new Map(nowItems.map((n) => [keyOf(n), 0]));
  for (const n of nowItems) if (!seenAt.current.has(keyOf(n))) seenAt.current.set(keyOf(n), now);
  const isNew = (n: RailNews) => now - (seenAt.current!.get(keyOf(n)) ?? 0) < NEWS_IN_MS;
  return (
    <section className="panel news gazette-log">
      <nav className="paper-stand" aria-label="Papers">
        {PAPERS.map((p) => (
          <button key={p.id} type="button" aria-pressed={paper === p.id} className={paper === p.id ? 'active' : ''} data-tip={p.tip} onClick={() => setPaper(p.id)}>
            {inNation(game.scenarioId, p.name, p.mania, p.german, p.japanese)}
          </button>
        ))}
      </nav>
      <div className="panel-head">
        <h2>{inNation(game.scenarioId, thePaper.name, thePaper.mania, thePaper.german, thePaper.japanese)}<Help topic="gazette" /></h2>
        <SideFilter side={side} setSide={setSide} />
      </div>
      {hidden && <p className="quiet small">Some kinds of news are left out. Change that under Options.</p>}
      {months.map((m, mi) => {
        const list = m.items.length === 0 ? (
          <p className="quiet small">{m.now ? 'Nothing over the wire yet.' : hidden ? 'Nothing you asked to see.' : 'Quiet on the lines.'}</p>
        ) : (
          <ol className="news-list log">
            {[...m.items].reverse().map((n, i) => (
              <li key={m.now ? (n.id ?? `${keyOf(n)}:${i}`) : (n.id ?? i)} className={`news-item clickable ${n.kind} ${sideOf(n, game, network)}${n === open ? ' open' : ''}${m.now && isNew(n) ? ' news-new' : ''}`} title="Click for how this kind of news is shown"
                onClick={(e) => { if ((e.target as HTMLElement).closest('button, a')) return; setOpen(n === open ? null : n); }}>
                <div className="news-body">
                  <span className="news-kind">
                    <KindMark kind={n.kind} />
                    {n.day ? <time title={n.occurred && n.arrival ? `Occurred ${n.occurred.day} ${MONTH_NAMES[n.occurred.month - 1]} ${n.occurred.year}, reported ${n.arrival.day} ${MONTH_NAMES[n.arrival.month - 1]} ${n.arrival.year}` : undefined}>{n.day} {MONTH_NAMES[m.month - 1]!.slice(0, 3)}</time> : null}
                  </span>
                  <span className="news-text"><RoadText text={n.text} network={network} onSelect={onSelect} /></span>
                </div>
              </li>
            ))}
          </ol>
        );
        const deals = paper === 'economic' ? (game.ledger ?? []).filter((d) => d.year === m.year && d.month === m.month) : [];
        const record = deals.length > 0 && <DealRecord deals={deals} network={network} onSelect={onSelect} />;
        const key = `${m.year}-${m.month}`;
        // This month and last are open; the older ones fold to a line each, with a count.
        return mi < 2 ? (
          <div key={key} className="gazette-month">
            <h3>{formatDate(m.year, m.month)}{m.now && !game.finished ? ', So Far' : ''}</h3>
            {list}
            {record}
          </div>
        ) : (
          <details key={key} className="gazette-month folded">
            <summary><span className="month-name">{formatDate(m.year, m.month)}</span> <span className="quiet small">{m.items.length ? `${m.items.length} ${m.items.length === 1 ? 'item' : 'items'}` : 'quiet'}{deals.length ? `, ${deals.length} ${deals.length === 1 ? 'deal' : 'deals'} of yours` : ''}</span></summary>
            {list}
            {record}
          </details>
        );
      })}
      {open && <NewsItemWindow item={open} side={sideOf(open, game, network)} prefs={prefs} setPrefs={setPrefs} network={network} onClose={() => setOpen(null)} />}
    </section>
  );
}

/** Every item of the report's months, newest first, laid out as the Gazette lays them: the papers across the top and every item showing. */
export function PeriodGazette({ game, network, months, prefs, onSelect }: {
  game: RailGameState; network: Network; months: { year: number; month: number; items: RailNews[] }[]; prefs: GazettePrefs; setPrefs?: (p: GazettePrefs) => void; onSelect?: (s: Selection) => void;
}) {
  const [side, setSide] = useState<'all' | Side>('all');
  const [paper, setPaper] = useState<Paper>(loadPaper);
  const keep = (n: RailNews) => shown(n, prefs, game, network) && inPaper(paper, n) && (side === 'all' || sideOf(n, game, network) === side);
  const hidden = Object.values(prefs.hide).some((l) => l.length > 0);
  return (
    <section className="period-gazette gazette-log">
      <nav className="paper-stand" aria-label="Papers">
        {PAPERS.map((p) => (
          <button key={p.id} type="button" aria-pressed={paper === p.id} className={paper === p.id ? 'active' : ''} data-tip={p.tip} onClick={() => setPaper(p.id)}>
            {inNation(game.scenarioId, p.name, p.mania, p.german, p.japanese)}
          </button>
        ))}
      </nav>
      <div className="period-gazette-bar">
        <SideFilter side={side} setSide={setSide} />
        {hidden && <span className="quiet small" data-tip="Change which kinds of news show under Options.">Some kinds left out</span>}
      </div>
      {months.map((m) => {
        const items = m.items.filter(keep);
        const deals = paper === 'economic' ? (game.ledger ?? []).filter((d) => d.year === m.year && d.month === m.month) : [];
        return (
          <div key={`${m.year}-${m.month}`} className="gazette-month">
            <h4>{formatDate(m.year, m.month)}</h4>
            {items.length === 0 ? <p className="quiet small">{hidden || side !== 'all' ? 'Nothing you asked to see.' : 'Quiet on the lines.'}</p> : (
              <ol className="news-list log">
                {[...items].reverse().map((n, i) => (
                  <li key={n.id ?? i} className={`news-item ${n.kind} ${sideOf(n, game, network)}`}>
                    <span className="news-kind">
                      <KindMark kind={n.kind} />
                      {n.day ? <time title={n.occurred && n.arrival ? `Occurred ${n.occurred.day} ${MONTH_NAMES[n.occurred.month - 1]} ${n.occurred.year}, reported ${n.arrival.day} ${MONTH_NAMES[n.arrival.month - 1]} ${n.arrival.year}` : undefined}>{n.occurred?.day ?? n.day} {MONTH_NAMES[m.month - 1]!.slice(0, 3)}</time> : null}
                    </span>
                    <span className="news-text"><RoadText text={n.text} network={network} onSelect={onSelect} /></span>
                  </li>
                ))}
              </ol>
            )}
            {deals.length > 0 && <DealRecord deals={deals} network={network} onSelect={onSelect} />}
          </div>
        );
      })}
    </section>
  );
}

/** One of your trades, in a line. */
export function dealWords(d: Deal, network: Network): { what: string; name: string; road?: string } {
  if (d.pool) return { what: d.side === 'buy' ? 'Put a stake into' : 'Paid out of', name: d.pool };
  const road = d.firm ? undefined : network.railroads.get(d.id);
  const inst = road || d.firm ? undefined : instrument(d.id);
  const name = d.firm ?? road?.short ?? inst?.short ?? d.id;
  const qty = d.qty.toLocaleString('en-US');
  const units = road || d.firm ? (d.qty === 1 ? 'share' : 'shares') : inst ? `lot${d.qty === 1 ? '' : 's'}` : '';
  const verb = d.short ? (d.side === 'sell' ? 'Sold short' : 'Bought back') : d.side === 'buy' ? 'Bought' : 'Sold';
  return { what: `${verb} ${qty} ${units} of`, name, road: road ? d.id : undefined };
}

/** Your own trades in a month, as the Economic Times prints them under the news. */
function DealRecord({ deals, network, onSelect }: { deals: Deal[]; network: Network; onSelect?: (s: Selection) => void }) {
  const bought = deals.filter((d) => d.side === 'buy').reduce((s, d) => s + d.amount, 0);
  const sold = deals.filter((d) => d.side === 'sell').reduce((s, d) => s + d.amount, 0);
  return (
    <div className="deal-record">
      <h4>Your Dealings <span className="quiet small">bought {formatDollarsCompact(bought)} · sold {formatDollarsCompact(sold)}</span></h4>
      <ul className="plain small">
        {[...deals].reverse().map((d, i) => {
          const w = dealWords(d, network);
          return (
            <li key={i} className={d.side}>
              {w.what} {w.road && onSelect ? <button className="link road-link" onClick={() => onSelect({ kind: 'railroad', id: w.road! })}>{w.name}</button> : <strong>{w.name}</strong>}
              {d.margin ? ' on margin' : ''}, <span className="num">{formatDollarsCompact(d.amount)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
