import { inCoin } from '../../sim/rail/money';
import { inNation, eraOf } from '../../sim/rail/era';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { controllerName, PLAYER } from '../../sim/rail/control';
import { callRate } from '../../sim/rail/margin';
import { grainWord, moneyWord, PANIC_STRAIN, strain } from '../../sim/rail/cycle';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, navigationOpen, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import { formatDate } from '../format';
import { urgentNews } from './Clock';
import { arrived, NEWS_LABEL, sideOf } from './Gazette';
import { roadsIn, RoadText } from './RoadText';
import type { Selection } from './selection';

// The tape across the top of the screen. One item at a time slides in from
// the right, stops long enough to be read, and slides out. News comes first,
// the day it arrives; between times the tape runs share prices and the state
// of the money market. What goes on it is the player's choice.

export type TickerTopic = 'yours' | 'big' | 'barons' | 'politics' | 'money' | 'building' | 'personal' | 'held' | 'quotes' | 'market';

export const TICKER_TOPICS: { id: TickerTopic; label: string; group: 'News' | 'Prices' }[] = [
  { id: 'yours', label: 'Your own roads and affairs', group: 'News' },
  { id: 'big', label: 'Panics, strikes, wrecks and scandals', group: 'News' },
  { id: 'barons', label: 'The other barons and the boardrooms', group: 'News' },
  { id: 'politics', get label() { return inNation(eraOf(), 'Legislatures and Congress', 'Parliament and its committees', 'The governments and the chambers', 'The ministries and the prefectures'); }, group: 'News' },
  { id: 'money', label: 'Dividends, bonds and bankers', group: 'News' },
  { id: 'building', label: 'Lines opened and works finished', group: 'News' },
  { id: 'personal', label: 'Your private life', group: 'News' },
  { id: 'held', label: 'Prices of shares you hold', group: 'Prices' },
  { id: 'quotes', label: 'Prices of every listed road', group: 'Prices' },
  { id: 'market', label: 'Call money, trade and shares', group: 'Prices' },
];

export interface TickerPrefs {
  on: boolean;
  topics: TickerTopic[];
  /** Colours of the tape and its lettering; the usual ink and paper when missing. */
  bg?: string;
  fg?: string;
  /** How fast the tape runs: 1 as usual, 0.5 or 0.25 slower. */
  speed?: number;
  /** How long an item rests at the left edge: 1 as usual (3 to 8 seconds), or 2 or 4 times as long. */
  hold?: number;
}

export const TICKER_SPEEDS: { value: number; label: string }[] = [
  { value: 1, label: 'Usual' },
  { value: 0.5, label: 'Slower' },
  { value: 0.25, label: 'Slowest' },
];
/** Seconds an item rests at the left edge at the shortest setting: from HOLD_MIN for a short item to HOLD_MAX for a long one. */
const HOLD_MIN = 3;
const HOLD_MAX = 8;
const holdSeconds = (text: string) => Math.min(HOLD_MAX, HOLD_MIN + (text.length / 14) * 0.31);
/** What each setting gives, from the shortest news to the longest. */
const restRange = (by: number) => `${HOLD_MIN * by}–${HOLD_MAX * by} sec`;
export const TICKER_HOLDS: { value: number; label: string }[] = [1, 2, 4].map((value) => ({ value, label: restRange(value) }));

/** Ready-made colours for the tape. */
export const TICKER_COLORS: { label: string; bg: string; fg: string }[] = [
  { label: 'Ink', bg: '#241c14', fg: '#f3ead8' },
  { label: 'Ticker paper', bg: '#f6f0df', fg: '#241c14' },
  { label: 'Green baize', bg: '#1f3d2b', fg: '#f1e7c6' },
  { label: 'Oxblood', bg: '#5a1616', fg: '#f6e3c8' },
  { label: 'Slate', bg: '#27323a', fg: '#e6edf0' },
  { label: 'Gaslight', bg: '#14110c', fg: '#f2c94c' },
];

const HEX = /^#[0-9a-f]{6}$/i;

const KEY = 'international-finance:rail:ticker';
const DEFAULT: TickerPrefs = { on: true, topics: ['yours', 'big', 'barons', 'personal', 'held', 'market'] };

