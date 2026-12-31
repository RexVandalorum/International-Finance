import { eraOf, inNation, isGermany, isJapan, isWorldMap, nationOf } from '../../sim/rail/era';
import { localSums } from '../../sim/rail/money';
import { BRITISH_HELP } from './helpBritain';
import { JAPANESE_HELP } from './helpJapan';
import { GERMAN_HELP } from './helpGermany';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { OddsMarks } from './OddsMarks';
import { noteIn, type HelpEntry, type HelpTopic } from './help';

// Small drawn icons for the game's actions, a tooltip that follows any
// element with a data-tip, and the question-mark help pop-ups.

/** Each icon is drawn on a 16 by 16 grid in the current text color. */
const PATHS: Record<string, ReactNode> = {
  labor: <><circle cx="5.5" cy="4.6" r="2" /><path d="M1.8 13.5c0-2.6 1.6-4.4 3.7-4.4s3.7 1.8 3.7 4.4" /><circle cx="11.2" cy="5.6" r="1.7" /><path d="M10.4 9.4c.3-.1.5-.1.8-.1 1.8 0 3.1 1.6 3.1 4.2" /></>,
  buy: <><circle cx="8" cy="8" r="6.2" /><path d="M8 4.8v6.4M4.8 8h6.4" /></>,
  sell: <><circle cx="8" cy="8" r="6.2" /><path d="M4.8 8h6.4" /></>,
  sellAll: <><circle cx="8" cy="8" r="6.2" /><path d="M4.8 6.5h6.4M4.8 9.5h6.4" /></>,
  margin: <><circle cx="8" cy="8" r="6.2" /><path d="M8 4.8v6.4M4.8 8h6.4" /><path d="M2 14L14 2" /></>,
  short: <><circle cx="8" cy="8" r="6.2" /><path d="M8 4.6v6.6M5.3 8.6L8 11.3l2.7-2.7" /></>,
  cover: <><circle cx="8" cy="8" r="6.2" /><path d="M8 11.4V4.8M5.3 7.4L8 4.7l2.7 2.7" /></>,
  coverAll: <><circle cx="8" cy="8" r="6.2" /><path d="M5.3 7.6L8 4.9l2.7 2.7M5.3 10.9L8 8.2l2.7 2.7" /></>,
  order: <><circle cx="8" cy="8" r="6.2" /><path d="M8 4.6V8l2.4 1.7" /></>,
  double: <><path d="M3 1.5v13M7 1.5v13M9 1.5v13M13 1.5v13" /><path d="M2 4h6M2 8h6M2 12h6M8 4h6M8 8h6M8 12h6" strokeWidth="1" /></>,
  steel: <><path d="M4 3h8M4 13h8M8 3v10" strokeWidth="2" /><path d="M5.5 5.5h5M5.5 10.5h5" strokeWidth="1" /></>,
  shovel: <><path d="M2.6 4.6l2-2M3.6 3.6L8.4 8.4" strokeWidth="1.6" /><path d="M7.4 10.2l2.8-2.8 3.6 3.6c.9.9 1.1 2.3.6 3.4-1.1.5-2.5.3-3.4-.6z" fill="currentColor" strokeWidth="1.2" /></>,
  trackCheap: <><path d="M1.5 5.5h13M1.5 10.5h13" /><path d="M4 3.5v9M12 3.5v9" strokeWidth="1" /></>,
  trackStandard: <><path d="M1.5 5.5h13M1.5 10.5h13" /><path d="M3 3.5v9M6.3 3.5v9M9.7 3.5v9M13 3.5v9" strokeWidth="1" /></>,
  trackFirst: <><path d="M1.5 4.5h13M1.5 9.5h13" strokeWidth="1.8" /><path d="M2.5 2.5v9M5.5 2.5v9M8 2.5v9M10.5 2.5v9M13.5 2.5v9" strokeWidth="1" /><path d="M1 13.8h14" strokeWidth="1" strokeDasharray="1 1.4" /></>,
  iron: <><path d="M5.5 3.5h5M5 12.5h6M8 3.5v9" strokeWidth="1.3" /></>,
  works: <><path d="M2 14V7l4 2.5V7l4 2.5V4h4v10z" /><path d="M11.5 4V2" /></>,
  industry: <><path d="M1.5 14.5h13" /><path d="M2.5 14.5V8l3-2v2l3-2v2l3-2v8.5" /><path d="M12.5 14.5V5h1.5v9.5" /><path d="M13 3.2c.6-.9 1.6-1 2-.4" strokeWidth="1" /><path d="M4 11h1.5M7 11h1.5" strokeWidth="1.2" /></>,
  depot: <><path d="M2 7.5L8 3l6 4.5" /><path d="M3.5 6.5v6h9v-6" /><path d="M7 12.5v-3h2v3" /><path d="M1.5 14.5h13" strokeWidth="1" /></>,
  charter: <><path d="M4 2h7l2 2v10H4z" /><path d="M6 6h5M6 8.5h5M6 11h3" strokeWidth="1" /></>,
  bribe: <><path d="M2 4.5h12v8H2z" /><path d="M2 4.5l6 4.5 6-4.5" /></>,
  lobby: <><path d="M2 14h12M3 12h10M2.5 6h11L8 2.5z" /><path d="M4.5 6.5v5M8 6.5v5M11.5 6.5v5" /></>,
  pay: <><circle cx="8" cy="8" r="6.2" /><path d="M10 5.5c-.5-.7-1.2-1-2-1-1.2 0-2 .6-2 1.5 0 2.2 4 1.3 4 3.6 0 .9-.9 1.6-2 1.6-.9 0-1.7-.4-2.1-1.1M8 3.2v1.3M8 11.2v1.6" strokeWidth="1.2" /></>,
  refuse: <><circle cx="8" cy="8" r="6.2" /><path d="M3.6 3.6l8.8 8.8" /></>,
  hire: <><circle cx="6.5" cy="5" r="2.5" /><path d="M1.5 14c0-3 2.2-4.8 5-4.8s5 1.8 5 4.8M13 5v4M11 7h4" /></>,
  fire: <><circle cx="6.5" cy="5" r="2.5" /><path d="M1.5 14c0-3 2.2-4.8 5-4.8s5 1.8 5 4.8M11 7h4" /></>,
  meeting: <><path d="M3 9l5-5 2 2-5 5z" /><path d="M8.5 7.5L14 13M2 14h6" /></>,
  bonds: <><path d="M2 3.5h12v9H2z" /><circle cx="8" cy="8" r="2.2" /><path d="M4 5.5v0M12 10.5v0" strokeWidth="2" /></>,
  stock: <><path d="M4.5 2h9v9.5h-9z" /><path d="M2.5 4.5V14h9" /><path d="M6.5 5h5M6.5 7h5M6.5 9h3" strokeWidth="1" /></>,
  buyin: <><path d="M2 2.5h8v11H2z" /><path d="M4 5.5h4M4 7.5h2" strokeWidth="1" /><path d="M15 9.5H8.5M11 7l-2.5 2.5L11 12" /></>,
  repay: <><path d="M2 3.5h12v9H2z" /><path d="M5 8l2 2 4-4" /></>,
  law: <><path d="M8 2v12M4 14h8M3 5h10" /><path d="M3 5l-2 4h4zM13 5l-2 4h4z" strokeWidth="1" /></>,
  route: <><circle cx="3.5" cy="12.5" r="1.8" /><circle cx="12.5" cy="3.5" r="1.8" /><path d="M5 11c3-1 1-5 3.5-6S11 5 11 5" strokeDasharray="1.6 1.4" /></>,
  map: <><path d="M8 14.5S3 9.5 3 6.2a5 5 0 0 1 10 0c0 3.3-5 8.3-5 8.3z" /><circle cx="8" cy="6.2" r="1.8" /></>,
  open: <><path d="M6 3l5 5-5 5" /></>,
  halt: <><path d="M5.2 1.8h5.6l3.4 3.4v5.6l-3.4 3.4H5.2l-3.4-3.4V5.2z" /><path d="M5.5 8h5" /></>,
  join: <><circle cx="5.5" cy="8" r="3.5" /><circle cx="10.5" cy="8" r="3.5" /></>,
  control: <><path d="M3.5 14.5V2" /><path d="M3.5 2.5h9l-2 3 2 3h-9" /></>,
  traffic: <><path d="M2 4h12" strokeWidth="0.8" /><path d="M2 8h12" strokeWidth="1.8" /><path d="M2 12.5h12" strokeWidth="3" /></>,
  allRoads: <><circle cx="3" cy="3" r="1.4" /><circle cx="13" cy="4" r="1.4" /><circle cx="4" cy="13" r="1.4" /><circle cx="12.5" cy="12.5" r="1.4" /><path d="M4.4 3.2l7.2.6M3.3 4.4l.6 7.2M5.4 12.9l5.7-.3M12.9 5.4l-.3 5.7M4 4l7.5 7.5" strokeWidth="1" /></>,
  yours: <><circle cx="8" cy="5" r="2.6" /><path d="M2.5 14.5c0-3.2 2.4-5 5.5-5s5.5 1.8 5.5 5" /></>,
  rivals: <><circle cx="5" cy="5.5" r="2.2" /><circle cx="11" cy="5.5" r="2.2" /><path d="M1 14c0-2.6 1.8-4.2 4-4.2s4 1.6 4 4.2M7 14c0-2.6 1.8-4.2 4-4.2s4 1.6 4 4.2" /></>,
  terrain: <><path d="M1 13.5l4.5-8 3 5 2-3 4.5 6z" /><path d="M4.2 8l1.3-.8 1.3.8" strokeWidth="1" /></>,
  resources: <><path d="M2.5 13.5l7-7" strokeWidth="1.8" /><path d="M6.5 3.5c3-1.5 6-.5 7.5 2-2.5-1-4.5-.5-6 1z" /></>,
  names: <><path d="M2 13.5 5.5 2.5h1L10 13.5M3.3 9.5h5.4" /><path d="M11 6.5h3.5M11 9.5h3.5M11 12.5h2.5" strokeWidth="1.1" /></>,
  legend: <><path d="M2.5 3.5h2v2h-2zM2.5 7h2v2h-2zM2.5 10.5h2v2h-2z" /><path d="M7 4.5h6.5M7 8h6.5M7 11.5h6.5" strokeWidth="1.2" /></>,
  chart: <><path d="M2 2v12h12" /><path d="M4.5 10.5l3-3.5 2 2 4-5" /></>,
  wheat: <><path d="M8 15V4" /><path d="M8 6c-2-.3-3-1.6-3-3.3C7 3 8 4.3 8 6zM8 6c2-.3 3-1.6 3-3.3C9 3 8 4.3 8 6zM8 9.5c-2-.3-3-1.6-3-3.3 2 .3 3 1.6 3 3.3zM8 9.5c2-.3 3-1.6 3-3.3-2 .3-3 1.6-3 3.3z" strokeWidth="1.2" /></>,
  ingot: <><path d="M1.5 12.5l2.5-5h8l2.5 5z" /><path d="M5.5 7.5l1.5-3h2l1.5 3" strokeWidth="1.2" /></>,
  boat: <><path d="M1.5 10.5h13l-2 3.5h-9z" /><path d="M8 10.5V2l4.5 7H8" strokeWidth="1.2" /></>,
  newspaper: <><path d="M2.5 3h9v10.5h-7a2 2 0 0 1-2-2z" /><path d="M11.5 6h2v5.5a2 2 0 0 1-2 2" /><path d="M4.5 5.5h5M4.5 8h5M4.5 10.5h3" strokeWidth="1" /></>,
  office: <><path d="M2.5 1.5v13" /><path d="M2.5 4h7M2.5 8h11M2.5 12h4.5" strokeWidth="2.2" /></>,
  ledger: <><path d="M3 2h9.5v12H3z" /><path d="M5.5 2v12" /><path d="M7.5 5h3M7.5 7.5h3M7.5 10h2" strokeWidth="1" /></>,
  keyboard: <><path d="M1.5 4.5h13v7.5h-13z" /><path d="M4 7h0M6.5 7h0M9 7h0M11.5 7h0M4 9.5h0M11.5 9.5h0" strokeWidth="1.6" /><path d="M6 9.5h4" /></>,
  mask: <><path d="M1.5 5.5c2 0 3.5.6 6.5.6s4.5-.6 6.5-.6c0 3.5-1.5 5.5-3.5 5.5-1.6 0-2.2-1.5-3-1.5S6.6 11 5 11c-2 0-3.5-2-3.5-5.5z" /><path d="M4.3 7.5h1.6M10.1 7.5h1.6" strokeWidth="1.3" /></>,
  agents: <><path d="M4.5 7.5c0-3 1.4-4.5 3.5-4.5s3.5 1.5 3.5 4.5" /><path d="M1.5 8.5c2-.9 4.2-1.2 6.5-1.2s4.5.3 6.5 1.2" /><path d="M4.5 6.5h7" strokeWidth="1.3" /><path d="M5 11.5c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5" /></>,
  menu: <><path d="M2.5 4h11M2.5 8h11M2.5 12h11" /></>,
  pin: <><path d="M6 2h4l-.6 4 2.6 2.5H4L6.6 6z" /><path d="M8 8.5V14" /></>,
  window: <><path d="M2 3h12v10H2z" /><path d="M2 5.5h12" /></>,
  veto: <><path d="M4 2h7l2 2v10H4z" /><path d="M6.2 6.5l4.6 4.6M10.8 6.5l-4.6 4.6" /></>,
  shelve: <><path d="M2 5h12v8.5H2z" /><path d="M2 5l1.5-3h9L14 5" /><path d="M6 8h4" /></>,
  engine: <><path d="M1.5 11.5h12" /><path d="M2.5 11.5V7h6v4.5" /><path d="M8.5 9h4.5v2.5" /><path d="M3.5 7V4.5h2V7" /><path d="M9.5 9V6h2.5v3" /><circle cx="4" cy="13" r="1.3" /><circle cx="7.5" cy="13" r="1.3" /><circle cx="11.5" cy="13" r="1.3" /></>,
  house: <><path d="M2 7.5 8 2.5l6 5" /><path d="M3.5 6.5v7h9v-7" /><path d="M6.5 13.5V10h3v3.5" /></>,
  estate: <><path d="M1.5 13.5h13" /><path d="M2.5 13.5V8l3-2.5 3 2.5v5.5" /><path d="M8.5 9h5v4.5" /><path d="M11 9V6.5" /><path d="M4.5 13.5v-2h2v2" /></>,
  railcar: <><path d="M2 4.5h12v7H2z" /><path d="M2 6.5h12" /><path d="M4 8.5h2M7 8.5h2M10 8.5h2" /><circle cx="4.5" cy="13" r="1.2" /><circle cx="11.5" cy="13" r="1.2" /></>,
  picture: <><path d="M2 3h12v10H2z" /><path d="M3.5 11.5 6.5 8l2 2 1.5-1.5 2.5 3" /><circle cx="10.5" cy="5.5" r="1" /></>,
  horse: <><path d="M4 13.5V9.5c0-2.5 1.5-4.5 4-5l1.5-2 .8 2.2 2.7 2.8-1.2 1.2-2.3-.9c-.5 1-.5 2.2.5 3.2v2.5" /><path d="M6.5 13.5V11" /></>,
  church: <><path d="M8 1v3M6.8 2.2h2.4" /><path d="M5 13.5V7l3-3 3 3v6.5" /><path d="M2.5 13.5v-4l2.5-1.5M13.5 13.5v-4L11 8" /><path d="M7 13.5V11h2v2.5" /><path d="M1.5 13.5h13" /></>,
  university: <><path d="M1.5 6 8 2.5 14.5 6z" /><path d="M3 6.5v6M6 6.5v6M10 6.5v6M13 6.5v6" /><path d="M1.5 13.5h13" /></>,
  heart: <><path d="M8 13.5S2 9.8 2 5.8C2 4 3.3 2.8 4.9 2.8c1.3 0 2.4.8 3.1 2 .7-1.2 1.8-2 3.1-2 1.6 0 2.9 1.2 2.9 3 0 4-6 7.7-6 7.7z" /></>,
  tophat: <><path d="M5 2.5h6v8H5z" /><path d="M2 12c2-.9 4-1.3 6-1.3s4 .4 6 1.3" /><path d="M5 9h6" strokeWidth="1.3" /></>,
  bank: <><path d="M1.5 6 8 2.5 14.5 6z" /><path d="M3.5 6.5v5M6.5 6.5v5M9.5 6.5v5M12.5 6.5v5" /><path d="M2 12h12M1.5 14h13" /></>,
  lock: <><path d="M3.5 7.5h9v6.5h-9z" /><path d="M5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5" /><path d="M8 10v1.5" /></>,
  shield: <><path d="M8 1.8 13 3.5v4c0 3.2-2.2 5.5-5 6.7-2.8-1.2-5-3.5-5-6.7v-4z" /></>,
  unlock: <><path d="M3.5 7.5h9v6.5h-9z" /><path d="M5.5 7.5V5a2.5 2.5 0 0 1 4.8-1" /><path d="M8 10v1.5" /></>,
  bell: <><path d="M4 11.5V7.5a4 4 0 0 1 8 0v4l1.5 1.5h-11z" /><path d="M6.8 14.2a1.4 1.4 0 0 0 2.4 0" /></>,
  sun: <><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M3.4 12.6l1.3-1.3M11.3 4.7l1.3-1.3" /></>,
  flame: <><path d="M8 14.5c-2.8 0-4.5-1.9-4.5-4.4 0-2.7 2.2-3.9 2.7-6.6 1.6 1.2 2.4 2.6 2.4 4 .6-.6 1-1.4 1.1-2.2 1.5 1.3 2.8 3 2.8 4.9 0 2.5-1.7 4.3-4.5 4.3z" /></>,
  expand: <><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9" /></>,
  gauge: <><path d="M3 2v12M13 2v12" /><path d="M1 5h14M1 11h14" strokeWidth="1" /><path d="M6 8h4M6 8l1.5-1.5M6 8l1.5 1.5M10 8L8.5 6.5M10 8l-1.5 1.5" strokeWidth="1" /></>,
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/**
 * A button that shows an icon, and a short label only where one helps; the tooltip says what it does.
 * A disabled one stays hoverable so its tooltip can say why.
 */
export function IconButton({ icon, label, tip, onClick, disabled, className = '', text }: {
  icon: IconName; label: string; tip?: string; onClick: () => void; disabled?: boolean; className?: string; text?: string;
}) {
  return (
    <button type="button" className={`icon-button ${className}`} aria-label={label} data-tip={tip ?? label} aria-disabled={disabled || undefined} onClick={() => !disabled && onClick()}>
      <Icon name={icon} />
      {text && <span>{text}</span>}
    </button>
  );
}

/**
 * One tooltip for the whole page. Anything with a data-tip shows it after a
 * moment's hover or on keyboard focus, placed above the element and kept on
 * screen. Panels that scroll or clip cannot cut it off.
 */
/** How long a finger rests on something before its tip shows. */
const HOLD_MS = 450;

export function TooltipLayer() {
  const [tip, setTip] = useState<{ text: string; r: DOMRect; under?: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const find = (t: EventTarget | null) => (t instanceof Element ? t.closest('[data-tip]') : null);
    const show = (el: Element) => {
      const text = el.getAttribute('data-tip');
      if (!text) return;
      // data-tip-at="below" on the element or around it asks for the tip underneath, off what is above.
      setTip({ text, r: el.getBoundingClientRect(), under: el.closest('[data-tip-at]')?.getAttribute('data-tip-at') === 'below' });
    };
    const over = (e: Event) => {
      const el = find(e.target);
      window.clearTimeout(timer.current);
      if (!el) return setTip(null);
      timer.current = window.setTimeout(() => show(el), e.type === 'focusin' ? 0 : 350);
    };
    const hide = () => {
      window.clearTimeout(timer.current);
      // The mouse events a phone makes up at the end of a held press must not take its tip away.
      if (justHeld()) return;
      setTip(null);
    };
    // On a phone or tablet nothing hovers, so a finger held still on anything
    // with a tip shows it, and the press does not count as a tap.
    let press: { x: number; y: number; id: number } | null = null;
    let pressTimer: number | undefined;
    // A tip a held finger brought up, and when that finger lifted (0 while it is still down).
    let held = false;
    let liftedAt = 0;
    const touchDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      window.clearTimeout(pressTimer);
      if (held) { held = false; setTip(null); }
      const el = find(e.target);
      if (!el) return;
      press = { x: e.clientX, y: e.clientY, id: e.pointerId };
      pressTimer = window.setTimeout(() => { press = null; held = true; liftedAt = 0; show(el); }, HOLD_MS);
    };
    const touchMove = (e: PointerEvent) => {
      if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) {
        press = null;
        window.clearTimeout(pressTimer);
      }
    };
    const touchUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      press = null;
      window.clearTimeout(pressTimer);
      if (held && !liftedAt) liftedAt = Date.now();
    };
    // The press that showed a tip is not also a tap or a long-press menu.
    const justHeld = () => held && (!liftedAt || Date.now() - liftedAt < 500);
    const swallow = (e: Event) => { if (justHeld()) { e.preventDefault(); e.stopPropagation(); } };
    document.addEventListener('pointerdown', touchDown, true);
    document.addEventListener('pointermove', touchMove, true);
    document.addEventListener('pointerup', touchUp, true);
    document.addEventListener('pointercancel', touchUp, true);
    document.addEventListener('click', swallow, true);
    document.addEventListener('contextmenu', swallow, true);
    document.addEventListener('mouseover', over);
    document.addEventListener('focusin', over);
    document.addEventListener('focusout', hide);
    document.addEventListener('mousedown', hide);
    document.addEventListener('scroll', hide, true);
    return () => {
      window.clearTimeout(pressTimer);
      document.removeEventListener('pointerdown', touchDown, true);
      document.removeEventListener('pointermove', touchMove, true);
      document.removeEventListener('pointerup', touchUp, true);
      document.removeEventListener('pointercancel', touchUp, true);
      document.removeEventListener('click', swallow, true);
      document.removeEventListener('contextmenu', swallow, true);
      document.removeEventListener('mouseover', over);
      document.removeEventListener('focusin', over);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('mousedown', hide);
      document.removeEventListener('scroll', hide, true);
    };
  }, []);
  // Measure the tip once drawn, then place it: above the element if it fits (below if it asks), else the other side,
  // else on whichever side has more room; always held inside the window.
  useLayoutEffect(() => {
    const el = box.current;
    if (!tip || !el) return;
    const { r } = tip;
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = document.documentElement.clientHeight || window.innerHeight;
    const pad = 6, gap = 8;
    const { width: w, height: h } = el.getBoundingClientRect();
    const roomAbove = r.top - gap - pad, roomBelow = vh - r.bottom - gap - pad;
    const below = tip.under ? h <= roomBelow || roomBelow > roomAbove : h > roomAbove && (h <= roomBelow || roomBelow > roomAbove);
    let top = below ? r.bottom + gap : r.top - gap - h;
    top = Math.min(Math.max(top, pad), Math.max(pad, vh - h - pad));
    let left = r.left + r.width / 2 - w / 2;
    left = Math.min(Math.max(left, pad), Math.max(pad, vw - w - pad));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.visibility = 'visible';
  }, [tip]);
  if (!tip) return null;
  return createPortal(
    <div ref={box} className={`tooltip${tip.text.includes('\n') ? ' list' : ''}`} role="tooltip" style={{ left: 0, top: 0, visibility: 'hidden' }}>{tipText(tip.text)}</div>,
    document.body,
  );
}

