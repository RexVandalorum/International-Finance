import { describe, expect, it } from 'vitest';
import { bondLedger, RETIRE_PREMIUM } from './banks';
import { newRailGame, railStep } from './railGame';
import { BIOGRAPHIES } from '../../ui/rail/biographies';
import { sceneFor } from '../../ui/rail/PixelScenes';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = 'trunk-lines-1865';

function yours(id: string) {
  const g = structuredClone(newRailGame(SCENARIO, 2));
  const c = g.companies[id]!;
  c.controller = 'player';
  c.treasury = 20_000_000;
  return g;
}

describe('the bond ledger', () => {
  it('lists each issue, then the older bonds, adding up to the whole debt and interest', () => {
    let g = yours('ny-central');
    g = railStep(g, { type: 'issueBonds', railroad: 'ny-central', amount: 1_000_000, bank: 'fisk' });
    const c = g.companies['ny-central']!;
    const lines = bondLedger(c);
    expect(lines[0]!.underwriter).toBe('Fisk & Hatch');
    expect(lines[0]!.due!.year).toBe(1865 + 15);
    expect(lines.at(-1)!.index).toBe(-1);
    expect(lines.reduce((s, l) => s + l.amount, 0)).toBeCloseTo(c.bonds, 0);
    expect(lines.reduce((s, l) => s + l.amount * l.rate, 0)).toBeCloseTo(c.bondInterest, 0);
  });

  it('calls bonds in early at a premium, cutting the debt and the interest', () => {
    const g = yours('ny-central');
    const c = g.companies['ny-central']!;
    const next = railStep(g, { type: 'retireBonds', railroad: 'ny-central', issue: -1, amount: 1_000_000 });
    const n = next.companies['ny-central']!;
    expect(n.bonds).toBeCloseTo(c.bonds - 1_000_000, 0);
    expect(n.treasury).toBeCloseTo(c.treasury - 1_000_000 * (1 + RETIRE_PREMIUM), 0);
    expect(n.bondInterest).toBeLessThan(c.bondInterest);
    expect(railStep(g, { type: 'retireBonds', railroad: 'ny-central', issue: -1, amount: c.bonds * 2 })).toBe(g);
    expect(railStep(g, { type: 'retireBonds', railroad: 'erie', issue: -1, amount: 1000 })).toBe(g);
  });
});

describe('biographies and pictures', () => {
  it('has a life of every baron', () => {
    for (const b of trunkLines1865.barons) {
      const bio = BIOGRAPHIES.find((x) => x.id === b.id);
      expect(bio, b.name).toBeDefined();
      expect(bio!.paragraphs.length).toBeGreaterThanOrEqual(2);
      expect(bio!.born).toContain(String(b.born));
    }
  });

  it('finds a picture for the big news', () => {
    expect(sceneFor('The New York legislature grants the charter.', 'politics', true)).toBe('charter');
    expect(sceneFor('You lose the chair of the Erie Railway.', 'control', true)).toBe('lost');
    expect(sceneFor('Your slate wins the annual meeting of the Erie.', 'control', true)).toBe('won');
    expect(sceneFor('The Great Chicago Fire burns for three days.', 'event', false)).toBe('fire');
    expect(sceneFor('Business is brisk.', 'market', false)).toBeNull();
  });
});