function load(): TickerPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<TickerPrefs> | null;
    if (!p) return DEFAULT;
    return { on: p.on !== false, topics: (p.topics ?? DEFAULT.topics).filter((t) => TICKER_TOPICS.some((x) => x.id === t)), ...(p.bg && HEX.test(p.bg) ? { bg: p.bg } : {}), ...(p.fg && HEX.test(p.fg) ? { fg: p.fg } : {}), ...(TICKER_SPEEDS.some((x) => x.value === p.speed) ? { speed: p.speed } : {}), ...(TICKER_HOLDS.some((x) => x.value === p.hold) ? { hold: p.hold } : {}) };
  } catch {
    return DEFAULT;
  }
}

export function useTickerPrefs() {
  const [prefs, setState] = useState(load);
  const set = (p: TickerPrefs) => {
    setState(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      // Only a convenience.
    }
  };
  return [prefs, set] as const;
}

/** Which topic a piece of news goes out under, or null if it is too small for the tape. */
export function topicOf(n: RailNews, game: RailGameState, network: Network): TickerTopic | null {
  if (n.kind === 'personal') return 'personal';
  if (n.kind === 'season' || n.kind === 'report') return null;
  if (sideOf(n, game, network) === 'yours') return 'yours';
  if (n.kind === 'event' || n.kind === 'scandal' || (n.kind !== 'building' && n.kind !== 'control' && n.kind !== 'rivals' && urgentNews([n]))) return 'big';
  if (n.kind === 'rivals' || n.kind === 'control' || n.kind === 'pool') return 'barons';
  if (n.kind === 'politics') return 'politics';
  if (n.kind === 'dividend' || n.kind === 'finance' || n.kind === 'market') return 'money';
  if (n.kind === 'building') return /opens|finishes|second track/i.test(n.text) ? 'building' : null;
  return null;
}

/** A price as the tape prints it, in eighths. */
export function eighths(sum: number): string {
  const price = inCoin(sum);
  const whole = Math.floor(price + 1e-9);
  const e = Math.round((price - whole) * 8);
  if (e === 8) return String(whole + 1);
  const frac = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][e]!;
  return whole === 0 && frac ? frac : `${whole}${frac}`;
}

interface Item {
  key: string;
  label: string;
  text: string;
  tone?: 'up' | 'down' | 'hot';
  /** The news it came from, for the window a click opens. */
  news?: RailNews;
  /** Roads it quotes, for a line of prices. */
  roads?: string[];
}

function quoteItems(game: RailGameState, network: Network, topics: TickerTopic[]): Item[] {
  const all = topics.includes('quotes');
  if (!all && !topics.includes('held')) return [];
  const rows = Object.entries(game.companies)
    .filter(([id]) => network.railroads.has(id) && (all || (game.holdings[id] ?? 0) > 0 || game.companies[id]!.controller === PLAYER))
    .map(([id, c]) => {
      const before = c.priceHistory.at(-2) ?? c.price;
      const move = c.price - before;
      const sign = Math.abs(move) < 0.0625 ? 'unch.' : `${move > 0 ? '+' : '−'}${eighths(Math.abs(move))}`;
      return { id, move, text: `${network.railroads.get(id)!.short} ${eighths(c.price)} ${sign}` };
    })
    .sort((a, b) => Math.abs(b.move) - Math.abs(a.move));
  const out: Item[] = [];
  for (let i = 0; i < rows.length && out.length < 6; i += 4) {
    const lot = rows.slice(i, i + 4);
    const net = lot.reduce((s, r) => s + r.move, 0);
    out.push({ key: `q${i}`, label: 'The Stock Exchange', text: lot.map((r) => r.text).join('   ·   '), tone: net > 0.1 ? 'up' : net < -0.1 ? 'down' : undefined, roads: lot.map((r) => r.id) });
  }
  return out;
}

function marketItems(game: RailGameState, topics: TickerTopic[]): Item[] {
  if (!topics.includes('market')) return [];
  const trade = game.economy > 1.05 ? 'brisk' : game.economy < 0.85 ? 'very dull' : game.economy < 0.95 ? 'dull' : 'steady';
  const mood = game.market > 1.08 ? 'buoyant' : game.market < 0.85 ? 'panicky' : game.market < 0.95 ? 'weak' : 'steady';
  return [{
    key: 'm', label: 'The Money Market',
    text: `Call money ${Math.round(callRate(game) * 100)} percent${game.creditCrunch > 0 ? ', and scarce at that' : `, ${moneyWord(game).toLowerCase()}`}   ·   Trade ${trade}   ·   Grain ${grainWord(game).toLowerCase()}   ·   Shares ${mood}`,
    tone: game.creditCrunch > 0 || strain(game) >= PANIC_STRAIN ? 'hot' : undefined,
  }];
}

