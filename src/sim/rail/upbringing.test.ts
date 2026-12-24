import { describe, expect, it } from 'vitest';
import { newRailGame } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { BARON_UPBRINGING, cleanUpbringing, FAMILY, familyIds, SCHOOLING, schoolingIds } from './upbringing';
import { BARON_TRAITS, buildCostTrait, loyaltyTrait } from './traits';
import { enterScenario } from './railGame';
import { fxLines } from './baronFx';
import { tradeEdge } from './backgrounds';

describe('upbringing', () => {
  it('offers each country its own schooling', () => {
    enterScenario(trunkLines1865.id);
    expect(schoolingIds()).not.toContain('cadet');
    expect(familyIds()).toContain('immigrant');
    enterScenario('germany-1844');
    expect(schoolingIds()).toContain('cadet');
    expect(familyIds()).not.toContain('immigrant');
    enterScenario(trunkLines1865.id);
    expect(cleanUpbringing({ schooling: 'cadet', family: 'farm' })).toEqual({ family: 'farm' });
  });

  it('gives every choice an edge and a cost, written plainly', () => {
    for (const c of [...Object.values(SCHOOLING), ...Object.values(FAMILY)]) {
      expect(Object.keys(c.fx).length).toBeGreaterThanOrEqual(2);
      for (const l of fxLines(c.fx)) expect(l).not.toMatch(/[:;]/);
    }
  });

  it('changes play for a baron of your own making', () => {
    const plain = newRailGame(trunkLines1865.id, 1, { name: 'A' });
    const tutored = newRailGame(trunkLines1865.id, 1, { name: 'A', upbringing: { schooling: 'tutors', family: 'oldFamily' } });
    expect(tutored.player!.upbringing).toEqual({ schooling: 'tutors', family: 'oldFamily' });
    expect(tutored.personal!.standing).toBe(plain.personal!.standing + 10);
    const apprentice = newRailGame(trunkLines1865.id, 1, { name: 'A', upbringing: { schooling: 'apprenticed' } });
    expect(buildCostTrait(apprentice)).toBeLessThan(buildCostTrait(plain));
    const street = newRailGame(trunkLines1865.id, 1, { name: 'A', upbringing: { schooling: 'none' } });
    expect(tradeEdge(street)).toBeGreaterThan(tradeEdge(plain));
    const parson = newRailGame(trunkLines1865.id, 1, { name: 'A', upbringing: { family: 'clergy' } });
    expect(loyaltyTrait(parson)).toBeGreaterThan(loyaltyTrait(plain));
  });

  it('gives the barons of history their own childhoods', () => {
    for (const id of Object.keys(BARON_UPBRINGING)) expect(BARON_TRAITS[id]).toBeTruthy();
    const v = newRailGame(trunkLines1865.id, 1, { baron: 'vanderbilt' });
    expect(v.player!.upbringing).toEqual({ schooling: 'townSchool', family: 'farm' });
  });
});
