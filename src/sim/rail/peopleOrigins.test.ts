import { describe, expect, it } from 'vitest';
import { drawOrigin, ORIGINS, originOfName, originWeights, type Origin } from './peopleOrigins';
import { officerIdentity } from './officerNames';
import { newOfficerPortrait } from './npcPortraits';
import { PORTRAIT_CATALOG, type CatalogAge } from './portraitCatalog';

const SCENARIOS = ['railway-mania-1844', 'railway-interest-1848', 'ny-central-1853', 'trunk-lines-1865', 'indiana-1840', 'gateway-1847', 'south-1865', 'pacific-race-1864', 'germany-1844'];
const share = (scenario: string, year: number, origins: Origin[]) => {
  const w = originWeights(scenario, year), total = w.reduce((s, [, n]) => s + n, 0);
  return w.filter(([o]) => origins.includes(o)).reduce((s, [, n]) => s + n, 0) / total;
};

describe('names and faces from one origin', () => {
  it('gives every man a face whose ancestry fits the origin of his name', () => {
    for (const scenario of SCENARIOS) for (let k = 0; k < 60; k++) for (let i = 0; i < 3; i++) {
      const who = officerIdentity(scenario, `t|${scenario}|${k}`, i, 1870);
      expect(originOfName(who.name, scenario)).toBe(who.origin);
      const face = newOfficerPortrait(scenario, who, 30 + k % 40)!;
      const sitter = PORTRAIT_CATALOG.find((s) => s.id === face.sitter)!;
      expect(sitter.gender).toBe('male');
      expect(ORIGINS[who.origin].faces).toContain(sitter.ancestry);
    }
  });

  it('has a man of every origin and age a face, and keeps surnames to one origin', () => {
    for (const [origin, spec] of Object.entries(ORIGINS)) for (const age of ['young', 'mature', 'senior'] as CatalogAge[]) {
      expect(PORTRAIT_CATALOG.some((s) => s.gender === 'male' && s.age === age && spec.faces.includes(s.ancestry!)), `${origin} ${age}`).toBe(true);
    }
    const seen = new Map<string, string>();
    for (const [origin, spec] of Object.entries(ORIGINS)) for (const last of spec.last) {
      expect(seen.get(last), last).toBeUndefined();
      seen.set(last, origin);
    }
  });

  it('follows the region and the decade', () => {
    expect(share('indiana-1840', 1840, ['irish', 'german'])).toBeLessThan(0.05);
    expect(share('trunk-lines-1865', 1880, ['irish', 'german'])).toBeGreaterThan(0.15);
    expect(share('south-1865', 1870, ['southern', 'scotsIrish'])).toBeGreaterThan(0.6);
    expect(share('south-1865', 1872, ['freedman'])).toBeGreaterThan(share('south-1865', 1885, ['freedman']));
    expect(share('railway-mania-1844', 1844, ['english', 'scottish'])).toBeGreaterThan(0.9);
    expect(share('ny-central-1853', 1853, ['freedman'])).toBeLessThan(0.01);
    expect(share('germany-1844', 1850, ['reichGerman', 'nobleGerman', 'jewishGerman'])).toBe(1);
  });

  it('spreads a list of candidates over different faces', () => {
    let same = 0;
    for (let k = 0; k < 100; k++) {
      const faces = [0, 1, 2].map((i) => {
        const who = { ...officerIdentity('ny-central-1853', `spread|${k}`, i, 1853), origin: 'yankee' as Origin };
        return newOfficerPortrait('ny-central-1853', who, 45)!.sitter;
      });
      if (new Set(faces).size < 3) same++;
    }
    expect(same).toBe(0);
  });

  it('draws origins as weighted', () => {
    const count = new Map<Origin, number>();
    for (let r = 0; r < 1000; r++) { const o = drawOrigin('indiana-1840', 1840, r / 1000); count.set(o, (count.get(o) ?? 0) + 1); }
    expect(count.get('yankee')!).toBeGreaterThan(count.get('scotsIrish')!);
    expect(count.get('scandinavian') ?? 0).toBe(0);
  });
});
