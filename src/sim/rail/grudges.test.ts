import { describe, expect, it } from 'vitest';
import { PLAYER, publicShares } from './control';
import { drawsIn, grudge, grudgesMonth, HALF_LIFE, hurt, scoresOf, SORE, unforgiven } from './grudges';
import { AHEAD, against, friendsVotes, LEAGUE_MONTHS, leagueMonth, powers, STRONG, together, TOO_STRONG } from './league';
import { objectivesOf, writtenFor } from './objectives';
import { purseFor } from './purse';
import { newRailGame, railStep, standardRate, worldOf, type RailGameState, type RailNews } from './railGame';
import { choicesOf, mindsMonth, peaceMind, quarrel, votesWanting } from './rivalMind';
import { competitors, rivalMeetings } from './rivals';
import { parseSave, stringifySave } from './saveGame';
import { goalsMonth, OPEN_MONTHS, outOfReach, SHUT_MONTHS } from './secondBest';

const TRUNK = 'trunk-lines-1865';
const OPENING = newRailGame(TRUNK, 1);
const game = () => structuredClone(OPENING);
const man = (g: RailGameState, id: string) => worldOf(g).scenario.barons.find((b) => b.id === id)!;
const pass = (g: RailGameState, months: number) => {
  const at = g.year * 12 + g.month - 1 + months;
  g.year = Math.floor(at / 12);
  g.month = (at % 12) + 1;
};
/** Hand a road to somebody, with a block of its stock from the public. */
const give = (g: RailGameState, road: string, to: string, part: number) => {
  const c = g.companies[road]!;
  delete c.stakes[c.controller];
  c.controller = to;
  if (to === PLAYER) g.holdings[road] = Math.round(c.shares * part);
  else c.stakes[to] = Math.round(c.shares * part);
};
const texts = (news: RailNews[]) => news.map((n) => n.text).join('\n');

