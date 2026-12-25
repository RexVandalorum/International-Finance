import type { RailNews } from '../../sim/rail/railGame';

// Red bubbles on the tabs. Each tab has a few kinds of news it can alert you
// to; you choose which, and the choice is kept in this browser.

export type Drawer = 'desk' | 'office' | 'railroads' | 'construction' | 'industry' | 'politics' | 'markets' | 'agents' | 'personal' | 'gazette' | 'report';

export interface AlertTrigger {
  id: string;
  drawer: Drawer;
  label: string;
  on: boolean;
  test: (n: RailNews) => boolean;
}

export const TRIGGERS: AlertTrigger[] = [
  { id: 'control', drawer: 'railroads', label: 'Annual meetings and fights for control', on: true, test: (n) => n.kind === 'control' },
  { id: 'rivals', drawer: 'railroads', label: 'Rival barons’ moves', on: true, test: (n) => n.kind === 'rivals' },
  { id: 'pools', drawer: 'railroads', label: 'Pools and rate wars', on: true, test: (n) => n.kind === 'pool' || /rate war/i.test(n.text) },
  { id: 'dividends', drawer: 'railroads', label: 'Dividends declared and passed', on: false, test: (n) => n.kind === 'dividend' },
  { id: 'reports', drawer: 'railroads', label: 'Half-year reports', on: false, test: (n) => n.kind === 'report' },
  { id: 'opened', drawer: 'construction', label: 'Lines opened and works finished', on: true, test: (n) => n.kind === 'building' && /opens|finishes|second track/i.test(n.text) },
  { id: 'stopped', drawer: 'construction', label: 'Work stopped for want of money', on: true, test: (n) => n.kind === 'building' && /stops|want paying/i.test(n.text) },
  { id: 'charters', drawer: 'construction', label: 'Charter votes', on: true, test: (n) => /charter/i.test(n.text) && /grants|passes|turns down|hearings/i.test(n.text) },
  { id: 'works', drawer: 'industry', label: 'Your works, with openings, strikes, accidents and bonds', on: true, test: (n) => n.tab === 'industry' && n.kind !== 'event' },
  { id: 'strikes-found', drawer: 'industry', label: 'Coal, ore and oil struck', on: false, test: (n) => n.tab === 'industry' && n.kind === 'event' },
  { id: 'scandal', drawer: 'politics', label: 'Scandals, suits and warrants', on: true, test: (n) => n.kind === 'scandal' },
  { id: 'elections', drawer: 'politics', label: 'Elections', on: true, test: (n) => n.kind === 'politics' && /election/i.test(n.text) },
  { id: 'politics', drawer: 'politics', label: 'Legislatures, officials and lobbying', on: false, test: (n) => n.kind === 'politics' && !/election/i.test(n.text) },
  { id: 'events', drawer: 'markets', label: 'Panics, strikes and wrecks', on: true, test: (n) => n.kind === 'event' },
  { id: 'market', drawer: 'markets', label: 'Stock market moves', on: true, test: (n) => n.kind === 'market' },
  { id: 'finance', drawer: 'markets', label: 'Bond issues and bankers', on: false, test: (n) => n.kind === 'finance' },
  { id: 'season', drawer: 'markets', label: 'Ice and the shipping season', on: false, test: (n) => n.kind === 'season' },
  { id: 'advice-railroads', drawer: 'railroads', label: 'Advice from your officers', on: true, test: (n) => n.kind === 'advice' && n.tab === 'railroads' },
  { id: 'advice-construction', drawer: 'construction', label: 'Advice from your engineers and superintendents', on: true, test: (n) => n.kind === 'advice' && n.tab === 'construction' },
  { id: 'advice-politics', drawer: 'politics', label: 'Advice from counsel', on: true, test: (n) => n.kind === 'advice' && n.tab === 'politics' },
  { id: 'news', drawer: 'gazette', label: 'Any news at all', on: true, test: () => true },
];

const KEY = 'international-finance:rail:alerts';

export type AlertPrefs = Record<string, boolean>;

export function loadAlertPrefs(): AlertPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AlertPrefs) : {};
  } catch {
    return {};
  }
}

export function saveAlertPrefs(prefs: AlertPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Only a convenience.
  }
}

export function triggerOn(prefs: AlertPrefs, t: AlertTrigger): boolean {
  return prefs[t.id] ?? t.on;
}

/** This month's items a tab would alert you to. */
export function alertItems(news: RailNews[], drawer: Drawer, prefs: AlertPrefs): RailNews[] {
  const triggers = TRIGGERS.filter((t) => t.drawer === drawer && triggerOn(prefs, t));
  return news.filter((n) => triggers.some((t) => t.test(n)));
}

/** How many of this month's items a tab would alert you to. */
export function alertCount(news: RailNews[], drawer: Drawer, prefs: AlertPrefs): number {
  return alertItems(news, drawer, prefs).length;
}
