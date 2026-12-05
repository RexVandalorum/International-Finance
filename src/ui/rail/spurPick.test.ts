import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf } from '../../sim/rail/railGame';
import { canSpur, pickCity, trackPick, NO_PICK } from './ConstructionMenu';

describe('spur mode for a road with no line', () => {
  it('drops back to a new line when the road has only a charter', () => {
    let g = newRailGame('trunk-lines-1865', 3);
    g.cash = 5_000_000;
    g = railStep(g, { type: 'found', name: 'Lake Erie & Western Railroad', capital: 2_500_000 });
    const id = g.founded[0]!.id;
    const { network } = worldOf(g);
    expect(canSpur(network, id)).toBe(false);
    // Spur mode was left on from another road, with a town picked.
    const left = { ...NO_PICK, road: id, spur: true, to: 'toledo' };
    const pick = trackPick(network, g, left);
    expect(pick.spur).toBe(false);
    expect(pick.to).toBe('');
    // The first click starts an ordinary line.
    expect(pickCity(pick, 'toledo')).toMatchObject({ from: 'toledo', to: '' });
  });

  it('keeps spur mode for a road with track', () => {
    const g = newRailGame('trunk-lines-1865', 3);
    g.companies['harlem']!.controller = 'player';
    g.companies['harlem']!.stakes = {};
    g.holdings['harlem'] = Math.round(g.companies['harlem']!.shares * 0.6);
    const { network } = worldOf(g);
    expect(canSpur(network, 'harlem')).toBe(true);
    const pick = { ...NO_PICK, road: 'harlem', spur: true };
    expect(trackPick(network, g, pick)).toBe(pick);
  });
});
