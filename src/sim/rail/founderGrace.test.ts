import { describe, expect, it } from 'vitest';
import { electBoard, openMeetings } from './board';
import { BOARD, countVotes, founderGrace, FOUNDER_GRACE_MONTHS, PLAYER } from './control';
import { buildLines, newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { Rng } from '../rng';
import { trunkLines1865 } from './scenarios/trunkLines1865';

/** A road you have just chartered with a tenth of its stock, its first line filed. */
function chartered(): { g: RailGameState; id: string } {
  const start = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
  const id = `own-${start.nextId}`;
  const g = railStep(start, { type: 'found', name: 'Tenth Part Railroad', capital: 100_000, home: 'Ohio', publicShares: 9_000, route: { from: 'toledo', to: 'fort-wayne' } });
  expect(g.holdings[id]).toBe(1_000);
  expect(g.projects.some((p) => p.railroad === id)).toBe(true);
  const out = structuredClone(g);
  // A name the papers know: enough, with no dividend and a tenth of the stock, to lose a count.
  out.notoriety = 50;
  return { g: out, id };
}

describe("the founders' grace", () => {
  it('keeps you in the chair of a road you just chartered with a 10% stake', () => {
    const { g, id } = chartered();
    const c = g.companies[id]!;
    expect(founderGrace(g, id)).toBe(true);
    const v = countVotes(g, id);
    // The count alone would go against you: no dividend, and little stock of your own.
    expect(v.challenger).toBeGreaterThan(v.management);
    expect(v.winner).toBe('management');
    g.month = c.meetingMonth;
    const news: RailNews[] = [];
    openMeetings(g, news);
    electBoard(g, id, news);
    expect(g.companies[id]!.controller).toBe(PLAYER);
  });

  it('ends after a year of trains, or three years from the charter', () => {
    const { g, id } = chartered();
    const c = g.companies[id]!;
    c.openMonths = 11;
    expect(founderGrace(g, id)).toBe(true);
    c.openMonths = 12;
    expect(founderGrace(g, id)).toBe(false);
    delete c.openMonths;
    g.year += Math.ceil(FOUNDER_GRACE_MONTHS / 12);
    expect(founderGrace(g, id)).toBe(false);
    expect(countVotes(g, id).winner).toBe('challenger');
  });

  it('is lost by selling below the founding minimum', () => {
    const { g, id } = chartered();
    g.holdings[id] = 100;
    expect(founderGrace(g, id)).toBe(false);
  });
});

describe('a new management takes up the work', () => {
  it('carries on building the line when an independent board takes the chair', () => {
    const { g, id } = chartered();
    const before = g.projects.find((p) => p.railroad === id)!;
    g.companies[id]!.controller = BOARD;
    const news: RailNews[] = [];
    buildLines(g, new Rng(1), news);
    const after = g.projects.find((p) => p.id === before.id);
    expect(after).toBeTruthy();
    expect(after!.owner).toBe(BOARD);
    expect(news.some((n) => /carries on with the line/.test(n.text))).toBe(true);
    expect(news.some((n) => /no use for it/.test(n.text))).toBe(false);
  });
});