describe('what a rival remembers', () => {
  it('fades by half in two years, and is forgotten in the end', () => {
    const g = game();
    const b = man(g, 'garrett');
    hurt(g, 'garrett', 'thomson', 'war', 'baltimore-ohio');
    const fresh = grudge(g, b, 'thomson');
    expect(fresh).toBeGreaterThan(0.3);
    pass(g, HALF_LIFE.bad);
    expect(grudge(g, b, 'thomson')).toBeCloseTo(fresh / 2, 5);
    pass(g, 120);
    grudgesMonth(g, []);
    expect(g.baronGrudges?.garrett).toBeUndefined();
  });

  it('counts the same injury once a year, and adds different ones up', () => {
    const g = game();
    const b = man(g, 'garrett');
    hurt(g, 'garrett', PLAYER, 'war', 'baltimore-ohio');
    const once = grudge(g, b, PLAYER);
    hurt(g, 'garrett', PLAYER, 'war', 'baltimore-ohio');
    expect(grudge(g, b, PLAYER)).toBe(once);
    hurt(g, 'garrett', PLAYER, 'papers');
    expect(grudge(g, b, PLAYER)).toBeGreaterThan(once);
    expect(grudge(g, b, PLAYER)).toBeLessThanOrEqual(1);
  });

  it('weighs more with a proud man, and is softened by a kindness', () => {
    const g = game();
    hurt(g, 'vanderbilt', PLAYER, 'raid', 'hudson-river');
    hurt(g, 'forbes', PLAYER, 'raid', 'michigan-central');
    expect(grudge(g, man(g, 'vanderbilt'), PLAYER)).toBeGreaterThan(grudge(g, man(g, 'forbes'), PLAYER));
    hurt(g, 'forbes', PLAYER, 'sold', 'michigan-central');
    expect(grudge(g, man(g, 'forbes'), PLAYER)).toBeLessThan(0);
    expect(scoresOf(g, man(g, 'forbes'))).toEqual([]);
  });

  it('is nothing against himself or a board, and is kept on every map', () => {
    const g = game();
    hurt(g, 'garrett', 'garrett', 'war', 'baltimore-ohio');
    hurt(g, 'garrett', 'board', 'war', 'baltimore-ohio');
    expect(g.baronGrudges).toBeUndefined();
    const other = newRailGame('south-1865', 1);
    const b = worldOf(other).scenario.barons.find((x) => x.aims && !x.firm)!;
    hurt(other, b.id, PLAYER, 'papers');
    grudgesMonth(other, []);
    expect(other.baronGrudges![b.id]!.hurts[0]!.by).toBe(PLAYER);
    expect(other.baronWatch).toBeDefined();
  });

  it('takes in the loss of a road, to you or to another baron, and the papers say so once', () => {
    const g = game();
    grudgesMonth(g, []);
    give(g, 'erie', PLAYER, 0.4);
    pass(g, 1);
    const news: RailNews[] = [];
    grudgesMonth(g, news);
    expect(grudge(g, man(g, 'drew'), PLAYER)).toBeGreaterThanOrEqual(SORE);
    expect(texts(news)).toContain('Daniel Drew has a score to settle with you for taking the Erie from him.');
    pass(g, 1);
    const later: RailNews[] = [];
    grudgesMonth(g, later);
    expect(later).toEqual([]);
  });

  it('takes in a road another man got to first', () => {
    const g = game();
    grudgesMonth(g, []);
    give(g, 'fort-wayne', 'garrett', 0.3);
    pass(g, 1);
    grudgesMonth(g, []);
    expect(scoresOf(g, man(g, 'thomson'))[0]).toMatchObject({ who: 'garrett', over: 'getting hold of the Fort Wayne before him' });
  });

  it('takes in the block you build up in his road, but not one you had when the watch began', () => {
    const g = game();
    const c = g.companies['hudson-river']!;
    g.holdings['hudson-river'] = Math.round(c.shares * 0.12);
    grudgesMonth(g, []);
    expect(grudge(g, man(g, 'vanderbilt'), PLAYER)).toBe(0);
    pass(g, 1);
    g.holdings['hudson-river'] = Math.round(c.shares * 0.23);
    grudgesMonth(g, []);
    expect(grudge(g, man(g, 'vanderbilt'), PLAYER)).toBeGreaterThan(0);
  });

  it('takes in rates you cut against him, and not rates that have only stood still', () => {
    const g = game();
    const road = 'camden-amboy';
    expect(competitors(g, 'hudson-river').map((k) => k.id)).toContain(road);
    give(g, road, PLAYER, 0.6);
    const mine = () => scoresOf(g, man(g, 'vanderbilt')).find((s) => s.who === PLAYER);
    g.companies[road]!.rateIndex = standardRate(g, road) * 0.85;
    grudgesMonth(g, []);
    pass(g, 1);
    grudgesMonth(g, []);
    expect(mine()).toBeUndefined();
    g.companies[road]!.rateIndex = standardRate(g, road) * 0.75;
    pass(g, 1);
    grudgesMonth(g, []);
    expect(mine()?.over).toBe('cutting rates against his Hudson River');
  });

  it('goes to his heir with his roads, and so do the scores against him', () => {
    const g = game();
    g.year = 1877;
    g.month = 3;
    give(g, 'ny-central', 'wh-vanderbilt', 0.5);
    g.baronGrudges = {
      vanderbilt: { hurts: [{ by: PLAYER, kind: 'chair', at: 1876 * 12, road: 'erie', name: 'Erie' }] },
      gould: { hurts: [{ by: 'vanderbilt', kind: 'chair', at: 1876 * 12, road: 'erie', name: 'Erie' }] },
    };
    grudgesMonth(g, []);
    expect(g.baronGrudges.vanderbilt).toBeUndefined();
    const son = grudge(g, man(g, 'wh-vanderbilt'), PLAYER);
    expect(son).toBeGreaterThan(0.1);
    expect(son).toBeLessThan(0.5);
    expect(g.baronGrudges.gould!.hurts[0]!.by).toBe('wh-vanderbilt');
  });

  it('counts a pool you join for you and one you leave against you', () => {
    const g = game();
    give(g, 'pennsylvania', PLAYER, 0.6);
    g.pools.push({ id: 'poolT', members: ['baltimore-ohio', 'erie'], invited: ['pennsylvania'], formed: { year: 1865, month: 1 } });
    const joined = railStep(g, { type: 'joinPool', pool: 'poolT', railroad: 'pennsylvania' });
    expect(grudge(joined, man(joined, 'garrett'), PLAYER)).toBeLessThan(0);
    const left = railStep(joined, { type: 'leavePool', railroad: 'pennsylvania' });
    expect(grudge(left, man(left, 'garrett'), PLAYER)).toBeGreaterThan(0);
  });
});

