import { useEffect, useState } from 'react';

/** The looks a player can choose under Options. Only colours and faces change. */
export type ThemeId = 'gazette' | 'counting-house' | 'certificate' | 'private-car' | 'blueprint' | 'foundry' | 'greenback' | 'broadside' | 'ledger';

export const THEMES: { id: ThemeId; name: string; blurb: string }[] = [
  { id: 'gazette', name: 'The Gazette', blurb: 'Newsprint, printer\'s ink and an oxblood rule, as the trade papers were set.' },
  { id: 'counting-house', name: 'The Counting-House', blurb: 'Green baize, brass and lamp-black, as a banker\'s desk after hours.' },
  { id: 'certificate', name: 'The Share Certificate', blurb: 'Ivory stock, engraver\'s black and plate blue inside an engraved border.' },
  { id: 'private-car', name: 'The Private Car', blurb: 'Polished mahogany, claret plush and gilt beading, as a president travels.' },
  { id: 'blueprint', name: 'The Surveyor\'s Plat', blurb: 'Cyanotype blue and chalk-white lines, as the engineers drew the route.' },
  { id: 'foundry', name: 'The Foundry', blurb: 'Pig iron, soot and the glow of the furnace, riveted at the seams.' },
  { id: 'greenback', name: 'The Greenback', blurb: 'Banknote green and seal red on lathe-worked paper, as the Treasury printed it.' },
  { id: 'broadside', name: 'The Broadside', blurb: 'Buff poster stock, woodtype black and vermilion, as the timetables were posted.' },
  { id: 'ledger', name: 'The Ledger', blurb: 'A blue-ruled folio, iron-gall ink and the bookkeeper\'s red ruling.' },
];

const KEY = 'international-finance:theme';

export function loadTheme(): ThemeId {
  try {
    const t = localStorage.getItem(KEY);
    if (THEMES.some((x) => x.id === t)) return t as ThemeId;
  } catch {
    // Storage can be unavailable; the default look stands.
  }
  return 'gazette';
}

/** Puts a theme on the page; the default needs no attribute. */
export function applyTheme(id: ThemeId) {
  const root = document.documentElement;
  if (id === 'gazette') delete root.dataset.theme;
  else root.dataset.theme = id;
  const bg = getComputedStyle(root).getPropertyValue('--paper').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#f3ead8');
}

const listeners = new Set<(t: ThemeId) => void>();

export function setTheme(id: ThemeId) {
  applyTheme(id);
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // The choice holds for this session only.
  }
  listeners.forEach((f) => f(id));
}

export function useTheme(): [ThemeId, (t: ThemeId) => void] {
  const [theme, set] = useState(loadTheme);
  useEffect(() => {
    listeners.add(set);
    return () => { listeners.delete(set); };
  }, []);
  return [theme, setTheme];
}
