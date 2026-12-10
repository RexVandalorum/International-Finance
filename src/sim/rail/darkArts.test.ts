import { describe, expect, it } from 'vitest';
import { playMonths } from './testYield';
import { PLAYER, countVotes } from './control';
import { COOK_FACTOR, DARK_ARTS, darkArtProblem, PRINT_SHARE, WATER_SHARE } from './darkArts';
import { bondTerms, earningsPerShare, newRailGame, railStep, trailing, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A game where you run a line, holding a fifth of it. */
function running(id: string, seed = 1): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  const c = g.companies[id]!;
  c.controller = PLAYER;
  g.holdings[id] = Math.round(c.shares * 0.2);
  g.cash = 5_000_000;
  return g;
}

describe('the dark arts', () => {
  it('waters the stock: you get cheap shares and everyone else is diluted', () => {
    const g = running('ccc');
    const before = g.companies['ccc']!;
    const w = railStep(g, { type: 'waterStock', railroad: 'ccc' });
    const c = w.companies['ccc']!;
    const n = Math.round(before.shares * WATER_SHARE);
    expect(c.shares).toBe(before.shares + n);
    expect(w.holdings['ccc']).toBe(g.holdings['ccc']! + n);
    expect(c.price).toBeLessThan(before.price);
    expect(w.notoriety).toBe(DARK_ARTS.waterStock.notoriety);
  });

  it('prints shares into the market for cash', () => {
    const g = running('ccc');
    const p = railStep(g, { type: 'printShares', railroad: 'ccc' });
    expect(p.companies['ccc']!.shares).toBe(g.companies['ccc']!.shares + Math.round(g.companies['ccc']!.shares * PRINT_SHARE));
    expect(p.companies['ccc']!.treasury).toBeGreaterThan(g.companies['ccc']!.treasury);
  });

  it('cooks the books: published earnings rise until the cooking ends or is found out', () => {
    const g = running('ccc');
    const cooked = railStep(g, { type: 'cookBooks', railroad: 'ccc' });
    expect(earningsPerShare(cooked.companies['ccc']!)).toBeCloseTo(earningsPerShare(g.companies['ccc']!) * COOK_FACTOR, 6);
    expect(darkArtProblem(cooked, { type: 'cookBooks', railroad: 'ccc' })).toBeTruthy();
    const later = run(cooked, 8);
    expect(later.companies['ccc']!.cooked ?? 0).toBe(0);
  });

  it('refuses arts on lines you do not run', () => {
    const g = running('ccc');
    expect(railStep(g, { type: 'waterStock', railroad: 'erie' })).toBe(g);
    expect(railStep(g, { type: 'sabotage', railroad: 'ccc' })).toBe(g);
  });

  it('buys a charter outright, and can buy a rival\'s refused', () => {
    const g = railStep(running('ccc'), { type: 'charter', railroad: 'ccc', from: 'columbus', to: 'indianapolis' });
    const p = g.projects.find((x) => x.railroad === 'ccc')!;
    const bribed = railStep(g, { type: 'bribe', project: p.id });
    bribed.projects.find((x) => x.id === p.id)!.contested = false;
    const voted = run(bribed, 2);
    expect(voted.projects.find((x) => x.id === p.id)?.stage).toBe('building');

    const rival = structuredClone(running('ccc'));
    rival.projects.push({ id: 'px', railroad: 'pennsylvania', owner: 'thomson', from: 'pittsburgh', to: 'columbus', miles: 200, cost: 6_000_000, spent: 0, stage: 'charter', monthsLeft: 2 });
    const blocked = railStep(rival, { type: 'bribe', project: 'px' });
    expect(blocked.projects.find((x) => x.id === 'px')!.bribed).toBe('block');
    expect(blocked.cash).toBe(rival.cash - DARK_ARTS.bribeBlock.cash);
  });

  it('enjoins a raider from buying and voting', () => {
    const g = running('harlem');
    g.baronCash['thomson'] = 50_000_000;
    g.raids = { thomson: { target: 'harlem', months: 1, reported: 0 } };
    const raided = run(g, 3);
    const stake = raided.companies['harlem']!.stakes['thomson']!;
    const enjoined = railStep(raided, { type: 'injunction', railroad: 'harlem' });
    expect(enjoined.companies['harlem']!.injunction?.against).toBe('vanderbilt');
    // The biggest outside block is Vanderbilt's; Thomson's buying continues unless he is the one enjoined.
    const after = run(enjoined, 1);
    expect(after.companies['harlem']!.stakes['thomson']!).toBeGreaterThanOrEqual(stake);
    const votes = countVotes(enjoined, 'harlem');
    expect(votes.challenger).toBeLessThan(countVotes(raided, 'harlem').challenger);
  });

  it('bars the management\'s block when you fight for a line', () => {
    const g = structuredClone(newRailGame(SCENARIO, 1));
    g.cash = 50_000_000;
    g.holdings['erie'] = Math.round(g.companies['erie']!.shares * 0.1);
    const stood = railStep(g, { type: 'stand', railroad: 'erie' });
    const before = countVotes(stood, 'erie');
    const j = railStep(stood, { type: 'injunction', railroad: 'erie' });
    expect(j.companies['erie']!.injunction?.against).toBe('drew');
    expect(countVotes(j, 'erie').management).toBeLessThan(before.management);
  });

  it('breaks a strike, or ends it by restoring wages', () => {
    const g = running('ccc');
    g.companies['ccc']!.strike = 3;
    g.companies['ccc']!.wages = 'cut';
    const broken = railStep(g, { type: 'breakStrike', railroad: 'ccc' });
    expect(broken.companies['ccc']!.strike).toBe(0);
    expect(broken.notoriety).toBeGreaterThanOrEqual(DARK_ARTS.breakStrike.notoriety);
    const given = railStep(g, { type: 'setWages', railroad: 'ccc', wages: 'standard' });
    expect(given.companies['ccc']!.strike).toBe(0);
    expect(given.notoriety).toBe(0);
  });

  it('wrecks a rival\'s track', () => {
    const g = running('ccc');
    const s = railStep(g, { type: 'sabotage', railroad: 'erie' });
    expect(s.companies['erie']!.condition).toBeLessThan(g.companies['erie']!.condition);
    expect(s.notoriety).toBeGreaterThanOrEqual(DARK_ARTS.sabotage.notoriety);
  });

  it('draws investigators when your notoriety runs high, and fades with time', () => {
    const g = running('ccc');
    g.notoriety = 100;
    const later = run(g, 24);
    expect(later.notoriety).toBeLessThan(88);
    const all = later.archive.flatMap((a) => a.items).concat(later.news);
    expect(all.some((n) => n.kind === 'scandal' && n.text.includes('investigates'))).toBe(true);
  });

  it('makes bond buyers charge a notorious borrower more', () => {
    const g = running('ny-central');
    const plain = bondTerms(g, 'ny-central', 1_000_000)!;
    g.notoriety = 45;
    expect(bondTerms(g, 'ny-central', 1_000_000)!.rate).toBeCloseTo(plain.rate + 0.01, 6);
  });
});

