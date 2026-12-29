import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import {
  anger, backlashMonth, calm, calmCost, calmProblem, CALMS, COST_RISE_MAX, driveOn, heatIn, heatTarget, markup, noteSpend, probeOn, PROBE_MONTHS, SPEND_KEEP,
} from './backlash';
import { officialPrice, officialsOf } from './charters';
import { PLAYER } from './control';
import { moveCost } from './federal';
import { offence } from './legal';
import { projectCost } from './lobbyist';
import { membersMonth, membersOf } from './members';
import { partiesMonth } from './parties';
import { manPrice } from './politicalMemory';
import { noteMoney, politiciansIn, polKey, recordOf } from './politicians';
import { effectiveMood, LEGISLATURES, politicsMonth, sessionPrice } from './politics';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { billBefore, introduceCost } from './stateBills';

function seated(): RailGameState {
  const g = newRailGame('trunk-lines-1865', 5);
  g.cash = 5_000_000;
  partiesMonth(g, []);
  membersMonth(g);
  return g;
}
const base = seated();
const fresh = () => structuredClone(base);
const months = (g: RailGameState, n: number, each?: (g: RailGameState) => void) => {
  const news: RailNews[] = [];
  for (let i = 0; i < n; i++) {
    each?.(g);
    backlashMonth(g, news);
    if (++g.month > 12) { g.month = 1; g.year += 1; }
  }
  return news;
};
const price = LEGISLATURES.Ohio!.price;

describe('what it costs to lean on a house', () => {
  it('rises with what you have spent there, in that house alone, and falls back when you stop', () => {
    const g = fresh();
    const venal = politiciansIn(g, 'Ohio').find((p) => p.kind === 'member' && p.temper !== 'principled')!;
    const all = (s: RailGameState) => [
      moveCost(s, 'dinners', 'Ohio'), projectCost(s, { kind: 'buyVotes', state: 'Ohio' }), manPrice(s, 'Ohio', venal),
      officialPrice(s, officialsOf('Ohio', s)[0]!), introduceCost(s, 'Ohio'), sessionPrice(s, 'Ohio'),
    ];
    const was = all(g);
    const next = moveCost(g, 'dinners', 'Indiana');
    noteSpend(g, 'Ohio', price);
    expect(markup(g, 'Ohio')).toBeCloseTo(1.8);
    all(g).forEach((x, i) => expect(x, String(i)).toBeGreaterThan(was[i]! * 1.5));
    expect(moveCost(g, 'dinners', 'Indiana')).toBe(next);
    noteSpend(g, 'Ohio', price * 50);
    expect(markup(g, 'Ohio')).toBe(1 + COST_RISE_MAX);
    g.backlash!.Ohio!.spent = 1;
    months(g, 12);
    expect(g.backlash!.Ohio!.spent).toBeCloseTo(SPEND_KEEP ** 12);
  });

  it('counts every way of paying, and nothing on the maps without blocs', () => {
    const g = fresh();
    const man = politiciansIn(g, 'Ohio').find((p) => p.kind === 'member' && p.temper === 'venal')
      ?? politiciansIn(g, 'Ohio').find((p) => p.kind === 'member' && p.temper === 'ambitious')!;
    const cost = manPrice(g, 'Ohio', man);
    let paid = railStep(g, { type: 'seeMan', body: 'Ohio', id: man.id, move: 'pay' });
    for (let i = 0; paid.cash === g.cash && i < 40; i++) paid = railStep({ ...g, rngState: i * 7919 + 1 }, { type: 'seeMan', body: 'Ohio', id: man.id, move: 'pay' });
    expect(paid.backlash!.Ohio!.spent).toBeCloseTo(cost / price);
    const bought = railStep(g, { type: 'buyLegislature', legislature: 'Ohio' });
    expect(bought.backlash!.Ohio!.spent).toBeCloseTo(1);
    const other = newRailGame('ny-central-1853', 5);
    noteSpend(other, 'Ohio', 1e6);
    anger(other, 'Ohio', 1);
    backlashMonth(other, []);
    expect(other.backlash).toBeUndefined();
  });
});

