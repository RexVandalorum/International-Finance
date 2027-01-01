import { describe, expect, it } from 'vitest';
import { keepsOf } from './baronPurse';
import { PLAYER } from './control';
import { purseFor } from './purse';
import { newRailGame, RAIL_SCENARIOS, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { choicesOf, comesOut, mindsMonth, named, quarrel, votesWanting, wantsOf, watched, whyJoin } from './rivalMind';
import { baronActive, baronActivity } from './rivals';
import { parseSave, stringifySave } from './saveGame';

const TRUNK = 'trunk-lines-1865';
const man = (g: RailGameState, id: string) => worldOf(g).scenario.barons.find((b) => b.id === id)!;
const OPENING = newRailGame(TRUNK, 1);
const game = () => structuredClone(OPENING);
const his = (g: RailGameState, id: string) => Object.keys(g.companies).filter((r) => g.companies[r]!.controller === id);
/** Make up the rivals' minds month after month, without the rest of the world, until something is so. */
function until(g: RailGameState, so: (news: RailNews[]) => boolean, months = 120): RailNews[] {
  const news: RailNews[] = [];
  for (let i = 0; i < months && !so(news); i++) {
    g.month += 1;
    if (g.month > 12) { g.month = 1; g.year += 1; }
    mindsMonth(g, news);
  }
  return news;
}

describe('what a rival wants', () => {
  it('follows from his objectives, with the reason', () => {
    const g = game();
    const wants = [...wantsOf(g, man(g, 'thomson'))].sort((a, b) => b[1].value - a[1].value);
    expect(wants[0]![0]).toBe('fort-wayne');
    expect(wants[0]![1].why).toBe('It is the last gap in his line from Philadelphia to Chicago.');
    const v = wantsOf(g, man(g, 'vanderbilt'));
    expect(v.get('ny-central')!.why).toMatch(/^It has \d+ of the [\d,]+ miles still wanting in his line from New York to Chicago\.$/);
    expect(v.has('hudson-river')).toBe(false);
  });

  it('asks for as many shares as would carry the meeting, and none once he has them', () => {
    const g = game();
    const b = man(g, 'thomson');
    const c = g.companies['fort-wayne']!;
    const need = votesWanting(g, b, 'fort-wayne');
    expect(need).toBeGreaterThan(c.shares * 0.1);
    expect(need).toBeLessThanOrEqual(c.shares / 2 + 1);
    c.stakes[b.id] = Math.ceil(c.shares * 0.51);
    expect(votesWanting(g, b, 'fort-wayne')).toBe(0);
  });
});

describe('the moves open to a rival', () => {
  it('come best first, each with a sentence for its reason, and looking changes nothing', () => {
    const g = game();
    const before = JSON.stringify(g);
    for (const b of worldOf(g).scenario.barons.filter((x) => x.aims && !x.firm)) {
      const all = choicesOf(g, b);
      expect(all.map((c) => c.score)).toEqual(all.map((c) => c.score).sort((x, y) => y - x));
      for (const c of all.filter((x) => x.deed !== 'build' && x.deed !== 'hold')) expect(c.why, `${b.id} ${c.deed} ${c.road}`).toMatch(/^[A-Z].*\.$/);
    }
    expect(JSON.stringify(g)).toBe(before);
  });

  it('put the road that closes his line ahead of any other purchase', () => {
    const g = game();
    const buys = choicesOf(g, man(g, 'thomson')).filter((c) => c.deed === 'buy');
    expect(buys[0]!.road).toBe('fort-wayne');
  });

  it('leave out what he cannot pay for', () => {
    const g = game();
    const b = man(g, 'thomson');
    g.baronCash.thomson = 0;
    purseFor(g, 'thomson').loan = 50_000_000;
    expect(choicesOf(g, b).filter((c) => c.deed === 'buy' || c.deed === 'invest' || c.deed === 'hold')).toEqual([]);
  });

  it('put a big idle purse into sound paying roads at about their worth, but not a small one', () => {
    const g = game();
    const b = man(g, 'thomson');
    const sound = Object.entries(g.companies).find(([, c]) => c.dividend / c.price > 0.04 && !c.receivership)?.[0];
    expect(sound).toBeDefined();
    const flushWhy = /more money lying idle than he can use/;
    g.baronCash.thomson = keepsOf(g, b) + 100_000;
    expect(choicesOf(g, b).some((c) => c.deed === 'invest' && flushWhy.test(c.why))).toBe(false);
    g.baronCash.thomson = 80_000_000;
    const invests = choicesOf(g, b).filter((c) => c.deed === 'invest' && flushWhy.test(c.why));
    expect(invests.length).toBeGreaterThan(0);
    expect(invests.every((c) => g.companies[c.road]!.dividend / g.companies[c.road]!.price > 0.035)).toBe(true);
  });

  it('do not include a war for a road that is already at war or in a pool', () => {
    const g = game();
    const b = man(g, 'vanderbilt');
    expect(choicesOf(g, b).some((c) => c.deed === 'war' && c.road === 'hudson-river')).toBe(true);
    g.pools = [{ id: 'p', members: ['hudson-river', 'erie'], invited: [], formed: { year: 1865, month: 1 } }];
    expect(choicesOf(g, b).some((c) => c.deed === 'war' && c.road === 'hudson-river')).toBe(false);
  });
});

describe('a month of decisions', () => {
  it('begins a purchase without telling anyone, unless a man of yours watches his brokers', () => {
    // With money enough, and nobody else in the market, he takes the road he wants most.
    const alone = () => {
      const s = game();
      for (const b of worldOf(s).scenario.barons) if (b.id !== 'thomson') { s.baronCash[b.id] = 0; purseFor(s, b.id).loan = 50_000_000; }
      s.baronCash.thomson = 30_000_000;
      return s;
    };
    const g = alone();
    const news = until(g, () => !!g.raids.thomson);
    expect(g.raids.thomson!.target).toBe('fort-wayne');
    expect(news.some((n) => /Thomson/.test(n.text) && /buy/.test(n.text))).toBe(false);
    expect(baronActivity(g, 'thomson').some((t) => /Buying/.test(t))).toBe(false);

    const w = alone();
    w.agents = { ...w.agents, wire: 'clerk' };
    expect(watched(w, 'thomson')).toBe(true);
    const word = until(w, () => !!w.raids.thomson);
    expect(word.some((n) => n.tip && n.from === 'wire' && /J\. Edgar Thomson's brokers\. He is about to buy Fort Wayne shares.*last gap/.test(n.text))).toBe(true);
    expect(baronActivity(w, 'thomson').some((t) => /Buying Fort Wayne/.test(t))).toBe(true);
  });

  it('watches one man only where he alone is shadowed', () => {
    const g = game();
    g.agents = { ...g.agents, wire: 'courier' };
    expect(watched(g, 'gould')).toBe(false);
    g.agentJobs = [{ job: 'shadow', monthsLeft: 6, target: 'gould' } as never];
    expect(watched(g, 'gould')).toBe(true);
    expect(watched(g, 'drew')).toBe(false);
  });

  it('comes out after some months, or once the block is too big to hide', () => {
    expect(comesOut({ target: 'x', months: 1, reported: 0 }, 0.03)).toBe(false);
    expect(comesOut({ target: 'x', months: 5, reported: 0 }, 0.05)).toBe(true);
    expect(comesOut({ target: 'x', months: 5, reported: 0 }, 0.01)).toBe(false);
    expect(comesOut({ target: 'x', months: 1, reported: 0 }, 0.12)).toBe(true);
  });

  it('gives up when the money is gone, says so, and leaves the road alone for years', () => {
    const g = game();
    const b = man(g, 'thomson');
    g.raids.thomson = { target: 'fort-wayne', months: 10, reported: 1, out: true };
    g.baronCash.thomson = 0;
    purseFor(g, 'thomson').loan = 50_000_000;
    const news: RailNews[] = [];
    mindsMonth(g, news);
    expect(g.raids.thomson).toBeUndefined();
    expect(news.find((n) => n.barons?.includes('thomson'))!.text).toMatch(/gives up buying Fort Wayne shares.*His money has run out\.$/);
    g.baronCash.thomson = 20_000_000;
    purseFor(g, 'thomson').loan = 0;
    expect(choicesOf(g, b).some((c) => c.deed === 'buy' && c.road === 'fort-wayne')).toBe(false);
  });

  it('does not give up with the votes all but in his hands, money or no money', () => {
    const g = game();
    const c = g.companies['fort-wayne']!;
    g.raids.thomson = { target: 'fort-wayne', months: 10, reported: 1, out: true };
    c.stakes.thomson = Math.ceil(c.shares * 0.48);
    g.baronCash.thomson = 0;
    purseFor(g, 'thomson').loan = 50_000_000;
    mindsMonth(g, []);
    expect(g.raids.thomson?.target).toBe('fort-wayne');
  });

  it('opens a rate war with the reason in the news', () => {
    const g = game();
    const news = until(g, (n) => n.some((x) => /opens a rate war/.test(x.text)));
    const war = news.find((n) => /opens a rate war/.test(n.text))!;
    expect(war.barons).toHaveLength(1);
    expect(war.text).toMatch(/to take traffic from the .+?\. [A-Z].+\.$/);
  });

  it('does no more than two things a month for any man', () => {
    const g = game();
    for (let i = 0; i < 60; i++) {
      const was = structuredClone(g.baronMinds ?? {});
      until(g, () => false, 1);
      for (const [id, m] of Object.entries(g.baronMinds ?? {})) {
        const now = Object.entries(m).filter(([k, at]) => !/^(told|gave)/.test(k) && k !== 'build:' && was[id]?.[k] !== at);
        expect(now.length, `${id} ${now.join(' ')}`).toBeLessThanOrEqual(2);
        expect(new Set(now.map(([k]) => k.split(':')[0])).size, `${id} ${now.join(' ')}`).toBe(now.length);
      }
    }
  });
});

describe('his dealings with you', () => {
  it('has the more against your road, the nearer it comes to him', () => {
    const g = game();
    const c = g.companies['fort-wayne']!;
    c.controller = PLAYER;
    const b = man(g, 'thomson');
    const wants = quarrel(g, b, 'fort-wayne', his(g, 'thomson'));
    expect(wants.why).toMatch(/wants the road for himself/);
    g.raids.thomson = { target: 'fort-wayne', months: 2, reported: 0 };
    const buying = quarrel(g, b, 'fort-wayne', his(g, 'thomson'));
    expect(buying.score).toBeGreaterThan(wants.score - 0.01);
    expect(buying.why).toBe('He is buying Fort Wayne shares, and wants them cheap.');
  });

  it('gives a reason for joining two roads', () => {
    const g = game();
    expect(whyJoin(g, man(g, 'thomson'), 'pennsylvania', 'fort-wayne', false)).toMatch(/last gap/);
    expect(whyJoin(g, man(g, 'vanderbilt'), 'hudson-river', 'harlem', true)).toBe('One road costs him less to run than two.');
    expect(named('It is the last gap in his line.', 'Jay Gould')).toBe("It is the last gap in Jay Gould's line.");
  });
});

describe('the rest of the game', () => {
  it('is the same on every map that has rivals', () => {
    for (const { id } of RAIL_SCENARIOS) {
      const g = structuredClone(newRailGame(id, 1));
      const men = worldOf(g).scenario.barons.filter((b) => b.aims && baronActive(g, b));
      for (const b of men) for (const c of choicesOf(g, b)) expect(c.score).toBeGreaterThan(0);
      mindsMonth(g, []);
      // Japan opens with one railroad, and it is the state's.
      if (men.length > 3 && Object.keys(g.companies).length > 3) expect(men.some((b) => choicesOf(g, b).length > 0), id).toBe(true);
    }
  });

  it('keeps what he has done and what is still secret in a save, and loads one from before', () => {
    const g = game();
    g.raids.thomson = { target: 'fort-wayne', months: 3, reported: 0, out: true };
    g.baronMinds = { thomson: { 'buy:fort-wayne': 1865 * 12 } };
    const back = parseSave(stringifySave(g));
    expect(back.baronMinds).toEqual(g.baronMinds);
    expect(back.raids.thomson).toEqual(g.raids.thomson);
    const old = game();
    delete old.baronMinds;
    old.raids.gould = { target: 'erie', months: 2, reported: 0 };
    const next = railStep(parseSave(stringifySave(old)), { type: 'endTurn' });
    expect(next.month).toBe(2);
  });

  it('has a man keep back most of a year of bills', () => {
    const g = game();
    expect(keepsOf(g, man(g, 'gould'))).toBeGreaterThanOrEqual(400_000);
  });
});