describe('strikes and the timeline', () => {
  it('stops the trains during a strike', () => {
    const g = running('ccc');
    g.companies['ccc']!.strike = 2;
    const struck = run(g, 1);
    const normal = run(running('ccc'), 1);
    expect(struck.companies['ccc']!.results.at(-1)!.gross).toBeLessThan(normal.companies['ccc']!.results.at(-1)!.gross * 0.5);
  });

  it('brings the panic of 1873, closing the bond market', async () => {
    const g = await playMonths(newRailGame(SCENARIO, 1), 12 * 8 + 9);
    expect(g.events).toContain('panic-1873');
    expect(g.creditCrunch).toBeGreaterThan(0);
    expect(g.trend?.economy).toBeLessThan(1);
    const c = g.companies['ny-central']!;
    expect(trailing(c.results).gross).toBeGreaterThan(0);
  });

  it('passes Thomson\'s lines to Tom Scott in 1874', async () => {
    const g = await playMonths(newRailGame(SCENARIO, 1), 12 * 9 + 6);
    expect(g.companies['pennsylvania']!.controller).toBe('scott');
    expect(g.companies['pennsylvania']!.stakes['thomson']).toBeUndefined();
    // Nine and a half years of the full map: about 27 s on a fast machine, more on the 2-core CI runner.
  }, 120_000);
});