describe('a state that has had enough of you', () => {
  it('is left alone until you trouble it', () => {
    const g = fresh();
    months(g, 24);
    expect(g.backlash).toBeUndefined();
  });

  it('grows angry over money, a bad name, high rates and scandals, and cools the house', () => {
    const g = fresh();
    noteSpend(g, 'Ohio', price);
    const quiet = heatTarget(g, 'Ohio').target;
    g.notoriety = 60;
    expect(heatTarget(g, 'Ohio').target).toBeGreaterThan(quiet);
    (g.opinion ??= {}).Ohio = -0.6;
    expect(heatTarget(g, 'Ohio').why.public).toBeGreaterThan(0.3);
    const before = heatIn(g, 'Ohio');
    offence(g, new Rng(1), [], { states: ['Ohio'], severity: 0.4, cause: 'corrupting the legislature' });
    expect(heatIn(g, 'Ohio')).toBeCloseTo(before + 0.2);
    const h = fresh();
    h.backlash = { Ohio: { heat: 0.9, spent: 0 } };
    const calmGame = fresh();
    for (let i = 0; i < 24; i++) { politicsMonth(h, []); politicsMonth(calmGame, []); }
    expect(effectiveMood(h, 'Ohio')).toBeLessThan(effectiveMood(calmGame, 'Ohio') - 0.1);
  });

  it('breaks out sooner or later, in a drive, a committee or a story, and rests after', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const g = fresh();
      g.seed = seed;
      const news = months(g, 36, (s) => { s.notoriety = 80; (s.backlash ??= {}).Ohio ??= { heat: 0.8, spent: 0.5 }; s.backlash.Ohio!.heat = 0.8; s.backlash.Ohio!.spent = 0.5; });
      if (news.some((n) => n.text.includes('reform drive is on in Ohio'))) seen.add('drive');
      if (news.some((n) => n.pop === 'inquiry' && n.reasons!.length > 1)) seen.add('probe');
      if (news.some((n) => n.text.includes('dinner by dinner'))) seen.add('story');
    }
    expect([...seen].sort()).toEqual(['drive', 'probe', 'story']);
  });

  it('a drive brings in a bill, sours the house and works the bill against you', () => {
    let g = fresh();
    for (let seed = 1; !driveOn(g, 'Ohio') && seed < 400; seed++) {
      g = fresh();
      g.seed = seed;
      g.backlash = { Ohio: { heat: 1, spent: 0 } };
      backlashMonth(g, []);
    }
    expect(driveOn(g, 'Ohio')).toBe(true);
    const b = billBefore(g, 'Ohio')!;
    expect(['railTax', 'stockLaw', 'antiPass']).toContain(b.id);
    const support = b.support;
    const mood = g.legislatures.Ohio!.mood;
    backlashMonth(g, []);
    expect(b.support).toBeGreaterThan(support);
    expect(g.legislatures.Ohio!.mood).toBeLessThan(mood);
  });

  it('a committee finds a man you paid, and clears you if there is nothing to find', () => {
    const g = fresh();
    g.notoriety = 20;
    const m = membersOf(g, 'Ohio').find((x) => x.role === 'member')!;
    const p = politiciansIn(g, 'Ohio').find((x) => x.id === m.id)!;
    noteMoney(g, polKey(m.id, m.name), { what: 'To be your man', amount: 4000, by: PLAYER, secret: true });
    g.backlash = { Ohio: { heat: 0.5, spent: 0, probe: PROBE_MONTHS } };
    const clean = structuredClone(g);
    delete clean.politicians;
    months(g, PROBE_MONTHS);
    expect(probeOn(g, 'Ohio')).toBe(false);
    expect(recordOf(g, p).money![0]!.out).toBe(true);
    expect(g.notoriety).toBe(28);
    months(clean, PROBE_MONTHS);
    expect(clean.notoriety).toBe(18);
    expect(heatIn(clean, 'Ohio')).toBeLessThan(0.3);
  });

  it('can be stirred up by a rival with track there, who pays for it', () => {
    let hit: RailNews | undefined;
    for (let seed = 1; !hit && seed < 60; seed++) {
      const g = fresh();
      g.seed = seed;
      const cash = Object.values(g.baronCash).reduce((a, b) => a + b, 0);
      const news = months(g, 24, (s) => { (s.backlash ??= {}).Ohio ??= { heat: 0.3, spent: 0 }; s.backlash.Ohio!.heat = 0.3; });
      hit = news.find((n) => n.text.includes('Anti-Monopoly League'));
      if (hit) {
        expect(g.backlash!.Ohio!.by).toBeTruthy();
        expect(Object.values(g.baronCash).reduce((a, b) => a + b, 0)).toBeLessThan(cash);
      }
    }
    expect(hit).toBeDefined();
  });
});

describe('cooling a state', () => {
  it('good works and a friendly paper take some of it off, each in its time', () => {
    const g = fresh();
    expect(calmProblem(g, 'Ohio', 'works')).toBe('Nobody there is angry with you.');
    g.backlash = { Ohio: { heat: 0.6, spent: 0 } };
    expect(calmProblem(g, 'Ohio', 'papers')).toBe('Hire a newspaper man first.');
    const after = railStep(g, { type: 'calm', body: 'Ohio', move: 'works' });
    expect(after.cash).toBe(g.cash - calmCost(g, 'Ohio', 'works'));
    expect(heatIn(after, 'Ohio')).toBeCloseTo(0.6 - CALMS.works.cool);
    expect(calmProblem(after, 'Ohio', 'works')).toBe('You have given there this year.');
    expect(railStep(after, { type: 'calm', body: 'Ohio', move: 'works' })).toBe(after);
    after.year += 1;
    expect(calmProblem(after, 'Ohio', 'works')).toBeNull();
    let better = 0;
    let worse = 0;
    for (let i = 0; i < 200; i++) {
      const h = structuredClone(g);
      calm(h, 'Ohio', 'papers', new Rng(i * 31 + 7), []);
      if (heatIn(h, 'Ohio') < 0.6) better++;
      else worse++;
    }
    expect(better).toBeGreaterThan(worse * 3);
    expect(worse).toBeGreaterThan(0);
  });

  it('fades by itself once you leave the place alone', () => {
    const g = fresh();
    g.backlash = { Ohio: { heat: 0.3, spent: 0.3 } };
    months(g, 24);
    expect(heatIn(g, 'Ohio')).toBeLessThan(0.15);
  });

  it('is kept in a save, and an old save has none', () => {
    const g = fresh();
    g.backlash = { Ohio: { heat: 0.42, spent: 0.7, drive: 5, by: 'gould', stirred: 22400 }, Indiana: { heat: 0.1, spent: 0, probe: 2, rest: 9, works: 22390 } };
    expect(parseSave(stringifySave(g)).backlash).toEqual(g.backlash);
    delete g.backlash;
    expect(parseSave(stringifySave(g)).backlash).toBeUndefined();
  });
});
