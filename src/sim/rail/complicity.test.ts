import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { PLAYER } from './control';
import { approached, complicityMonth, cover, cutDue, informOdds, INFORM_REFUSED, knowers, misreadOdds, readsLikely, refusers, roadSchemes, talkFactor } from './complicity';
import { corpAccidentFactor, corpCostFactor, corpSalesFactor, corpBondDiscount, corpCandidates, corpClaimFactor, corpOfficeCost, corpOfficersMonth, corpPayroll, corpPostPay, corpStaffSaving, CORP_MIN_PAY, CORP_POSTS, CORP_VACANT_CLAIMS, hireCorp, officersOf, RAIL_AVG_SALARY } from './corpOfficers';
import { candidates, constructionFactor, PATIENCE, POSTS, runningCostFactor, serviceFactor, treasurerDiscount, wreckFactor, type Executive } from './executives';
import { drawBackground, drawTraits, OFFICER_TRAITS, corruptible, upright } from './officerTraits';
import { officerBullets } from './officerBullets';
import { exposureOdds, type Rebate } from './rebates';
import { newRailGame, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function running(seed = 4): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  g.companies['harlem']!.controller = PLAYER;
  g.holdings['harlem'] = Math.round(g.companies['harlem']!.shares * 0.3);
  g.cash = 5_000_000;
  return g;
}

const man = (post: Executive['post'], traits: Executive['traits'], extra: Partial<Executive> = {}): Executive =>
  ({ name: `Test ${post}`, post, temper: post === 'treasurer' ? 'cautious' : post === 'counsel' ? 'scrupulous' : 'sound', skill: 0.6, salary: 12_000, patience: PATIENCE, hired: 1865, age: 45, years: 20, traits, ...extra });

/** A man of this sort whose nature you read right (or, with `wrong`, misread) on the road. */
function readAs(g: RailGameState, post: Executive['post'], traits: Executive['traits'], wrong = false): Executive {
  for (let i = 0; i < 500; i++) {
    const e = man(post, traits, { name: `Test ${post} ${i}` });
    if (readsLikely(g, 'harlem', e) === (corruptible(e) !== wrong)) return e;
  }
  throw new Error('no such man');
}

const deal: Rebate = { id: 1, railroad: 'harlem', city: 'new-york', freight: 'merchandise', cut: 0.2, since: [1865, 1], paid: 50_000 };

describe('officers by age, years and nature', () => {
  it('gives every candidate one to three traits that fit his age and years', () => {
    const base = running();
    for (let year = 1850; year < 1880; year += 3) {
      for (const post of POSTS) {
        for (const k of candidates({ ...base, year }, 'harlem', post)) {
          expect(k.traits?.length ?? 0).toBeGreaterThanOrEqual(1);
          expect(k.traits!.length).toBeLessThanOrEqual(3);
          expect(k.age).toBeGreaterThanOrEqual(27);
          expect(k.years).toBeLessThanOrEqual(k.age! - 18);
          for (const t of k.traits!) {
            const spec = OFFICER_TRAITS[t];
            if (spec.age) expect(k.age! >= spec.age[0] && k.age! <= spec.age[1]).toBe(true);
            if (spec.years) expect(k.years! >= spec.years[0] && k.years! <= spec.years[1]).toBe(true);
          }
          expect(k.traits!.filter((t) => OFFICER_TRAITS[t].source === 'personality')).toHaveLength(1);
        }
      }
    }
  });

  it('marks the green and the old, and describes the man', () => {
    const green = drawTraits('engineer', 1870, SCENARIO, (s) => (s === 'exp' ? 0 : s.startsWith('e') ? 0.5 : 0.99), { age: 28, years: 2 });
    expect(green).toContain('greenhorn');
    const old = drawTraits('treasurer', 1870, SCENARIO, (s) => (s === 'age-t' ? 0 : s === 'exp' ? 0.99 : 0.1), { age: 64, years: 30 });
    expect(old.some((t) => OFFICER_TRAITS[t].source === 'age')).toBe(true);
    const b = drawBackground(() => 0.5);
    expect(b.years).toBeGreaterThan(0);
    const lines = officerBullets(man('engineer', ['riseFromRodman', 'hasHisPrice'], { age: 52, years: 25, temper: 'sound' }));
    expect(lines[0]).toBe('52. Started as a rodman on the survey gangs, 25 years in it');
    expect(lines).toContain('Will keep quiet if he is cut in');
  });

  it('knows who can be bought and who cannot', () => {
    expect(corruptible(man('treasurer', ['hasHisPrice']))).toBe(true);
    expect(corruptible(man('counsel', [], { temper: 'fixer' }))).toBe(true);
    expect(corruptible(man('treasurer', ['honest'], { temper: 'sharp' }))).toBe(false);
    expect(upright(man('president', ['churchman']))).toBe(true);
  });
});