describe('what he does about it', () => {
  /** You hold the Camden & Amboy, which meets Vanderbilt's Hudson River at New York, and have done him harm. */
  const sore = () => {
    const g = game();
    give(g, 'camden-amboy', PLAYER, 0.6);
    const calm = structuredClone(g);
    hurt(g, 'vanderbilt', PLAYER, 'war', 'hudson-river');
    hurt(g, 'vanderbilt', PLAYER, 'raid', 'hudson-river');
    return { g, calm };
  };

  it('is readier for a rate war against the man, and says why', () => {
    const { g, calm } = sore();
    const war = (s: RailGameState) => choicesOf(s, man(s, 'vanderbilt')).find((c) => c.deed === 'war' && c.road === 'hudson-river');
    expect(war(g)!.other).toBe('camden-amboy');
    expect(war(g)!.spite).toBe(true);
    expect(war(g)!.why).toBe('He has a score to settle with you for cutting rates against his Hudson River.');
    expect(war(g)!.score).toBeGreaterThan(war(calm)?.score ?? 0);
    expect(war(calm)?.spite).toBeUndefined();
  });

  it('is slower to make peace with him, and has more against his roads in the legislature', () => {
    const { g, calm } = sore();
    expect(peaceMind(g, 'hudson-river', 'camden-amboy', 0.5)).toBeLessThan(peaceMind(calm, 'hudson-river', 'camden-amboy', 0.5));
    expect(quarrel(g, man(g, 'vanderbilt'), 'camden-amboy', ['hudson-river']).why).toContain('He has a score to settle with you');
  });

  it('goes to law when the man holds a block of his road, and your shares lose their vote', () => {
    const { g, calm } = sore();
    const c = g.companies['hudson-river']!;
    g.holdings['hudson-river'] = calm.holdings['hudson-river'] = Math.min(Math.round(c.shares * 0.12), publicShares(g, 'hudson-river'));
    g.baronCash.vanderbilt = calm.baronCash.vanderbilt = 5_000_000;
    expect(choicesOf(calm, man(calm, 'vanderbilt')).some((x) => x.deed === 'suit')).toBe(false);
    expect(choicesOf(g, man(g, 'vanderbilt')).find((x) => x.deed === 'suit')).toMatchObject({ road: 'hudson-river', other: PLAYER });
    const news: RailNews[] = [];
    for (let i = 0; i < 24 && !c.injunction; i++) {
      pass(g, 1);
      g.baronGrudges!.vanderbilt!.hurts.forEach((h) => { h.at += 1; });
      mindsMonth(g, news);
    }
    expect(c.injunction).toMatchObject({ against: PLAYER });
    const told = news.find((n) => n.pop === 'injunction')!;
    expect(told.text).toMatch(/^Cornelius Vanderbilt finds a judge who enjoins your Hudson River shares from voting for 4 months\. He has a score to settle with you/);
  });

  it('draws in for a year when his broker has sold him out', () => {
    const g = game();
    const b = man(g, 'vanderbilt');
    expect(choicesOf(g, b).some((c) => c.deed === 'buy')).toBe(true);
    purseFor(g, 'vanderbilt').called = g.year * 12 + g.month - 1;
    expect(drawsIn(g, b)).toBe('the margin call');
    expect(choicesOf(g, b).filter((c) => ['buy', 'war', 'build', 'lease', 'hold', 'invest'].includes(c.deed))).toEqual([]);
    pass(g, 12);
    expect(drawsIn(g, b)).toBeUndefined();
  });

  it('draws in after losing a road only if he is a careful man', () => {
    const g = game();
    hurt(g, 'forbes', PLAYER, 'chair', 'michigan-central');
    hurt(g, 'vanderbilt', PLAYER, 'chair', 'hudson-river');
    expect(drawsIn(g, man(g, 'forbes'))).toBe('the loss of the Michigan Central');
    expect(drawsIn(g, man(g, 'vanderbilt'))).toBeUndefined();
  });

  it('will not sit in a pool with him', () => {
    const { g } = sore();
    expect(unforgiven(g, ['vanderbilt', PLAYER])).toMatchObject({ who: PLAYER, b: { id: 'vanderbilt' } });
    expect(unforgiven(g, ['vanderbilt', 'thomson'])).toBeUndefined();
  });
});

