import { describe, expect, it } from 'vitest';
import { setEra } from './era';
import { CONGRESS, LEGISLATURES } from './politics';
import { BLOC_ORDER, blocShares, hasBlocs } from './blocs';
import { fitMembers, leanCount, memberLean, membersMonth, membersOf, NAMED } from './members';
import { partiesMonth, seatFromRecord, shiftSeats, houseOf, control } from './parties';
import { newRailGame, RAIL_SCENARIOS } from './railGame';
import { endTurn } from './month';
import { parseSave, stringifySave } from './saveGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const TRUNK = trunkLines1865.id;

function seated(seed = 3) {
  setEra(TRUNK);
  const g = newRailGame(TRUNK, seed);
  partiesMonth(g, []);
  membersMonth(g);
  return g;
}

describe('voting blocs', () => {
  it('come out of each state, and sum to the whole house', () => {
    const g = seated();
    for (const body of Object.keys(LEGISLATURES)) {
      const s = blocShares(g, body);
      expect(Object.values(s).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
      for (const b of BLOC_ORDER) expect(s[b], `${body} ${b}`).toBeGreaterThanOrEqual(0);
    }
    // A farm state has more farmers than the great commercial state.
    expect(blocShares(g, 'Indiana').farm).toBeGreaterThan(blocShares(g, 'Massachusetts').farm);
    expect(blocShares(g, 'Massachusetts').trade).toBeGreaterThan(blocShares(g, 'Indiana').trade);
    expect(blocShares(g, 'New York').money).toBeGreaterThan(blocShares(g, 'Vermont').money);
  });

  it('sit on every map, in every house that anyone elected', () => {
    for (const s of RAIL_SCENARIOS) {
      const g = newRailGame(s.id, 1);
      setEra(s.id);
      partiesMonth(g, []);
      membersMonth(g);
      expect(hasBlocs(g), s.id).toBe(true);
      for (const body of Object.keys(LEGISLATURES)) {
        const total = Object.values(blocShares(g, body)).reduce((a, b) => a + b, 0);
        expect(total, `${s.id} ${body}`).toBeCloseTo(1, 6);
        expect(membersOf(g, body).length, `${s.id} ${body}`).toBe(hasBlocs(g, body) ? NAMED : 0);
        expect(new Set(membersOf(g, body).map((m) => m.name)).size, `${s.id} ${body}`).toBe(membersOf(g, body).length);
      }
    }
    setEra(TRUNK);
  });

  it('fill the seat of a member who goes up to be governor', () => {
    const g = seated();
    g.members!.Ohio!.list.pop();
    membersMonth(g);
    expect(membersOf(g, 'Ohio')).toHaveLength(NAMED);
  });
});

describe('named members', () => {
  it('seat a dozen in each house, of the parties that hold its seats', () => {
    const g = seated();
    for (const body of Object.keys(LEGISLATURES)) {
      const list = membersOf(g, body);
      expect(list.length, body).toBe(NAMED);
      expect(new Set(list.map((m) => m.name)).size, body).toBe(NAMED);
      expect(new Set(list.map((m) => m.id)).size, body).toBe(NAMED);
      const house = houseOf(g, body)!;
      for (const m of list) expect(house.seats[m.party] ?? (body !== CONGRESS ? 1 : 0), `${body} ${m.name} ${m.party}`).toBeGreaterThan(0);
      for (const m of list) expect(Math.abs(memberLean(g, body, m))).toBeLessThanOrEqual(1);
      const c = leanCount(g, body);
      expect(c.friendly + c.open + c.hostile).toBe(NAMED);
    }
    const ohio = membersOf(g, 'Ohio');
    expect(ohio[0]!.role).toBe('speaker');
    expect(ohio[1]!.role).toBe('chairman');
    expect(ohio.filter((m) => m.role === 'leader')).toHaveLength(1);
    expect(membersOf(g, CONGRESS).some((m) => m.role === 'speaker')).toBe(false);
  });

  it('keep their seats month to month, and a close race moves only a seat or two', () => {
    const g = seated();
    const before = membersOf(g, 'Pennsylvania').map((m) => m.id);
    membersMonth(g);
    expect(membersOf(g, 'Pennsylvania').map((m) => m.id)).toEqual(before);
    const c = control(houseOf(g, 'Pennsylvania')!);
    shiftSeats(g, 'Pennsylvania', c.party, c.next!, 12);
    fitMembers(g, 'Pennsylvania');
    const after = membersOf(g, 'Pennsylvania').map((m) => m.id);
    expect(after.filter((id) => before.includes(id)).length).toBeGreaterThanOrEqual(NAMED - 3);
  });

  it('turn over at an election, but not all of them', () => {
    const g = seated();
    const before = membersOf(g, 'Ohio').map((m) => m.id);
    g.year += 2;
    seatFromRecord(g, 'Ohio', g.year + 0.9, true);
    g.members!['Ohio']!.at = -1;
    fitMembers(g, 'Ohio');
    const after = membersOf(g, 'Ohio').map((m) => m.id);
    const kept = after.filter((id) => before.includes(id)).length;
    expect(kept).toBeLessThan(NAMED);
    expect(kept).toBeGreaterThanOrEqual(2);
  });

  it('are seated by the month and survive a save', () => {
    setEra(TRUNK);
    let g = newRailGame(TRUNK, 5);
    g = endTurn(g);
    expect(Object.keys(g.members ?? {}).length).toBe(Object.keys(LEGISLATURES).length);
    const back = parseSave(stringifySave(g));
    expect(back.members).toEqual(g.members);
  });
});