describe('empty offices', () => {
  it('cost a road you run, by the post, and nothing on a road you do not', () => {
    const g = running();
    const c = g.companies['harlem']!;
    const full = Object.fromEntries(POSTS.map((p) => [p, man(p, [])]));
    c.execs = { ...full };
    const filled = { run: runningCostFactor(c), rev: serviceFactor(c), wreck: wreckFactor(c), build: constructionFactor(c), bond: treasurerDiscount(c) };
    for (const post of POSTS) delete c.execs[post];
    // Skill moves these too, so compare against officers with no skill at all.
    c.execs = Object.fromEntries(POSTS.map((p) => [p, man(p, [], { skill: 0 })]));
    const unskilled = { run: runningCostFactor(c), rev: serviceFactor(c), wreck: wreckFactor(c), build: constructionFactor(c) };
    c.execs = {};
    expect(runningCostFactor(c)).toBeGreaterThan(unskilled.run);
    expect(serviceFactor(c)).toBeLessThan(unskilled.rev);
    expect(wreckFactor(c)).toBeGreaterThan(unskilled.wreck);
    expect(constructionFactor(c)).toBeGreaterThan(unskilled.build);
    expect(treasurerDiscount(c)).toBeLessThan(filled.bond);
    const rival = g.companies['erie']!;
    rival.execs = {};
    expect(treasurerDiscount(rival)).toBe(0);
  });
});

describe('officers and the back room', () => {
  it('finds the schemes on a road and the men who know of them', () => {
    const g = running();
    const c = g.companies['harlem']!;
    c.execs = { treasurer: man('treasurer', ['hasHisPrice']), president: man('president', ['churchman']), engineer: man('engineer', []) };
    expect(roadSchemes(g, 'harlem')).toEqual([]);
    c.cooked = 4;
    g.rebates = { deals: [deal], next: 2 };
    expect(roadSchemes(g, 'harlem')).toEqual(['books', 'rebates']);
    expect(knowers(g, 'harlem', 'books').map((k) => k.post).sort()).toEqual(['president', 'treasurer']);
  });

  it('a bought man covers for it, an upright one makes it harder to hide', () => {
    const g = running();
    const c = g.companies['harlem']!;
    g.rebates = { deals: [deal], next: 2 };
    c.execs = {};
    const bare = exposureOdds(g, deal);
    c.execs = { treasurer: readAs(g, 'treasurer', ['hasHisPrice']) };
    expect(cover(g, 'harlem', 'rebates')).toBe(1);
    c.officerCut = true;
    expect(cover(g, 'harlem', 'rebates')).toBeLessThan(1);
    expect(exposureOdds(g, deal)).toBeLessThan(bare);
    c.execs = { treasurer: man('treasurer', ['honest']) };
    expect(exposureOdds(g, deal)).toBeGreaterThan(bare);
  });

  it('a bought man keeps quiet only while he is paid; an upright one is likeliest to talk', () => {
    const crook = man('treasurer', ['hasHisPrice']);
    const plain = man('treasurer', []);
    const saint = man('treasurer', ['honest']);
    expect(informOdds({ officerCut: true }, crook)).toBe(0);
    expect(informOdds({ officerCut: true, cutUnpaid: true }, crook)).toBeGreaterThan(informOdds({}, plain));
    expect(informOdds({}, saint)).toBeGreaterThan(informOdds({}, crook));
    expect(informOdds({}, man('treasurer', ['honest', 'loyal']))).toBeLessThan(informOdds({}, saint));
  });

  it('pays the cut from your pocket while a scheme runs, and an upright man takes it to the papers', () => {
    let g = running();
    g = railStep(g, { type: 'setOfficerCut', railroad: 'harlem', on: true });
    const c = g.companies['harlem']!;
    c.execs = { treasurer: readAs(g, 'treasurer', ['hasHisPrice']) };
    c.cooked = 6;
    const due = cutDue(g, 'harlem');
    expect(due).toBe(500);
    const cash = g.cash;
    const books = { books: () => { c.cooked = 0; }, rebates: () => {}, ring: () => {}, judge: () => {} };
    complicityMonth(g, new Rng(1), [], books, (id) => id);
    expect(g.cash).toBe(cash - due);
    expect(c.execs.treasurer).toBeDefined();

    // An honest president, given years to do it, goes to the papers.
    c.execs.president = man('president', ['honest']);
    const news: { text: string }[] = [];
    for (let m = 0; m < 240 && c.execs.president; m++) {
      g.month = (m % 12) + 1;
      g.year = 1865 + Math.floor(m / 12);
      c.cooked = 6;
      complicityMonth(g, new Rng(m), news as never, books, (id) => id);
    }
    expect(c.execs.president).toBeUndefined();
    expect(c.cooked).toBe(0);
    expect(news.some((n) => /papers/.test(n.text))).toBe(true);
  });
});