describe('the next best thing', () => {
  /** Every road but his own held for good by you: there is no way through. */
  const shut = () => {
    const g = game();
    for (const [id, c] of Object.entries(g.companies)) if (c.controller !== 'vanderbilt') give(g, id, PLAYER, 0.55);
    return g;
  };

  it('is out of his reach only while another man holds more than half', () => {
    const g = game();
    const b = man(g, 'vanderbilt');
    give(g, 'ny-central', PLAYER, 0.55);
    expect(outOfReach(g, b, 'ny-central')).toBe(true);
    give(g, 'ny-central', PLAYER, 0.3);
    expect(outOfReach(g, b, 'ny-central')).toBe(false);
    expect(outOfReach(g, b, 'hudson-river')).toBe(false);
  });

  it('leaves him no reason to buy a road he can never carry', () => {
    const g = game();
    const b = man(g, 'vanderbilt');
    g.baronCash.vanderbilt = 20_000_000;
    const buys = () => choicesOf(g, b).some((c) => c.deed === 'buy' && c.road === 'ny-central');
    give(g, 'ny-central', PLAYER, 0.3);
    expect(buys()).toBe(true);
    give(g, 'ny-central', PLAYER, 0.55);
    expect(buys()).toBe(false);
    g.raids.vanderbilt = { target: 'ny-central', months: 3, reported: 1, out: true };
    const news: RailNews[] = [];
    mindsMonth(g, news);
    expect(g.raids.vanderbilt).toBeUndefined();
    expect(texts(news)).toContain('You hold more than half of it.');
  });

  it('is what he turns to after two years, and he goes back when the way opens', () => {
    const g = shut();
    const b = man(g, 'vanderbilt');
    const first = writtenFor(g, b).map((o) => o.label);
    goalsMonth(g, []);
    expect(objectivesOf(g, b).map((o) => o.label)).toEqual(first);
    pass(g, SHUT_MONTHS);
    const news: RailNews[] = [];
    goalsMonth(g, news);
    const now = objectivesOf(g, b).map((o) => o.label);
    expect(now).not.toEqual(first);
    expect(new Set(now).size).toBe(now.length);
    expect(texts(news)).toMatch(/Cornelius Vanderbilt gives up on "One road New York to Chicago"\. You hold the .* too firmly\. He turns to the next best thing, /);
    // It stands in a save.
    const back = parseSave(stringifySave(g));
    expect(objectivesOf(back, man(back, 'vanderbilt')).map((o) => o.label)).toEqual(now);
    for (const c of Object.values(g.companies)) if (c.controller === PLAYER) c.controller = 'board';
    pass(g, 1);
    goalsMonth(g, []);
    expect(objectivesOf(g, b).map((o) => o.label)).toEqual(now);
    pass(g, OPEN_MONTHS);
    const again: RailNews[] = [];
    goalsMonth(g, again);
    expect(objectivesOf(g, b).map((o) => o.label)).toEqual(first);
    expect(texts(again)).toContain('goes back to what he wanted first, "One road New York to Chicago".');
  });
});

describe('a sandbox without the roads of history', () => {
  it('does not have him give up a road that was never there', () => {
    const g = newRailGame(TRUNK, 3, { sandbox: { roads: 0, roadIds: [], cash: 5_000_000, history: 'random', endYear: null } } as never);
    expect(Object.keys(g.companies).length).toBe(0);
    for (const months of [0, SHUT_MONTHS]) {
      pass(g, months);
      goalsMonth(g, []);
    }
    expect(Object.values(g.baronGoals ?? {}).flat()).toEqual([]);
  });
});