/** Pixels a second the tape runs at the usual speed: the fastest setting. */
const TAPE_SPEED = 288;
/** Pixels a second at most while the rest of an item too long for the window comes past, so it can be read. */
const READ_SPEED = 90;
/** Seconds after one item is all on the tape that the next comes on behind it. */
const FOLLOW_SECONDS = 1.25;

/** An item on the tape, at its place along the strip. */
interface OnTape {
  item: Item;
  id: number;
  left: number;
  width: number;
  /** Whether it has had its rest at the left edge. */
  rested: boolean;
}

export function Ticker({ game, network, day, prefs, setPrefs, onSelect }: { game: RailGameState; network: Network; day: number; prefs: TickerPrefs; setPrefs: (p: TickerPrefs) => void; onSelect?: (s: Selection) => void }) {
  const turn = game.worthHistory.length;
  const news = useMemo(() => {
    const out: Item[] = [];
    (game.finished ? game.news : arrived(game.news, day)).forEach((n, i) => {
      const topic = topicOf(n, game, network);
      if (!topic || !prefs.topics.includes(topic)) return;
      out.push({ key: `n${turn}-${i}`, label: NEWS_LABEL[n.kind], text: n.text, tone: n.kind === 'scandal' || n.kind === 'event' ? 'hot' : undefined, news: n });
    });
    return out;
  }, [game.news, day, prefs.topics, turn]);
  const filler = useMemo(() => [...quoteItems(game, network, prefs.topics), ...marketItems(game, prefs.topics)], [game.companies, game.holdings, game.scenarioId, prefs.topics, turn]);

  // News is run once, in the order it came; the prices fill the gaps.
  const told = useRef(new Set<string>());
  const round = useRef(0);
  const nextItem = (): Item | null => {
    const fresh = news.find((n) => !told.current.has(n.key));
    if (fresh) told.current.add(fresh.key);
    return fresh ?? (filler.length ? filler[round.current++ % filler.length]! : null);
  };
  const source = useRef(nextItem);
  source.current = nextItem;
  useEffect(() => {
    if (told.current.size > 400) told.current = new Set(news.map((n) => n.key));
  }, [news]);

  // The tape is one strip moving left. Items ride along it a few seconds apart; the strip stops
  // while each item rests at the left edge, and creeps while the end of a long one comes past.
  const win = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [onTape, setOnTape] = useState<OnTape[]>([]);
  const tape = useRef<OnTape[]>([]);
  tape.current = onTape;
  const offset = useRef(0);
  const restUntil = useRef(0);
  const nextId = useRef(0);
  const [shown, setShown] = useState<Item | null>(null);
  const paused = useRef(false);
  paused.current = !!shown || !prefs.on;
  const speed = TAPE_SPEED * (prefs.speed ?? 1);
  const holdBy = prefs.hold ?? 1;
  const settings = useRef({ speed, holdBy });
  settings.current = { speed, holdBy };

  // Each new item's width, once drawn.
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el) return;
    let changed = false;
    const next = tape.current.map((t) => {
      const node = el.querySelector<HTMLElement>(`[data-tape="${t.id}"]`);
      const w = node?.offsetWidth ?? 0;
      if (w && w !== t.width) { changed = true; return { ...t, width: w }; }
      return t;
    });
    if (changed) setOnTape(next);
  }, [onTape]);

  useEffect(() => {
    if (!prefs.on) { setOnTape([]); offset.current = 0; return; }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const w = win.current?.clientWidth ?? 0;
      const { speed: v, holdBy: h } = settings.current;
      const items = tape.current;
      if (w && !paused.current && now >= restUntil.current && items.every((t) => t.width > 0)) {
        const x = (t: OnTape) => t.left + offset.current;
        // An item reaching the left edge stops the tape for its rest.
        const due = items.find((t) => !t.rested && x(t) <= 0);
        if (due) {
          offset.current = -due.left;
          restUntil.current = now + holdSeconds(due.item.text) * h * 1000;
          setOnTape(items.map((t) => (t === due ? { ...t, rested: true } : t)));
        } else {
          // The end of a long item comes past at reading pace.
          const long = items.some((t) => t.rested && x(t) <= 0 && x(t) + t.width > w);
          const step = (reduced ? v * 4 : long ? Math.min(v, READ_SPEED) : v) * dt;
          // Never carry an item past the edge without its rest.
          const ahead = items.filter((t) => !t.rested).map((t) => x(t));
          offset.current -= ahead.length ? Math.min(step, Math.max(0, Math.min(...ahead))) : step;
          const gone = items.filter((t) => x(t) + t.width < -40);
          const lastOne = items.at(-1);
          const gap = Math.max(80, v * FOLLOW_SECONDS);
          let next = gone.length ? items.filter((t) => !gone.includes(t)) : items;
          // The next item comes on once the last is all on the tape and a little way behind it.
          if (!lastOne || x(lastOne) + lastOne.width + gap <= w + 20) {
            const it = source.current();
            if (it) {
              const left = lastOne ? Math.max(lastOne.left + lastOne.width + gap, w + 20 - offset.current) : w + 20 - offset.current;
              next = [...next, { item: it, id: nextId.current++, left, width: 0, rested: false }];
            }
          }
          if (next !== items) setOnTape(next);
        }
        if (strip.current) strip.current.style.transform = `translateX(${offset.current}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [prefs.on]);

  const [open, setOpen] = useState(false);
  const toggle = (t: TickerTopic, on: boolean) => setPrefs({ ...prefs, topics: on ? [...new Set([...prefs.topics, t])] : prefs.topics.filter((x) => x !== t) });
  return (
    <div className={`ticker${prefs.on ? '' : ' off'}`} role="region" aria-label="Ticker" style={{ ...(prefs.bg ? { '--ticker-bg': prefs.bg } : {}), ...(prefs.fg ? { '--ticker-fg': prefs.fg } : {}) } as CSSProperties}>
      <div className="ticker-window" ref={win}>
        {prefs.on && (
          <div className="ticker-strip" ref={strip}>
            {onTape.map((t) => (
              <p key={t.id} data-tape={t.id} className={`ticker-item${t.item.tone ? ` ${t.item.tone}` : ''}${shown?.key === t.item.key ? ' held' : ''}`} style={{ left: `${t.left}px` }} data-tip="Click for more"
                onClick={(e) => { if ((e.target as HTMLElement).closest('button, a')) return; setShown(shown?.key === t.item.key ? null : t.item); }}>
                <span className="ticker-label">{t.item.label}</span>
                <span className="ticker-text"><RoadText text={t.item.text} network={network} onSelect={onSelect} /></span>
              </p>
            ))}
          </div>
        )}
        {prefs.on && onTape.length === 0 && <p className="ticker-idle">Nothing over the wire.</p>}
      </div>
      {shown && <TickerWindow item={shown} game={game} network={network} onSelect={onSelect} onClose={() => setShown(null)} />}
      <button type="button" className="ticker-gear" aria-expanded={open} aria-label="Choose what the ticker shows" data-tip="Choose what the tape shows" onClick={() => setOpen(!open)}>☰</button>
      {open && (
        <div className="ticker-pop" role="dialog" aria-label="Ticker options">
          <label className="check"><input type="checkbox" checked={prefs.on} onChange={(e) => setPrefs({ ...prefs, on: e.target.checked })} /> Run the tape</label>
          {(['News', 'Prices'] as const).map((g) => (
            <fieldset key={g} disabled={!prefs.on}>
              <legend>{g}</legend>
              {TICKER_TOPICS.filter((t) => t.group === g).map((t) => (
                <label key={t.id} className="check"><input type="checkbox" checked={prefs.topics.includes(t.id)} onChange={(e) => toggle(t.id, e.target.checked)} /> {t.label}</label>
              ))}
            </fieldset>
          ))}
          <fieldset disabled={!prefs.on}>
            <legend>Pace</legend>
            <div className="ticker-pace"><span>Speed</span>
              <div className="segmented" role="radiogroup" aria-label="Speed of the tape">
                {TICKER_SPEEDS.map((x) => <button key={x.value} type="button" role="radio" aria-checked={(prefs.speed ?? 1) === x.value} className={(prefs.speed ?? 1) === x.value ? 'active' : ''} onClick={() => setPrefs({ ...prefs, speed: x.value })}>{x.label}</button>)}
              </div>
            </div>
            <div className="ticker-pace"><span>Rest at the left</span>
              <div className="segmented" role="radiogroup" aria-label="How long an item rests at the left">
                {TICKER_HOLDS.map((x) => <button key={x.value} type="button" role="radio" aria-checked={(prefs.hold ?? 1) === x.value} className={(prefs.hold ?? 1) === x.value ? 'active' : ''} onClick={() => setPrefs({ ...prefs, hold: x.value })}>{x.label}</button>)}
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>Colors</legend>
            <div className="ticker-swatches" role="group" aria-label="Ready-made colors">
              {TICKER_COLORS.map((c) => (
                <button key={c.label} type="button" className="ticker-swatch" aria-label={c.label} data-tip={c.label} aria-pressed={(prefs.bg ?? TICKER_COLORS[0]!.bg) === c.bg && (prefs.fg ?? TICKER_COLORS[0]!.fg) === c.fg}
                  style={{ background: c.bg, color: c.fg }} onClick={() => setPrefs({ ...prefs, bg: c.bg, fg: c.fg })}>Aa</button>
              ))}
            </div>
            <label className="ticker-color">Background <input type="color" value={prefs.bg ?? TICKER_COLORS[0]!.bg} onChange={(e) => setPrefs({ ...prefs, bg: e.target.value })} /></label>
            <label className="ticker-color">Lettering <input type="color" value={prefs.fg ?? TICKER_COLORS[0]!.fg} onChange={(e) => setPrefs({ ...prefs, fg: e.target.value })} /></label>
          </fieldset>
          <button type="button" className="link small" onClick={() => setOpen(false)}>Done</button>
        </div>
      )}
    </div>
  );
}

/** What a click on the tape opens: the whole item, when it came, and how things stand with each road it names. */
function TickerWindow({ item, game, network, onSelect, onClose }: { item: Item; game: RailGameState; network: Network; onSelect?: (s: Selection) => void; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  const n = item.news;
  const roads = [...new Set(item.roads ?? (n?.railroad ? [n.railroad] : []).concat(roadsIn(item.text, network).map(([, , id]) => id)))]
    .filter((id) => network.railroads.has(id) && game.companies[id]);
  const when = n?.day ? `${n.day} ${MONTH_NAMES[game.month - 1]} ${game.year}` : formatDate(game.year, game.month);
  const topic = n ? topicOf(n, game, network) : item.roads ? 'quotes' : 'market';
  return (
    <div className="news-window ticker-window-pop" role="dialog" aria-label={item.label}>
      <div className="news-window-head">
        <strong>{item.label}</strong>
        <button type="button" className="link" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <p className="quiet small">{when}{topic ? `, on the tape as ${TICKER_TOPICS.find((t) => t.id === topic)?.label.toLowerCase()}` : ''}</p>
      <p className="small news-window-text"><RoadText text={item.text} network={network} onSelect={onSelect} /></p>
      {roads.length > 0 && (
        <table className="ticker-context small">
          <tbody>
            {roads.map((id) => {
              const c = game.companies[id]!;
              const rr = network.railroads.get(id)!;
              const before = c.priceHistory.at(-2) ?? c.price;
              const move = before > 0 ? c.price / before - 1 : 0;
              const mine = game.holdings[id] ?? 0;
              return (
                <tr key={id}>
                  <th scope="row">{onSelect ? <button type="button" className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{rr.short}</button> : rr.short}</th>
                  <td className="num">{eighths(c.price)} <span className={move > 0.005 ? 'up' : move < -0.005 ? 'down' : 'quiet'}>{Math.abs(move) < 0.005 ? 'unch.' : `${move > 0 ? '+' : '−'}${Math.round(Math.abs(move) * 1000) / 10}%`}</span></td>
                  <td>{c.receivership > 0 ? 'in receivership' : `run by ${controllerName(network.scenario, c.controller)}`}</td>
                  <td className="quiet">{mine > 0 ? `you hold ${mine.toLocaleString('en-US')}` : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {!n && !item.roads && (
        <ul className="plain small">
          <li>Call money at {Math.round(callRate(game) * 100)}%, {game.creditCrunch > 0 ? `scarce, and the bond market shut about ${game.creditCrunch} more months` : moneyWord(game).toLowerCase()}.</li>
          <li>Grain trade {grainWord(game).toLowerCase()}; {navigationOpen(game) ? 'boats running on the lakes and canal' : 'the canal and lakes closed by ice'}.</li>
          {strain(game) >= PANIC_STRAIN && <li className="down">The Street is strained to breaking, and a panic could come any week.</li>}
        </ul>
      )}
      <p className="quiet small">The tape waits while this is open.</p>
    </div>
  );
}
