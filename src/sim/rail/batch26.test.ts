import { describe, expect, it } from 'vitest';
import { POPS, popsUp } from '../../ui/rail/EventPopup';
import { milestoneNews } from './ending';
import { newRailGame, railStep, type RailNews } from './railGame';

const SCENARIO = 'trunk-lines-1865';

describe('big events are marked for a picture', () => {
  it('marks buying a mansion, but not a box at the opera', () => {
    let g = newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' });
    g.cash = 2_000_000;
    g = railStep(g, { type: 'buyItem', item: 'mansion' });
    expect(g.news.at(-1)!.pop).toBe('mansion');
    g = railStep(g, { type: 'buyItem', item: 'opera' });
    expect(g.news.at(-1)!.pop).toBeUndefined();
  });

  it('marks a fortune passed once, and only when it was not there at the start', () => {
    const g = newRailGame(SCENARIO, 5);
    g.worthHistory = [500_000, 600_000];
    g.cash = 1_500_000;
    const news: RailNews[] = [];
    milestoneNews(g, news);
    expect(news.filter((n) => n.pop === 'fortune')).toHaveLength(1);
    milestoneNews(g, news);
    expect(news.filter((n) => n.pop === 'fortune')).toHaveLength(1);
    const rich = newRailGame(SCENARIO, 5);
    rich.worthHistory = [2_000_000, 2_000_000];
    rich.cash = 2_000_000;
    const none: RailNews[] = [];
    milestoneNews(rich, none);
    expect(none.some((n) => n.text.includes('a million dollars'))).toBe(false);
  });

  it('keeps every marked event in a group with a picture', () => {
    for (const p of Object.values(POPS)) expect(p.scene && p.group).toBeTruthy();
  });
});

describe('the choice of which pictures come', () => {
  const panic: RailNews = { kind: 'event', pop: 'panic', text: 'Panic.' };
  const wedding: RailNews = { kind: 'personal', pop: 'wedding', text: 'You marry.' };
  const plain: RailNews = { kind: 'personal', text: 'You take a box at the opera.' };
  it('follows the master switch, the groups and the mine-only box', () => {
    const all = { on: true, off: [], mineOnly: false };
    expect(popsUp(panic, all)).toBe(true);
    expect(popsUp(plain, all)).toBe(false);
    expect(popsUp(wedding, { ...all, on: false })).toBe(false);
    expect(popsUp(wedding, { ...all, off: ['personal'] })).toBe(false);
    expect(popsUp(panic, { ...all, mineOnly: true })).toBe(false);
    expect(popsUp(wedding, { ...all, mineOnly: true })).toBe(true);
  });
});
