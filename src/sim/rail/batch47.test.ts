import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { claimName, claimProblem, fileClaim, openClaims, suitOdds } from './claims';
import { suitWinChance } from './legal';
import { roadLog } from './roadLog';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => {
  let g = structuredClone(newRailGame(trunkLines1865.id, 9, { baron: 'vanderbilt' }));
  g.cash = 5_000_000;
  g = railStep(g, { type: 'endTurn' });
  return g;
};

const roadOf = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller !== 'player')!;

const withClaim = (g: RailGameState, amount = 100_000): RailGameState => {
  const id = roadOf(g);
  fileClaim(g, { kind: 'road', against: id, name: claimName(g, 'road', id), amount, cause: 'the rest of a note' });
  return g;
};

describe('claims: sue, arbitrate or forgive', () => {
  it('files a claim, and ignores a trifle', () => {
    const g = withClaim(fresh());
    fileClaim(g, { kind: 'road', against: roadOf(g), name: 'x', amount: 10, cause: 'nothing' });
    expect(openClaims(g)).toHaveLength(1);
  });

  it('will not sue without an attorney, nor sue a state at all', () => {
    const g = withClaim(fresh());
    expect(claimProblem(g, openClaims(g)[0]!.id, 'sue')).toMatch(/attorney/);
    fileClaim(g, { kind: 'government', against: 'New York', name: 'the state of New York', amount: 50_000, cause: 'a repudiated debt' });
    expect(claimProblem(g, openClaims(g)[1]!.id, 'sue')).toMatch(/consent/);
  });

  it('pays an arbitrated share at once', () => {
    let g = withClaim(fresh());
    const before = g.cash;
    g = railStep(g, { type: 'decideClaim', id: openClaims(g)[0]!.id, choice: 'arbitrate' });
    expect(g.cash - before).toBe(40_000);
    expect(openClaims(g)).toHaveLength(0);
  });

  it('can be put off once, then must be decided', () => {
    let g = withClaim(fresh());
    const id = openClaims(g)[0]!.id;
    expect(claimProblem(g, id, 'later')).toBeNull();
    g = railStep(g, { type: 'decideClaim', id, choice: 'later' });
    expect(openClaims(g)[0]!.later).toBe(true);
    expect(claimProblem(g, id, 'later')).toMatch(/once/);
    expect(claimProblem(g, id, 'arbitrate')).toBeNull();
  });

  it('forgiving raises your standing', () => {
    let g = withClaim(fresh());
    const before = g.personal?.standing ?? 0;
    g = railStep(g, { type: 'decideClaim', id: openClaims(g)[0]!.id, choice: 'forgive' });
    if (g.personal) expect(g.personal.standing).toBeGreaterThan(before);
    expect(g.claims ?? []).toHaveLength(0);
  });

  it('a suit costs its fee, goes before the court, and comes to a verdict', () => {
    let g = fresh();
    g = railStep(g, { type: 'hireAgent', kind: 'attorney', id: 'firm' });
    expect(g.agents?.attorney).toBe('firm');
    g = withClaim(g);
    const c = openClaims(g)[0]!;
    const odds = suitOdds(g, c);
    expect(odds.dismissed + odds.partial + odds.full + odds.seize).toBeCloseTo(1);
    expect(odds.seize).toBeGreaterThan(0);
    const before = g.cash;
    g = railStep(g, { type: 'decideClaim', id: c.id, choice: 'sue' });
    expect(g.cash).toBeLessThan(before);
    expect(openClaims(g)).toHaveLength(0);
    expect(g.claims?.[0]?.suit).toBeTruthy();
    for (let k = 0; k < 7; k++) g = railStep(g, { type: 'endTurn' });
    expect(g.claims ?? []).toHaveLength(0);
    const said = g.archive.flatMap((m) => m.items).concat(g.news).some((n) => /The court (dismisses|finds)/.test(n.text));
    expect(said).toBe(true);
  });

  it('your attorney helps defend suits against you', () => {
    const g = fresh();
    const suit = { state: 'New York', amount: 100_000 } as unknown as Parameters<typeof suitWinChance>[1];
    const bare = suitWinChance(g, suit);
    const hired = railStep(g, { type: 'hireAgent', kind: 'attorney', id: 'counsel' });
    if (hired.agents?.attorney !== 'counsel') {
      const firm = railStep(g, { type: 'hireAgent', kind: 'attorney', id: 'firm' });
      expect(suitWinChance(firm, suit)).toBeGreaterThan(bare);
    } else expect(suitWinChance(hired, suit)).toBeGreaterThan(bare);
  });
});

describe('a log of each road', () => {
  it('keeps what the papers said of a road, newest first', () => {
    let g = fresh();
    for (let k = 0; k < 4; k++) g = railStep(g, { type: 'endTurn' });
    const id = Object.keys(g.companies).find((r) => roadLog(g, r).length > 0);
    expect(id).toBeTruthy();
    const log = roadLog(g, id!);
    for (let k = 1; k < log.length; k++) {
      expect(log[k - 1]!.year * 12 + log[k - 1]!.month).toBeGreaterThanOrEqual(log[k]!.year * 12 + log[k]!.month);
    }
  });
});