describe('barons who act together', () => {
  const strong = () => {
    const g = railStep(game(), { type: 'endTurn' });
    for (const id of ['pennsylvania', 'fort-wayne', 'ny-central', 'michigan-southern', 'cleveland-toledo']) give(g, id, PLAYER, 0.55);
    return g;
  };
  const form = (g: RailGameState) => {
    const news: RailNews[] = [];
    for (let i = 0; i < 120 && !g.league; i++) { pass(g, 1); leagueMonth(g, news); }
    return news;
  };

  it('do so against a man whose roads take far more than the rest, you among them', () => {
    const g = strong();
    // Thomson has lost the Pennsylvania to you. (Since the Detroit and Milwaukee's boats took the Michigan Central's Milwaukee trade, Forbes alone fights you too little to join.)
    hurt(g, 'thomson', PLAYER, 'chair', 'pennsylvania');
    const p = Object.entries(powers(g)).sort((a, b) => b[1] - a[1]);
    expect(p[0]![0]).toBe(PLAYER);
    expect(p[0]![1]).toBeGreaterThan(TOO_STRONG);
    expect(p[0]![1]).toBeGreaterThan(p[1]![1] * AHEAD);
    const news = form(g);
    expect(g.league!.against).toBe(PLAYER);
    expect(g.league!.members.length).toBeGreaterThanOrEqual(2);
    expect(texts(news)).toMatch(/agree to act together against you\. Your roads take \d+% of all the money the railroads earn, and they do not mean to be next\./);
  });

  it('do not at the opening, when nobody is too strong', () => {
    const g = railStep(game(), { type: 'endTurn' });
    form(g);
    expect(g.league).toBeUndefined();
  });

  it('leave each other alone and are readier against him', () => {
    const g = strong();
    give(g, 'camden-amboy', PLAYER, 0.55);
    const calm = structuredClone(g);
    g.league = { against: PLAYER, members: ['garrett', 'vanderbilt'], since: g.year * 12 };
    expect(together(g, 'garrett', 'vanderbilt')).toBe(true);
    expect(against(g, 'garrett', PLAYER)).toBe(true);
    for (const [a, z] of [['garrett', 'vanderbilt'], ['vanderbilt', 'garrett']] as const) {
      const theirs = new Set(Object.keys(g.companies).filter((id) => g.companies[id]!.controller === z));
      expect(choicesOf(g, man(g, a)).filter((c) => (c.deed === 'buy' && theirs.has(c.road)) || (c.deed === 'war' && theirs.has(c.other!)))).toEqual([]);
    }
    const war = (s: RailGameState) => choicesOf(s, man(s, 'vanderbilt')).find((c) => c.deed === 'war' && c.other === 'camden-amboy');
    expect(war(g)!.score).toBeGreaterThan(war(calm)?.score ?? 0);
    expect(war(g)!.why).toBe('It is part of what he and his friends have agreed to do against you.');
  });

  it('vote their shares as one against a baron in the chair', () => {
    const g = game();
    const c = g.companies.erie!;
    const need = votesWanting(g, man(g, 'vanderbilt'), 'erie');
    g.league = { against: 'drew', members: ['garrett', 'vanderbilt'], since: g.year * 12 };
    c.stakes.garrett = Math.round(c.shares * 0.2);
    c.stakes.vanderbilt = Math.round(c.shares * 0.22);
    expect(friendsVotes(g, 'erie', 'vanderbilt')).toBe(c.stakes.garrett);
    expect(votesWanting(g, man(g, 'vanderbilt'), 'erie')).toBeLessThan(need);
    const alone = structuredClone(g);
    delete alone.league;
    g.month = alone.month = c.meetingMonth;
    const news: RailNews[] = [];
    rivalMeetings(g, worldOf(g).scenario, news);
    rivalMeetings(alone, worldOf(alone).scenario, []);
    expect(c.controller).toBe('vanderbilt');
    expect(texts(news)).toContain('The men who act with him voted their shares for him.');
    expect(alone.companies.erie!.controller).toBe('drew');
  });

  it('part when he has been cut down, or after five years, and rest before the next', () => {
    const g = strong();
    g.league = { against: PLAYER, members: ['garrett', 'vanderbilt'], since: g.year * 12 + g.month - 1 };
    const weak = structuredClone(g);
    leagueMonth(g, []);
    expect(g.league).toBeDefined();
    for (const c of Object.values(weak.companies)) if (c.controller === PLAYER) c.controller = 'board';
    weak.companies['cleveland-toledo']!.controller = PLAYER;
    expect(powers(weak)[PLAYER]).toBeLessThan(STRONG / 2);
    const news: RailNews[] = [];
    leagueMonth(weak, news);
    expect(weak.league).toBeUndefined();
    expect(texts(news)).toBe('The understanding between the barons against you is at an end. You are no longer strong enough to frighten anybody.');
    pass(g, LEAGUE_MONTHS);
    leagueMonth(g, []);
    expect(g.league).toBeUndefined();
    expect(g.leagueRest).toMatchObject({ who: PLAYER });
  });
});

describe('a save', () => {
  it('keeps the grudges, the watch and the league, and one from before them loads', () => {
    let g = railStep(game(), { type: 'endTurn' });
    hurt(g, 'garrett', PLAYER, 'papers');
    hurt(g, 'garrett', 'thomson', 'war', 'baltimore-ohio');
    g.league = { against: PLAYER, members: ['garrett', 'vanderbilt'], since: g.year * 12 };
    g.leagueRest = { who: 'thomson', until: g.year * 12 + 9 };
    purseFor(g, 'drew').called = g.year * 12;
    const back = parseSave(stringifySave(g));
    expect(back.baronGrudges).toEqual(g.baronGrudges);
    expect(back.baronWatch).toEqual(g.baronWatch);
    expect(back.league).toEqual(g.league);
    expect(back.leagueRest).toEqual(g.leagueRest);
    expect(back.baronPurse!.drew!.called).toBe(g.year * 12);
    for (const k of ['baronGrudges', 'baronWatch', 'league', 'leagueRest', 'baronGoals'] as const) delete g[k];
    g = parseSave(stringifySave(g));
    const next = railStep(g, { type: 'endTurn' });
    expect(next.baronWatch).toBeDefined();
  });
});
