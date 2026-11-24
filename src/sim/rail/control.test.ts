import { describe, expect, it } from 'vitest';
import { canStand, conditionCost, countVotes, nextCondition, PLAYER, publicShares } from './control';
import { newRailGame, railStep, trailing, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** Turns until the line's annual meeting has been held. */
function untilMeeting(state: RailGameState, id: string): number {
  const m = state.companies[id]!.meetingMonth;
  return ((m - state.month + 12) % 12) + 1;
}

function rich(seed = 1): RailGameState {
  const g = newRailGame(SCENARIO, seed);
  return { ...g, cash: 50_000_000 };
}

describe('control of a railroad', () => {
  it('starts every line under its baron or board, with an insider block', () => {
    const g = newRailGame(SCENARIO, 1);
    expect(g.companies['hudson-river']!.controller).toBe('vanderbilt');
    expect(g.companies['cpa']!.controller).toBe('board');
    for (const c of Object.values(g.companies)) {
      expect(Object.values(c.stakes)[0]).toBeGreaterThan(0);
      expect(c.meetingMonth).toBeGreaterThanOrEqual(1);
      expect(c.meetingMonth).toBeLessThanOrEqual(12);
    }
    expect(countVotes(g, 'ny-central').winner).toBe('management');
  });

  it('will not sell you insider shares', () => {
    const g = rich();
    const max = publicShares(g, 'harlem');
    expect(railStep(g, { type: 'buy', railroad: 'harlem', shares: max + 1 })).toBe(g);
    expect(railStep(g, { type: 'buy', railroad: 'harlem', shares: max }).holdings['harlem']).toBe(max);
  });

  it('needs a stake before you can stand for the board', () => {
    let g = rich();
    expect(canStand(g, 'cpa')).toBe(false);
    g = railStep(g, { type: 'buy', railroad: 'cpa', shares: 5_000 });
    expect(canStand(g, 'cpa')).toBe(true);
  });

  it('wins an independent line with a big stake, a slate and a canvass at the annual meeting', () => {
    let g = rich(2);
    g = railStep(g, { type: 'buy', railroad: 'cpa', shares: 15_000 });
    g = railStep(g, { type: 'stand', railroad: 'cpa' });
    g = railStep(g, { type: 'canvass', railroad: 'cpa' });
    expect(countVotes(g, 'cpa').winner).toBe('challenger');
    g = run(g, untilMeeting(g, 'cpa'));
    expect(g.companies['cpa']!.controller).toBe(PLAYER);
    expect(g.companies['cpa']!.challenge).toBe(false);
  });

  it('loses a meeting without enough votes and keeps the management in', () => {
    let g = rich(3);
    // Enough to put up a slate, far short of the Central's insiders and their friends.
    g = railStep(g, { type: 'buy', railroad: 'ny-central', shares: Math.ceil(g.companies['ny-central']!.shares * 0.06) });
    expect(canStand(g, 'ny-central')).toBe(true);
    g = railStep(g, { type: 'stand', railroad: 'ny-central' });
    g = run(g, untilMeeting(g, 'ny-central'));
    expect(g.companies['ny-central']!.controller).toBe('richmond');
    expect(g.archive.some((a) => a.items.some((n) => n.kind === 'control')) || g.news.some((n) => n.kind === 'control')).toBe(true);
  });

  it('takes the chair at once with a majority of the shares', () => {
    let g = rich(4);
    g = railStep(g, { type: 'buy', railroad: 'little-miami', shares: Math.ceil(g.companies['little-miami']!.shares * 0.53) });
    expect(g.holdings['little-miami']).toBeGreaterThan(g.companies['little-miami']!.shares / 2);
    g = railStep(g, { type: 'takeControl', railroad: 'little-miami' });
    expect(g.companies['little-miami']!.controller).toBe(PLAYER);
  });

  it('has a baron buy to defend his line from a raid', () => {
    let g = rich(5);
    const before = g.companies['michigan-southern']!.stakes['lockwood']!;
    g = railStep(g, { type: 'buy', railroad: 'michigan-southern', shares: 20_000 });
    g = run(g, 2);
    expect(g.companies['michigan-southern']!.stakes['lockwood']!).toBeGreaterThan(before);
    expect(g.baronCash['lockwood']!).toBeLessThan(2_000_000);
  });

  it('lets the president set rates, upkeep and dividends, and only the president', () => {
    let g = rich(6);
    expect(railStep(g, { type: 'setRates', railroad: 'little-miami', index: 0.8 })).toBe(g);
    g = railStep(g, { type: 'buy', railroad: 'little-miami', shares: Math.ceil(g.companies['little-miami']!.shares * 0.53) });
    g = railStep(g, { type: 'takeControl', railroad: 'little-miami' });
    g = railStep(g, { type: 'setRates', railroad: 'little-miami', index: 0.1 });
    expect(g.companies['little-miami']!.rateIndex).toBe(0.5);
    g = railStep(g, { type: 'setMaintenance', railroad: 'little-miami', policy: 'defer' });
    g = railStep(g, { type: 'setPayout', railroad: 'little-miami', payout: 0 });
    const condition = g.companies['little-miami']!.condition;
    g = run(g, 6);
    const c = g.companies['little-miami']!;
    expect(c.condition).toBeLessThan(condition);
    expect(c.dividend).toBe(0);
  });

  it('saves on upkeep now and pays for it in running costs later when maintenance is deferred', () => {
    expect(nextCondition(0.7, 'defer')).toBeLessThan(0.7);
    expect(nextCondition(0.7, 'improve')).toBeGreaterThan(0.7);
    expect(nextCondition(0.5, 'normal')).toBeGreaterThan(0.5);
    expect(conditionCost(0.4)).toBeGreaterThan(conditionCost(0.9));
    expect(trailing([], 12).gross).toBe(0);
  });
});