describe('sounding men out for a cut', () => {
  it('approaches only the men read as likely, and a detective and attorney sharpen the read', () => {
    const g = running();
    expect(misreadOdds(g)).toBeCloseTo(0.25);
    g.agents = { detective: 'captain' };
    const withDetective = misreadOdds(g);
    expect(withDetective).toBeLessThan(0.25);
    g.agents = { detective: 'captain', attorney: 'nassau' };
    expect(misreadOdds(g)).toBeLessThan(withDetective);
    expect(talkFactor(g)).toBeLessThan(1);
    // Over many men the read is mostly right, and wrong about as often as it says.
    g.agents = undefined;
    let wrong = 0;
    for (let i = 0; i < 400; i++) {
      const crook = man('treasurer', ['hasHisPrice'], { name: `Crook ${i}` });
      const saint = man('treasurer', ['honest'], { name: `Saint ${i}` });
      if (!readsLikely(g, 'harlem', crook)) wrong++;
      if (readsLikely(g, 'harlem', saint)) wrong++;
    }
    expect(wrong / 800).toBeGreaterThan(0.08);
    expect(wrong / 800).toBeLessThan(0.25);
  });

  it('leaves an upright man alone unless misread, and a misread one turns it down and is likelier to talk', () => {
    const g = running();
    const c = g.companies['harlem']!;
    c.cooked = 6;
    c.officerCut = true;
    const saint = readAs(g, 'president', ['honest']);
    const crook = readAs(g, 'treasurer', ['hasHisPrice']);
    c.execs = { president: saint, treasurer: crook };
    expect(approached(g, 'harlem').map((k) => k.e.name)).toEqual([crook.name]);
    expect(cutDue(g, 'harlem')).toBe(500);
    const misread = readAs(g, 'president', ['honest'], true);
    c.execs.president = misread;
    expect(refusers(g, 'harlem').map((k) => k.e.name)).toEqual([misread.name]);
    expect(cutDue(g, 'harlem')).toBe(500);
    expect(informOdds(c, misread, true)).toBeCloseTo(informOdds(c, misread, false) * INFORM_REFUSED);
    const news: { text: string }[] = [];
    complicityMonth(g, new Rng(1), news as never, { books: () => {}, rebates: () => {}, ring: () => {}, judge: () => {} }, (id) => id);
    expect(c.cutRefused).toContain(misread.name);
    expect(news.some((n) => n.text.includes('turns it down'))).toBe(true);
  });

  it('passes over a man who has his price when he is misread, and he stays unpaid', () => {
    const g = running();
    const c = g.companies['harlem']!;
    c.cooked = 6;
    c.officerCut = true;
    const missed = readAs(g, 'treasurer', ['hasHisPrice'], true);
    c.execs = { treasurer: missed };
    expect(cutDue(g, 'harlem')).toBe(0);
    expect(informOdds(c, missed, false)).toBeGreaterThan(0);
    expect(cover(g, 'harlem', 'books')).toBe(1);
  });

  it('a detective and attorney make every man less likely to talk', () => {
    const plain = man('treasurer', []);
    expect(informOdds({}, plain, false, 0.5)).toBeCloseTo(informOdds({}, plain) * 0.5);
  });
});

