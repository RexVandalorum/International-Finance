import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { buildReport } from './report';
import { trunkLines1865 } from './scenarios/trunkLines1865';

describe('shorts in the report', () => {
  it('lists railroad shorts among the holdings and the dealings', () => {
    let g: RailGameState = newRailGame(trunkLines1865.id, 5);
    g = railStep(g, { type: 'endTurn' });
    const id = Object.keys(g.companies).find((k) => railStep(g, { type: 'shortRail', railroad: k, shares: 100 }).railShorts?.[k])!;
    g = railStep(g, { type: 'shortRail', railroad: id, shares: 100 });
    expect(g.railShorts?.[id]?.shares).toBe(100);
    g = railStep(g, { type: 'endTurn' });
    const r = buildReport(g, 3);
    const p = r.positions.find((x) => x.short && x.railroad === id)!;
    expect(p).toBeDefined();
    expect(p.units).toBe(100);
    expect(p.value).toBeCloseTo(-100 * g.companies[id]!.price, 2);
    expect(p.cost).toBeCloseTo(-g.railShorts![id]!.proceeds, 2);
    // Shorts come after what you hold long.
    expect(r.positions.findIndex((x) => x.short)).toBeGreaterThanOrEqual(r.positions.filter((x) => !x.short).length);
    expect(r.dealings.some((d) => d.short && d.side === 'sell' && d.railroad === id)).toBe(true);
    // The account line counts the deposit plus the gain, and says so, since it differs from the holding's gain.
    const s = g.railShorts![id]!;
    const line = r.worthLines.find((l) => l.id === 'railShorts')!;
    expect(line.now).toBeCloseTo(s.deposit + s.proceeds - 100 * g.companies[id]!.price, 2);
    expect(line.tip).toContain(`$${Math.round(s.deposit).toLocaleString('en-US')} put up`);
  });

  it('lists Exchange shorts too', () => {
    let g: RailGameState = railStep(newRailGame(trunkLines1865.id, 5), { type: 'endTurn' });
    g = railStep(g, { type: 'sellShort', id: 'western-union', lots: 2 });
    expect(g.exchange?.short?.['western-union']?.lots).toBe(2);
    const r = buildReport(g, 1);
    const p = r.positions.find((x) => x.short && x.asset === 'western-union')!;
    expect(p.value).toBeLessThan(0);
    expect(p.income).toBeLessThan(0);
    expect(r.dealings.some((d) => d.short && d.name === 'Western Union')).toBe(true);
  });
});
