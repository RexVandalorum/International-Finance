import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { MANIA } from './era';

const SCENARIO = 'trunk-lines-1865';
import { PLAYER } from './control';
import { candidates, constructionFactor, counselWorth, executivesMonth, PATIENCE, POSTS, treasurerDiscount, wreckFactor, type Executive } from './executives';
import { embezzleChance } from './officers';
import { drawTraits, fx, OFFICER_TRAITS, traitsFor, type OfficerTraitId } from './officerTraits';
import { officerName } from './officerNames';

function running(seed = 4): RailGameState {
  const g = newRailGame(SCENARIO, seed);
  g.companies['harlem']!.controller = PLAYER;
  return g;
}

const officer = (post: Executive['post'], traits: OfficerTraitId[], extra: Partial<Executive> = {}): Executive =>
  ({ name: 'Test', post, temper: post === 'treasurer' ? 'sharp' : post === 'counsel' ? 'scrupulous' : 'sound', skill: 0.6, salary: 10_000, patience: PATIENCE, hired: 1850, traits, ...extra });

describe('officer traits', () => {
  it('gives most candidates a trait or two, fitting their post, and never a clashing pair', () => {
    let withTraits = 0;
    let total = 0;
    const base = running();
    for (let year = 1850; year < 1880; year++) {
      const g = { ...base, year };
      for (const post of POSTS) {
        for (const k of candidates(g, 'harlem', post)) {
          total++;
          if (k.traits?.length) withTraits++;
          for (const t of k.traits ?? []) expect(OFFICER_TRAITS[t].posts).toContain(post);
          expect(!(k.traits?.includes('honest') && k.traits.includes('lightFingered'))).toBe(true);
          expect(k.patience).toBeGreaterThanOrEqual(1);
        }
      }
    }
    expect(withTraits / total).toBeGreaterThan(0.6);
  });

  it('keeps American traits off British roads and wartime ones before the war', () => {
    expect(traitsFor('engineer', 1845, MANIA)).not.toContain('westPoint');
    expect(traitsFor('engineer', 1860, SCENARIO)).not.toContain('militaryRailroads');
    expect(traitsFor('engineer', 1866, SCENARIO)).toContain('militaryRailroads');
    const t = drawTraits('superintendent', 1870, SCENARIO, (s) => (s === 'n' ? 0.9 : s === 't0' ? 0 : 0.99));
    expect(t.length).toBeGreaterThan(0);
  });

  it('moves the work of the post the man holds', () => {
    const g = running();
    const c = g.companies['harlem']!;
    c.execs = { engineer: officer('engineer', []) };
    const plainBuild = constructionFactor(c);
    const plainWreck = wreckFactor(c);
    c.execs = { engineer: officer('engineer', ['westPoint']) };
    expect(constructionFactor(c)).toBeLessThan(plainBuild);
    expect(wreckFactor(c)).toBeLessThan(plainWreck);

    c.execs = { treasurer: officer('treasurer', []) };
    const plainBond = treasurerDiscount(c);
    c.treasury = 1_000_000;
    const plainTheft = embezzleChance(c);
    c.execs = { treasurer: officer('treasurer', ['wallStreet']) };
    expect(treasurerDiscount(c)).toBeGreaterThan(plainBond);
    expect(embezzleChance(c)).toBeGreaterThan(plainTheft);
    c.execs = { treasurer: officer('treasurer', ['honest']) };
    expect(embezzleChance(c)).toBe(0);

    c.execs = { counsel: officer('counsel', []) };
    const plainLaw = counselWorth(g, c);
    c.execs = { counsel: officer('counsel', ['bulldog']) };
    expect(counselWorth(g, c)).toBeGreaterThan(plainLaw);
  });

  it('changes patience with overrules', () => {
    expect(fx(officer('president', ['loyal']), 'patience')).toBe(2);
    const g = running();
    g.companies['harlem']!.execs = { president: officer('president', ['thinSkinned'], { temper: 'steady', patience: 1 }) };
    const after = railStep(g, { type: 'setLever', railroad: 'harlem', lever: 'rates', value: 1.1 });
    expect(after.companies['harlem']!.execs?.president).toBeUndefined();
  });

  it('grows an ambitious man and wears down a drinker each January', () => {
    const g = running();
    g.month = 1;
    g.year = 1860;
    g.companies['harlem']!.execs = {
      engineer: officer('engineer', ['ambitious'], { hired: 1855 }),
      superintendent: officer('superintendent', ['bottle'], { temper: 'fair', hired: 1855 }),
    };
    executivesMonth(g, {}, []);
    expect(g.companies['harlem']!.execs!.engineer!.skill).toBeCloseTo(0.63);
    expect(g.companies['harlem']!.execs!.superintendent!.skill).toBeCloseTo(0.56);
  });

  it('names three different men, British on British roads', () => {
    const names = [0, 1, 2].map((i) => officerName(SCENARIO, 'k', i));
    expect(new Set(names.map((n) => n.split(' ').at(-1))).size).toBe(3);
    expect(officerName(MANIA, 'k', 0)).toMatch(/^[A-Z][a-z]+ /);
  });
});

describe('the December 2026 trait edits', () => {
  it('a loyal man is half as likely to go to the papers', async () => {
    const { informOdds } = await import('./complicity');
    expect(informOdds({}, officer('treasurer', ['loyal', 'bookkeeper'], { temper: 'cautious' }))).toBeCloseTo(informOdds({}, officer('treasurer', ['bookkeeper'], { temper: 'cautious' })) * 0.5);
  });

  it('a green hand is a young man', () => {
    expect(OFFICER_TRAITS.greenhorn.age).toEqual([24, 35]);
    expect(drawTraits('engineer', 1870, SCENARIO, () => 0.01, { age: 50, years: 2 })).not.toContain('greenhorn');
  });

  it('a works manager carries a superintendent\'s traits: revenue and the hands\' temper', async () => {
    const { corpSalesFactor } = await import('./corpOfficers');
    const { moraleTarget } = await import('./industry');
    const base = { wages: 'going', hours: 'usual', store: false, safety: 'ordinary', union: undefined, lodge: false } as unknown as Parameters<typeof moraleTarget>[0];
    const pres = officer('president', []);
    expect(corpSalesFactor({ officers: { president: pres, manager: officer('superintendent', ['stickler']) } })).toBeCloseTo(corpSalesFactor({ officers: { president: pres, manager: officer('superintendent', []) } }) * 1.02);
    expect(moraleTarget({ ...base, officers: { manager: officer('superintendent', ['upFromTheRanks']) } })).toBeCloseTo(moraleTarget(base) + 0.05);
  });
});
