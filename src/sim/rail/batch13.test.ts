import { describe, expect, it } from 'vitest';
import { bankOffers, newRailGame, PAR, railStep, subscriptionProceeds } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

describe('chartering a railroad in one sitting', () => {
  it('takes the public subscription into the treasury and leaves you the rest of the shares', () => {
    const g = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    const id = `own-${g.nextId}`;
    const next = railStep(g, { type: 'found', name: 'Test Line Railroad', capital: 500_000, home: 'Ohio', publicShares: 5_000 });
    const c = next.companies[id]!;
    expect(c.shares).toBe(10_000);
    expect(next.holdings[id]).toBe(5_000);
    expect(c.treasury).toBe(500_000 + subscriptionProceeds(g, 5_000));
    expect(subscriptionProceeds(g, 5_000)).toBe(5_000 * PAR * 0.95);
    expect(next.cash).toBe(g.cash - 500_000);
  });
  it('refuses a public subscription more than three times your own', () => {
    const g = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    expect(railStep(g, { type: 'found', name: 'Too Public Railroad', capital: 250_000, publicShares: 10_000 })).toBe(g);
  });
  it('files the first line and sells construction bonds against it', () => {
    const g = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    const id = `own-${g.nextId}`;
    const route = { from: 'toledo', to: 'fort-wayne' };
    const plain = railStep(g, { type: 'found', name: 'Wabash Test Railroad', capital: 500_000, home: 'Ohio', publicShares: 5_000 });
    const filed = railStep(plain, { type: 'charter', railroad: id, ...route });
    const offer = bankOffers(filed, id, 1_000_000).find((o) => o.offer)!;
    expect(offer).toBeTruthy();
    const next = railStep(g, { type: 'found', name: 'Wabash Test Railroad', capital: 500_000, home: 'Ohio', publicShares: 5_000, route, bonds: { amount: 1_000_000, bank: offer.bank.id } });
    expect(next.projects.some((p) => p.railroad === id && p.from === 'toledo' && p.to === 'fort-wayne')).toBe(true);
    expect(next.companies[id]!.bonds).toBe(1_000_000);
  });
});
