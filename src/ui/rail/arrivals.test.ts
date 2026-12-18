import { describe, expect, it } from 'vitest';
import type { RailNews } from '../../sim/rail/railGame';
import { bridgeAskDay, claimDay, dayOfWord, hasArrived, meetingDay, offerDay, warningDay, workAskDay } from './arrivals';

const game = (news: RailNews[], finished = false) => ({ year: 1866, month: 5, seed: 7, news, finished });

describe('requests and offers come up on their own day', () => {
  const news: RailNews[] = [
    { kind: 'season', text: 'Spring.', day: 1 },
    { kind: 'advice', tab: 'construction', railroad: 'erie', text: 'Mr. Hale asks for $40,000 for shops at Elmira.', day: 9 },
    { kind: 'event', railroad: 'erie', text: 'A flood takes the Erie bridge over the Delaware River.', day: 14 },
    { kind: 'control', railroad: 'erie', text: 'Gould offers to buy the Erie into his Lake Shore, at 30% over the market.', day: 21 },
    { kind: 'finance', railroad: 'erie', text: 'Mr. Pike warns that the Erie will owe $2,000,000 at the end of the month.', day: 6 },
    { kind: 'advice', tab: 'railroads', railroad: 'erie', text: 'The board of your Erie sits this month.', day: 17 },
  ];
  const g = game(news);
  const made = 1866 * 12 + 4;

  it('on the day of the news that brought it', () => {
    expect(workAskDay(g, { railroad: 'erie', city: 'elmira', kind: 'shops', cost: 40_000, gain: 9_000, room: 0, by: 'Mr. Hale', made } as never)).toBe(9);
    expect(bridgeAskDay(g, { railroad: 'erie', from: 'a', to: 'b', river: 'Delaware River', reason: 'washout', by: 'x', made })).toBe(14);
    expect(offerDay(g, { id: 1, baron: 'gould', buyer: 'ls', target: 'erie', premium: 0.3, mix: { cash: 1, bonds: 0, stock: 0 }, year: 1866, month: 4 })).toBe(21);
    expect(warningDay(g, { railroad: 'erie', flow: -1, turn: 3 })).toBe(6);
    expect(meetingDay(g, 'erie')).toBe(17);
  });

  it('at once when it was made earlier, or at your desk this month', () => {
    expect(workAskDay(g, { railroad: 'erie', city: 'elmira', kind: 'shops', cost: 1, gain: 1, room: 0, by: 'x', made: made - 2 } as never)).toBe(1);
    expect(workAskDay(g, { railroad: 'erie', city: 'elmira', kind: 'shops', cost: 1, gain: 1, room: 0, by: 'x' } as never)).toBe(1);
    expect(claimDay(g, { id: 2, kind: 'speculator', against: '4', name: 'Mr. Keene', amount: 5_000, cause: 'x', since: { year: 1866, month: 5 } })).toBe(1);
  });

  it('on a fixed day of the month when no news names it', () => {
    const d = claimDay(g, { id: 3, kind: 'speculator', against: '4', name: 'Mr. Keene', amount: 5_000, cause: 'x', since: { year: 1866, month: 4 } });
    expect(d).toBeGreaterThanOrEqual(2);
    expect(d).toBeLessThanOrEqual(31);
    expect(dayOfWord(g, 'claim:3', () => false)).toBe(d);
  });

  it('makes newly committed offers and warnings available on the opening day in dated mode', () => {
    const dated = { ...g, news: [], clock: { day: 1, sequence: 30, phase: 'open' as const, events: 'dated' as const } };
    expect(dayOfWord(dated, 'offer:7', () => false)).toBe(1);
    expect(warningDay(dated, { railroad: 'erie', flow: -1, turn: 3 })).toBe(1);
    expect(offerDay(dated, { id: 7, baron: 'gould', buyer: 'ls', target: 'erie', premium: 0.3, mix: { cash: 1, bonds: 0, stock: 0 }, year: 1866, month: 4 })).toBe(1);
  });

  it('waits for its day, unless the game is over', () => {
    expect(hasArrived(g, 9, 8)).toBe(false);
    expect(hasArrived(g, 9, 9)).toBe(true);
    expect(hasArrived(game(news, true), 30, 1)).toBe(true);
  });
});
