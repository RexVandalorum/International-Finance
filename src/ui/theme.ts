import { useEffect, useState } from 'react';

/** The looks a player can choose under Options. Only colours and faces change. */
export type ThemeId = 'gazette' | 'counting-house' | 'certificate';

export const THEMES: { id: ThemeId; name: string; blurb: string }[] = [
  { id: 'gazette', name: 'The Gazette', blurb: 'Newsprint, printer\'s ink and an oxblood rule, as the trade papers were set.' },
  { id: 'counting-house', name: 'The Counting-House', blurb: 'Green baize, brass and lamp-black, as a banker\'s desk after hours.' },
  { id: 'certificate', name: 'The Share Certificate', blurb: 'Ivory stock, engraver\'s black and plate blue inside an engraved border.' },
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
