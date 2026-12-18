import { describe, expect, it } from 'vitest';
import { CHARTER_CREDIT_MAX, CHARTER_CREDIT_MIN, charterBondLimit, charterCredit, roadBondRoom } from './charterCredit';
import { bankOffers, newRailGame, PAR, railStep, type RailGameState } from './railGame';
import { PLAYER } from './control';
import { DEFAULT_SPEC } from './building';
import { trunkLines1865 } from './scenarios/trunkLines1865';

/** A newcomer with no roads, no standing and a clean name. */
function fresh(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
  for (const c of Object.values(g.companies)) if (c.controller === PLAYER) c.controller = 'someone';
  g.notoriety = 0;
  if (g.personal) g.personal.standing = 0;
  if (g.player) g.player.traits = [];
  g.cash = 5_000_000;
  return g;
}

const found = (g: RailGameState, extra: object = {}) => railStep(g, { type: 'found', name: 'Bonded Railroad', capital: 2_000 * PAR, publicShares: 8_000, ...extra });

describe('bonds when chartering a road', () => {
  it('lends any promoter half the share capital, with no line', () => {
    const g0 = fresh();
    expect(charterCredit(g0).multiple).toBe(CHARTER_CREDIT_MIN);
    const id = `own-${g0.nextId}`;
    const g = found(g0);
    expect(charterBondLimit(g, id)).toBe(500_000);
    expect(bankOffers(g, id, 500_000).some((o) => o.offer)).toBe(true);
    expect(bankOffers(g, id, 750_000).every((o) => !o.offer)).toBe(true);
  });

  it('sells the bonds in the found action itself', () => {
    const g0 = fresh();
    const id = `own-${g0.nextId}`;
    const bank = bankOffers(found(g0), id, 500_000).find((o) => o.offer)!.bank.id;
    const g = found(g0, { bonds: { amount: 500_000, bank } });
    expect(g.companies[id]!.bonds).toBe(500_000);
  });

  it('adds construction bonds on the first line, up to five times the capital', () => {
    const g0 = fresh();
    const id = `own-${g0.nextId}`;
    const g = found(g0, { route: { from: 'toledo', to: 'fort-wayne' } });
    const building = g.projects.filter((p) => p.railroad === id).reduce((s, p) => s + p.cost, 0);
    expect(building).toBeGreaterThan(0);
    expect(charterBondLimit(g, id)).toBeCloseTo(Math.min(5_000_000, 500_000 + 0.6 * building));
  });

  it('raises the credit for an established name, never past five times', () => {
    const g = fresh();
    if (g.personal) g.personal.standing = 100;
    if (g.player) g.player.traits = ['banker'];
    expect(charterCredit(g).multiple).toBe(2);
    g.notoriety = 100;
    expect(charterCredit(g).multiple).toBe(CHARTER_CREDIT_MIN);
    const rich = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    expect(charterCredit(rich).multiple).toBeLessThanOrEqual(CHARTER_CREDIT_MAX);
  });

  it('has no limit with your own construction company building the line', () => {
    const g0 = railStep(fresh(), { type: 'organizeShell', name: 'Crédit Lacustre' });
    expect(g0.shell).toBeTruthy();
    const id = `own-${g0.nextId}`;
    const g = found(g0, { route: { from: 'toledo', to: 'fort-wayne', spec: { ...DEFAULT_SPEC, contractor: 'shell', markup: '5' } } });
    expect(g.projects.some((p) => p.railroad === id && p.spec?.contractor === 'shell')).toBe(true);
    expect(charterBondLimit(g, id)).toBe(Infinity);
    expect(bankOffers(g, id, 20_000_000).some((o) => o.offer)).toBe(true);
  });

  it('ends with the charter month', () => {
    const g0 = fresh();
    const id = `own-${g0.nextId}`;
    const g = structuredClone(found(g0));
    g.month = g.month === 12 ? 1 : g.month + 1;
    if (g.month === 1) g.year++;
    expect(charterBondLimit(g, id)).toBeNull();
    expect(roadBondRoom(g, id)).toBe(2_000_000);
  });
});
