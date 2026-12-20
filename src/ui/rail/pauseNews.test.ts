import { describe, it, expect } from 'vitest';
import type { RailNews } from '../../sim/rail/railGame';
import { arrivalDay, arrivedNews, collectNewsPauses } from './pauseNews';

const date = (day: number, month = 9, year = 1869) => ({ day, month, year });
const prefs = {
  picture: (n: RailNews) => !!n.pop,
  agent: (n: RailNews) => !!n.from,
  gazette: (n: RailNews) => n.kind === 'market' || n.kind === 'event',
};
const picture: RailNews = { kind: 'event', text: 'Panic', pop: 'panic', from: 'broker', id: 'panic', occurred: date(23), arrival: date(24), day: 1 };
const agent: RailNews = { kind: 'market', text: 'Broker letter', from: 'broker', id: 'letter', occurred: date(23), arrival: date(24), day: 24 };
const paper: RailNews = { kind: 'market', text: 'Quotation', id: 'price', occurred: date(24), arrival: date(24), day: 24 };
const routine: RailNews = { kind: 'season', text: 'Rain', day: 24 };

describe('meaningful pauses use arrival chronology', () => {
  it('uses the complete arrival date, not occurrence or legacy day', () => {
    expect(arrivalDay(picture, date(23))).toBe(24);
    expect(arrivedNews([picture], date(23))).toEqual([]);
    expect(arrivedNews([picture], date(24))).toEqual([picture]);
    expect(arrivedNews([picture], date(31, 8))).toEqual([]);
    expect(arrivedNews([picture], date(1, 10))).toEqual([picture]);
    expect(arrivalDay(routine, date(23))).toBe(24);
  });
  it('delivers each channel once, deduplicates the picture and keeps distinct stories', () => {
    const news = [picture, agent, paper, routine];
    const initial = collectNewsPauses(news, date(23), 4, null, prefs);
    const due = collectNewsPauses(news, date(24), 4, initial.seen, prefs);
    expect(due.pictures).toEqual([picture]);
    expect(due.agents).toEqual([agent]);
    expect(due.gazette).toEqual([paper]);
    const same = collectNewsPauses(news, date(24), 4, due.seen, prefs);
    expect(same.pictures).toEqual([]);
    expect(same.agents).toEqual([]);
    expect(same.gazette).toEqual([]);
  });
  it('uses preferred fallback channel when pictures are turned off', () => {
    const initial = collectNewsPauses([picture], date(23), 4, null, prefs);
    const due = collectNewsPauses([picture], date(24), 4, initial.seen, { ...prefs, picture: () => false });
    expect(due.agents).toEqual([picture]);
    expect(due.gazette).toEqual([]);
  });
  it('seeds on load, but still delivers later arrivals and new desk news while paused', () => {
    const initial = collectNewsPauses([picture, agent], date(24), 4, null, prefs);
    expect(initial.pictures).toEqual([]);
    const now = collectNewsPauses([picture, agent, paper], date(24), 4, initial.seen, prefs);
    expect(now.gazette).toEqual([paper]);
    const next = collectNewsPauses([picture, agent, paper, { ...paper, id: 'another' }], date(24), 4, now.seen, prefs);
    expect(next.gazette).toHaveLength(1);
  });
  it('does not replay terminal news but maintains the cursor', () => {
    const result = collectNewsPauses([picture, agent, paper], date(24), 4, new Set(), prefs, true);
    expect(result.seen.size).toBe(3);
    expect(result.pictures).toEqual([]);
    expect(result.agents).toEqual([]);
    expect(result.gazette).toEqual([]);
  });
});
