import { useState } from 'react';
import type { WageBill, WagePost } from '../../sim/rail/wagesWatch';

// What your banker writes to you about. The letter that your men's wages
// will run short can stop the clock, or come only as an item in the news;
// and you can tell him which men you do not mind losing.

const KEY = 'international-finance:rail:banker-letters';

export interface BankerLetterPrefs {
  /** The wages letter: a window that stops the clock, or only the news item. */
  wages: 'popup' | 'news';
  /** Men he need not write about: their going unpaid alone stops nothing. */
  skip: WagePost[];
}

const POSTS: { post: WagePost; label: string }[] = [
  { post: 'lobby', label: 'Lobbyist' },
  { post: 'press', label: 'Newspaper man' },
  { post: 'detective', label: 'Detective' },
  { post: 'wire', label: 'News edge' },
  { post: 'attorney', label: 'Attorney' },
  { post: 'guards', label: 'Guards' },
  { post: 'boss', label: 'Bosses' },
];

export function loadBankerLetters(): BankerLetterPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<BankerLetterPrefs>;
    return {
      wages: p.wages === 'news' ? 'news' : 'popup',
      skip: Array.isArray(p.skip) ? p.skip.filter((x) => POSTS.some((q) => q.post === x)) : [],
    };
  } catch {
    return { wages: 'popup', skip: [] };
  }
}

function saveBankerLetters(p: BankerLetterPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Only a convenience.
  }
}

/** Whether the wages letter should stop the clock, on these bills: some man you care about would go unpaid, or the gap is closed and the letter says so. */
export function wagesLetterWanted(prefs: BankerLetterPrefs, bills: WageBill[], gap: number): boolean {
  if (prefs.wages !== 'popup') return false;
  return gap <= 0 || bills.some((b) => b.unpaid && !prefs.skip.includes(b.post));
}

/** The banker's letter settings, under his tile in Agents. */
export function BankerLetters() {
  const [p, setP] = useState(loadBankerLetters);
  const set = (next: BankerLetterPrefs) => {
    saveBankerLetters(next);
    setP(next);
  };
  return (
    <div className="banker-letters">
      <h3 data-tip="When your cash will not meet next month's wages, your banker writes. A man who goes unpaid leaves your service.">Wages short</h3>
      <div className="hire-mode" role="radiogroup" aria-label="Wages letter">
        <button className={p.wages === 'popup' ? 'active' : undefined} aria-pressed={p.wages === 'popup'} data-tip="A letter that pauses the game" onClick={() => set({ ...p, wages: 'popup' })}>Pop up</button>
        <button className={p.wages === 'news' ? 'active' : undefined} aria-pressed={p.wages === 'news'} data-tip="Only a line in the news" onClick={() => set({ ...p, wages: 'news' })}>News only</button>
      </div>
      {p.wages === 'popup' && (
        <div className="banker-letter-posts small" data-tip="Untick a man to let him go unpaid without a letter">
          {POSTS.map(({ post, label }) => (
            <label key={post} className="check">
              <input type="checkbox" checked={!p.skip.includes(post)} onChange={(e) => set({ ...p, skip: e.target.checked ? p.skip.filter((x) => x !== post) : [...p.skip, post] })} />
              {label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