/** A tooltip's text, with each {icon:name} drawn as that icon. */
function tipText(text: string): ReactNode {
  if (!text.includes('{icon:') && !text.includes('{odds:')) return text;
  return text.split(/\{(icon|odds):([\w.]+)\}/).map((part, i, all) => {
    if (i % 3 === 0) return part;
    if (i % 3 === 2) return null;
    const v = all[i + 1]!;
    if (part === 'odds') return <OddsMarks key={i} odds={Number(v)} />;
    return v in PATHS ? <Icon key={i} name={v as IconName} size={14} /> : null;
  });
}

/** A tooltip mark for an icon. */
export const tipIcon = (name: IconName) => `{icon:${name}}`;

/** A small question mark that opens a note on what something means in the game, and in its history. */
export function Help({ topic }: { topic: HelpTopic }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  // In a game of the Mania the notes speak of Britain, and in one of the German states of Germany, and in one of Japan of Japan; where none is written, the American history is left out.
  const entry: HelpEntry = noteIn(topic, nationOf(eraOf()), inNation(eraOf(), {}, BRITISH_HELP, GERMAN_HELP, JAPANESE_HELP));
  // The notes on the game give their sums in dollars; in Germany they are read in marks, and in Japan in yen.
  const said = (t: string) => (isGermany(eraOf()) ? t.replace(/\$([\d,]+)(?: \(£[^)]*\))?/g, (_, n: string) => `ℳ${(Number(n.replace(/,/g, '')) * 3).toLocaleString('en-US')}`) : isJapan(eraOf()) ? t.replace(/\$([\d,]+)(?: \(£[^)]*\))?/g, '¥$1') : isWorldMap(eraOf()) ? localSums(t.replace(/ \(£[^)]*\)/g, '')) : t);
  // A long note moves up until all of it is on the page.
  useLayoutEffect(() => {
    const tall = pop.current?.offsetHeight;
    if (!at || !tall) return;
    const y = Math.max(8, Math.min(at.y, window.innerHeight - tall - 8));
    if (y < at.y) setAt({ x: at.x, y });
  }, [at]);
  useEffect(() => {
    if (!at) return;
    const away = (e: MouseEvent) => {
      if (!pop.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setAt(null);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAt(null);
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [at]);
  const open = () => {
    const r = button.current!.getBoundingClientRect();
    const w = 320;
    setAt(at ? null : { x: Math.min(Math.max(8, r.left - 20), window.innerWidth - w - 8), y: Math.min(r.bottom + 6, window.innerHeight - 220) });
  };
  return (
    <>
      <button ref={button} type="button" className="help-mark" aria-label={`About ${entry.title}`} aria-expanded={!!at} data-tip={`About ${entry.title.toLowerCase()}`} onClick={open}>?</button>
      {at && createPortal(
        <div ref={pop} className="help-pop" role="dialog" aria-label={entry.title} style={{ left: at.x, top: at.y }}>
          <div className="help-pop-head">
            <strong>{entry.title}</strong>
            <button type="button" className="close" aria-label="Close" onClick={() => setAt(null)}>×</button>
          </div>
          {entry.game && <p>{said(entry.game)}</p>}
          {entry.points && <ul className="help-points">{entry.points.map((t) => <li key={t}>{said(t)}</li>)}</ul>}
          {entry.history && <p className="help-history"><span className="label">In history</span> {entry.history}</p>}
        </div>,
        document.body,
      )}
    </>
  );
}
