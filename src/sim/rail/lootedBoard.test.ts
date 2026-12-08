import { describe, expect, it } from 'vitest';
import { electBoard, openMeetings } from './board';
import { absenteePenalty, BOARD, countVotes, lootPenalty, loyaltyReasons, PLAYER } from './control';
import { paidInCapital } from './legal';
import { newRailGame, type RailGameState, type RailNews } from './railGame';

const ROAD = 'cpa';

/** A road you run, holding the given share of its stock. */
function yours(stake: number): RailGameState {
  const g = structuredClone(newRailGame('trunk-lines-1865', 3));
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  c.dividend = 2;
  c.results = Array.from({ length: 12 }, () => ({ ...(c.results[0] ?? {}), net: c.shares * 0.5 } as never));
  g.holdings[ROAD] = Math.round(c.shares * stake);
  g.notoriety = 0;
  return g;
}

describe('shareholders and a president who bleeds the road', () => {
  it('keep a president with a big honest stake', () => {
    const g = yours(0.3);
    expect(absenteePenalty(g, ROAD)).toBe(0);
    expect(countVotes(g, ROAD).winner).toBe('management');
  });

  it('cool on a president with no stock of his own', () => {
    const held = yours(0.3);
    const sold = yours(0);
    expect(absenteePenalty(sold, ROAD)).toBeCloseTo(0.3);
    expect(countVotes(sold, ROAD).loyalty).toBeLessThan(countVotes(held, ROAD).loyalty - 0.25);
    expect(loyaltyReasons(sold, ROAD)).toContain('you hold little of its stock');
  });

  it('turn out a looter who has sold out, raise a committee and sue for the money', () => {
    const g = yours(0);
    g.companies[ROAD]!.looted = paidInCapital(g, ROAD) * 0.1;
    expect(lootPenalty(g, ROAD)).toBeGreaterThan(0.4);
    g.month = g.companies[ROAD]!.meetingMonth;
    const news: RailNews[] = [];
    openMeetings(g, news);
    expect(g.companies[ROAD]!.rivalCanvass).toBe(BOARD);
    expect(countVotes(g, ROAD).winner).toBe('challenger');
    electBoard(g, ROAD, news);
    expect(g.companies[ROAD]!.controller).not.toBe(PLAYER);
    expect(g.companies[ROAD]!.looted).toBeUndefined();
    expect(news.some((n) => /sue|suing|Nobody sues/.test(n.text))).toBe(true);
  });

  it('forget a little of it at each meeting they return you', () => {
    const g = yours(0.6);
    g.companies[ROAD]!.looted = 10_000;
    g.month = g.companies[ROAD]!.meetingMonth;
    electBoard(g, ROAD, []);
    expect(g.companies[ROAD]!.controller).toBe(PLAYER);
    expect(g.companies[ROAD]!.looted).toBe(6_000);
  });
});