describe('treasurer and counsel for works and lines', () => {
  it('costs the takings and the claims where an office is empty', () => {
    const empty = { officers: {} };
    expect(corpOfficeCost(empty, 100_000)).toBeCloseTo(1_500);
    expect(corpSalesFactor(empty)).toBeLessThan(1);
    expect(corpCostFactor(empty)).toBeGreaterThan(1);
    expect(corpAccidentFactor(empty)).toBeGreaterThan(1);
    const run = { officers: { president: man('president', [], { skill: 0.8 }), manager: man('superintendent', [], { skill: 0.8 }) } };
    expect(corpSalesFactor(run)).toBeGreaterThan(1);
    expect(corpCostFactor(run)).toBeLessThan(1);
    expect(corpAccidentFactor(run)).toBeLessThan(1);
    expect(corpClaimFactor(empty)).toBe(CORP_VACANT_CLAIMS);
    expect(corpBondDiscount(empty)).toBeLessThan(0);
    const full = { officers: { treasurer: man('treasurer', [], { skill: 0.8, salary: 6_000 }), counsel: man('counsel', [], { skill: 0.8, salary: 6_000 }) } };
    expect(corpOfficeCost(full, 100_000)).toBeCloseTo(1_000);
    expect(corpClaimFactor(full)).toBeLessThan(1);
    expect(corpBondDiscount(full)).toBeGreaterThan(0);
  });

  it('hires and dismisses a works treasurer', () => {
    let g = running();
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    const id = g.industries![0]!.id;
    expect(corpCandidates(g, 'works', id, 'manager')[0]!.post).toBe('superintendent');
    const k = corpCandidates(g, 'works', id, 'treasurer');
    expect(k).toHaveLength(3);
    expect(k[0]!.salary).toBeLessThan(candidates(g, 'harlem', 'treasurer')[0]!.salary + 1);
    g = railStep(g, { type: 'hireCorpOfficer', kind: 'works', id, post: 'treasurer', candidate: 0 });
    expect(officersOf(g, 'works', id)?.treasurer?.name).toBe(k[0]!.name);
    expect(railStep(g, { type: 'hireCorpOfficer', kind: 'works', id, post: 'treasurer', candidate: 1 })).toBe(g);
    const treasury = g.industryCos![0]!.treasury;
    g = railStep(g, { type: 'fireCorpOfficer', kind: 'works', id, post: 'treasurer' });
    expect(officersOf(g, 'works', id)?.treasurer).toBeUndefined();
    expect(g.industryCos![0]!.treasury).toBeLessThan(treasury);
  });

  it('pays officers on the company\'s scale and takes it off the wage bill', () => {
    const small = { kind: 'sawmill' as const, size: 0 };
    const great = { kind: 'colliery' as const, size: 3 };
    expect(corpPostPay(small)).toBe(Math.max(CORP_MIN_PAY, corpPayroll(small) * 0.032));
    expect(corpPostPay(great)).toBeGreaterThan(corpPostPay(small) * 5);
    expect(corpPostPay(great)).toBeLessThanOrEqual(RAIL_AVG_SALARY);
    // A full slate of average men nets out against the wage bill.
    const slate = Object.fromEntries(CORP_POSTS.map((p) => [p, man('treasurer', [], { salary: corpPostPay(great) })]));
    expect(corpStaffSaving({ ...great, officers: slate }) * 12).toBeCloseTo(4 * corpPostPay(great));
    expect(corpOfficeCost({ officers: slate }, 0)).toBeCloseTo(corpStaffSaving({ ...great, officers: slate }));
    expect(corpStaffSaving({ ...great, officers: {} })).toBe(0);
  });

  it('asks a small works less than a great one, and rescales men hired at the old pay', () => {
    let g = running();
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    const w = g.industries![0]!;
    const k = corpCandidates(g, 'works', w.id, 'president');
    const avg = k.reduce((s, e) => s + e.salary, 0) / 3;
    expect(avg).toBeLessThan(corpPostPay(w, g.costLevel) * 1.6);
    expect(avg).toBeGreaterThan(corpPostPay(w, g.costLevel) * 0.5);
    // An old save: a man at 40% of railroad pay and no officerPay mark.
    const old = structuredClone(g);
    const ow = old.industries![0]!;
    ow.officers = { counsel: man('counsel', [], { salary: 6_400 }) };
    corpOfficersMonth(old, []);
    expect(ow.officerPay).toBe(1);
    expect(ow.officers.counsel!.salary).toBeCloseTo(corpPostPay(ow, old.costLevel), -2);
    expect(hireCorp(old, 'works', ow.id, 'president', 0)).toBe(true);
  });
});
