import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC } from './building';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { exposeChance, ownShare, placedIn, shellCandidates, shellWorth } from './shell';
import { foundingOffers, foundingSums, generalLaw, LAWYERS_COST, CHARTER_FEE } from './shellFounding';
import { priced } from './prices';

const SCENARIO = 'trunk-lines-1865';

function rich(seed = 1): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  g.cash = 5_000_000;
  return g;
}

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('organizing a construction company', () => {
  it('must square the party holding the charter house and its boss, in cash or shares', () => {
    const g = rich();
    const offers = foundingOffers(g, 'New York');
    const required = offers.filter((o) => o.required);
    expect(required.some((o) => o.kind === 'party')).toBe(true);
    expect(required.some((o) => o.kind === 'boss' && o.id === 'tweed')).toBe(true);
    const cash = foundingSums(g, { charter: 'New York' });
    expect(cash.cash).toBe(priced(g, LAWYERS_COST) + priced(g, CHARTER_FEE) + required.reduce((a, o) => a + (o.cash ?? 0), 0));
    // Leave one out and the charter does not pass.
    const party = required.find((o) => o.kind === 'party')!;
    expect(foundingSums(g, { charter: 'New York', deals: { [party.key]: { pay: 'none' } } }).problem).toMatch(/squared/);
    // Pay them in shares instead, and you keep less of it but pay less cash.
    const deals = Object.fromEntries(required.map((o) => [o.key, { pay: 'shares' as const, share: o.share }]));
    const shares = foundingSums(g, { charter: 'New York', deals });
    expect(shares.cash).toBe(priced(g, LAWYERS_COST) + priced(g, CHARTER_FEE));
    const next = railStep(g, { type: 'organizeShell', name: 'Erie Construction', plan: { charter: 'New York', deals } });
    expect(next.shell!.charter).toBe('New York');
    expect(next.shell!.friends).toHaveLength(required.length);
    expect(ownShare(next.shell!)).toBeCloseTo(1 - shares.given, 6);
    expect(next.cash).toBe(g.cash - shares.cash);
  });

  it('needs no one squared where a general incorporation law stands', () => {
    const g = rich();
    (g.stateLaws ??= {}).Ohio = { incorporation: -1 };
    expect(generalLaw(g, 'Ohio')).toBe(true);
    expect(foundingOffers(g, 'Ohio').some((o) => o.required)).toBe(false);
    expect(foundingSums(g, { charter: 'Ohio' }).squaring).toBe(0);
  });

  it('places shares with members of Congress at the founding, and they keep the story down', () => {
    const g = rich();
    const members = foundingOffers(g, 'Ohio').find((o) => o.kind === 'members')!;
    const next = railStep(g, { type: 'organizeShell', name: 'Crédit Lacustre', plan: { charter: 'Ohio', deals: { [members.key]: { pay: 'shares', share: 0.05 } } } });
    expect(placedIn(next.shell!).congress).toBeCloseTo(0.05, 6);
    next.shell!.exposure = 6;
    const bare = structuredClone(next);
    bare.shell!.placed = {};
    expect(exposeChance(next)).toBeLessThan(exposeChance(bare));
  });

  it('refuses to give away more than the cap at the start', () => {
    const g = rich();
    const deals = Object.fromEntries(foundingOffers(g, 'New York').map((o) => [o.key, { pay: 'shares' as const, share: 0.1 }]));
    expect(foundingSums(g, { charter: 'New York', deals }).problem).toMatch(/no more than/);
  });
});

describe('the company\'s finances', () => {
  function ownRoadWithCompany(plan = {}) {
    let g = rich(2);
    g = railStep(g, { type: 'found', name: 'Lake Erie & Western Railroad', capital: 600_000, publicShares: 6_000 });
    const id = g.founded[0]!.id;
    g = railStep(g, { type: 'organizeShell', name: 'Crédit Lacustre', plan });
    return { g, id };
  }

  it('keeps its capital in a treasury that pays the officers first', () => {
    let { g } = ownRoadWithCompany({ capital: 50_000 });
    expect(g.shell!.treasury).toBe(50_000);
    expect(shellWorth(g)).toBe(50_000);
    g = railStep(g, { type: 'shellHire', role: 'treasurer', pick: 0 });
    const salary = shellCandidates(g, 'treasurer')[0]!.salary;
    const cash = g.cash;
    const shell = g.shell!.treasury!;
    g.projects = [];
    g = run(g, 1);
    expect(g.shell!.treasury).toBeLessThanOrEqual(shell - salary);
    expect(g.shell!.books![g.year]?.salaries ?? g.shell!.books![g.year - 1]?.salaries).toBeGreaterThan(0);
    expect(g.cash).toBeGreaterThan(cash - salary - 1_000_000);
  });

  it('keeps its margin in the treasury when told to, and pays it out as a dividend', () => {
    let { g, id } = ownRoadWithCompany();
    g = railStep(g, { type: 'shellPayout', rule: 'none' });
    g = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit', spec: { ...DEFAULT_SPEC, contractor: 'shell', markup: '20' } });
    const p = g.projects.find((x) => x.railroad === id);
    if (p) g = railStep(g, { type: 'bribe', project: p.id });
    g = run(g, 4);
    const s = g.shell!;
    if (s.exposed || s.profits === 0) return;
    expect(s.paid ?? 0).toBe(0);
    expect(s.treasury).toBeGreaterThan(0);
    const year = Object.values(s.books!).reduce((a, y) => a + y.margin, 0);
    expect(year).toBe(s.profits);
    const cash = g.cash;
    const draw = s.treasury!;
    g = railStep(g, { type: 'shellCapital', amount: -draw });
    expect(g.shell!.treasury).toBe(0);
    expect(g.cash).toBe(cash + draw);
  });

  it('pays capital in, and refuses to draw more than the treasury holds', () => {
    let { g } = ownRoadWithCompany();
    expect(railStep(g, { type: 'shellCapital', amount: -1 })).toBe(g);
    const cash = g.cash;
    g = railStep(g, { type: 'shellCapital', amount: 20_000 });
    expect(g.cash).toBe(cash - 20_000);
    expect(g.shell!.capital).toBe(20_000);
  });

  it('a boss who held shares falls and his books bring the company talk', () => {
    const g0 = rich();
    const deals = Object.fromEntries(foundingOffers(g0, 'New York').filter((o) => o.required).map((o) => [o.key, { pay: 'shares' as const, share: o.share }]));
    let g = railStep(g0, { type: 'organizeShell', name: 'Erie Construction', plan: { charter: 'New York', deals } });
    expect(g.shell!.friends!.some((f) => f.id === 'tweed')).toBe(true);
    g.bosses = { mine: {}, sold: {}, fallen: { tweed: g.year } };
    const talk = g.shell!.exposure;
    g = run(g, 1);
    if (g.shell!.exposed) return;
    expect(g.shell!.friends!.find((f) => f.id === 'tweed')!.fell).toBe(true);
    expect(g.shell!.exposure).toBeGreaterThan(talk + 2);
  });

  it('cuts a friend in after the founding, from your own share', () => {
    let { g } = ownRoadWithCompany();
    const before = ownShare(g.shell!);
    const key = foundingOffers(g, g.shell!.charter!).find((o) => o.kind === 'members')!.key;
    g = railStep(g, { type: 'shellGift', key, share: 0.05 });
    expect(ownShare(g.shell!)).toBeCloseTo(before - 0.05, 6);
  });
});
