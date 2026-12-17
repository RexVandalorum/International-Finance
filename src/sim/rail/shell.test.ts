import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, survey } from './building';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { auditChance, clawbackFor, CONGRESS_COST, exposeChance, heatOf, INQUIRY_MONTHS, quietFactor, shellCost } from './shell';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** Your own railroad and construction company, with a line building under your company's contract. */
function skimming(markup: string, seed = 2): { game: RailGameState; id: string } | null {
  let g = railStep(newRailGame(SCENARIO, seed), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 600_000, publicShares: 6_000 });
  const id = g.founded[0]!.id;
  g = railStep(g, { type: 'organizeShell', name: 'Crédit Lacustre' });
  g = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit', spec: { ...DEFAULT_SPEC, contractor: 'shell', markup, payment: 'bonds' } });
  g = railStep(g, { type: 'bribe', project: g.projects.find((p) => p.railroad === id)!.id });
  g = run(g, 2);
  return g.projects.some((p) => p.railroad === id && p.stage === 'building') ? { game: g, id } : null;
}

describe('your own construction company', () => {
  it('costs money to organize, and only one at a time', () => {
    const g0 = newRailGame(SCENARIO, 1);
    const price = shellCost(g0);
    const g = railStep(g0, { type: 'organizeShell', name: 'Crédit Lacustre' });
    expect(price).toBeGreaterThan(0);
    expect(g.cash).toBe(g0.cash - price);
    expect(g.shell?.name).toBe('Crédit Lacustre');
    expect(railStep(g, { type: 'organizeShell', name: 'Another' })).toBe(g);
  });

  it('cannot take a contract until it exists', () => {
    let g = railStep(newRailGame(SCENARIO, 1), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 600_000, publicShares: 4_000 });
    const id = g.founded[0]!.id;
    const before = g;
    g = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit', spec: { ...DEFAULT_SPEC, contractor: 'shell', markup: '20' } });
    expect(g).toBe(before);
  });

  it('marks up the contract and pays you the margin', () => {
    const { network } = worldOf({ scenarioId: SCENARIO });
    const honest = survey(network, 'toledo', 'detroit')!;
    const fat = survey(network, 'toledo', 'detroit', { ...DEFAULT_SPEC, contractor: 'shell', markup: '20' })!;
    expect(fat.cost).toBeCloseTo(honest.cost * 1.2, -4);
    const s = skimming('20');
    expect(s).not.toBeNull();
    const cash = s!.game.cash;
    const g = run(s!.game, 2);
    expect(g.shell!.profits).toBeGreaterThan(0);
    expect(g.cash).toBeGreaterThan(cash);
    expect(g.shell!.exposure).toBeGreaterThan(0);
  });

  it('draws more talk the more it takes', () => {
    const modest = skimming('5');
    const outrageous = skimming('35');
    const a = run(modest!.game, 3).shell!;
    const b = run(outrageous!.game, 3).shell!;
    if (!a.exposed && !b.exposed) expect(b.exposure).toBeGreaterThan(a.exposure * 3);
  });

  it('comes down harder the more you took', () => {
    expect(clawbackFor(1.05)).toBeLessThan(clawbackFor(1.35));
    expect(auditChance(1.05)).toBeLessThan(auditChance(1.2));
    expect(heatOf(1.35)).toBeGreaterThan(heatOf(1.1) * 5);
  });

  it('keeps quiet longer with congressmen on the books', () => {
    const s = skimming('35')!;
    const g = run(s.game, 3);
    if (g.shell!.exposed) return;
    const bought = railStep(g, { type: 'shellCongress' });
    expect(bought.cash).toBe(g.cash - CONGRESS_COST);
    // Congressmen on the books cut the talk by two fifths (quietFactor 0.6 with no shares placed).
    expect(quietFactor(bought.shell!)).toBeCloseTo(0.6, 6);
    expect(exposeChance(bought)).toBeCloseTo(exposeChance(g) * 0.6, 6);
  });

  it('breaks as a scandal, and the committee claws the money back', () => {
    let exposedOnce = false;
    for (let seed = 1; seed <= 20 && !exposedOnce; seed++) {
      const s = skimming('35', seed);
      if (!s) continue;
      let g = s.game;
      if (g.shell!.exposed) continue;
      g.shell!.exposure = 200; // the Sun has the books
      const notoriety = g.notoriety;
      const price = g.companies[s.id]!.price;
      g = run(g, 1);
      if (!g.shell!.exposed) continue;
      exposedOnce = true;
      // An investigation the same month can take 25 back off.
      const investigated = g.news.some((n) => /investigates your dealings/.test(n.text));
      expect(g.notoriety + (investigated ? 25 : 0)).toBeGreaterThan(notoriety + 15);
      expect(g.companies[s.id]!.price).toBeLessThan(price);
      expect(g.projects.filter((p) => p.railroad === s.id).every((p) => p.spec?.contractor !== 'shell')).toBe(true);
      // The rest of the line is let to others for cash; stop it, so the treasury shows only what the committee claws back.
      g.projects = g.projects.filter((p) => p.railroad !== s.id);
      const treasury = g.companies[s.id]!.treasury;
      const profits = g.shell!.profits;
      const cash = g.cash;
      g = run(g, INQUIRY_MONTHS);
      expect(g.shell!.inquiry).toBe(0);
      if (profits > 0 && cash > profits) expect(g.companies[s.id]!.treasury).toBeGreaterThan(treasury - 1);
      g.cash = Math.max(g.cash, 1_000_000);
      const fee = shellCost(g);
      const again = railStep(g, { type: 'organizeShell', name: 'Again' });
      expect(again.shell!.name).toBe('Again');
      expect(again.shell!.strikes).toBe(1);
      expect(again.pastShells).toHaveLength(1);
      expect(again.cash).toBe(g.cash - fee);
    }
    expect(exposedOnce).toBe(true);
  });
});
