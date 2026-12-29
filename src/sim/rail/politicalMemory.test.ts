import { describe, expect, it } from 'vitest';
import { billCount } from './billCount';
import { officialsOf } from './charters';
import { PLAYER } from './control';
import { membersMonth, membersOf, type Member } from './members';
import { partiesMonth, houseOf, control } from './parties';
import {
  chooseSpeaker, governorFeels, HALF_LIFE, housePull, keepProblem, manPrice, memberForGovernor, memoryMonth, noteDeed, payManOdds, payManProblem, promiseProblem, pullOn, regard, seatFriends,
} from './politicalMemory';
import { ownerOf, politicianFaces, politiciansIn, politiciansMonth, polKey, recordOf, standingOf, noteMoney } from './politicians';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { stateBills, STATE_SESSION_MONTHS, type StateBill } from './stateBills';

const TRUNK = 'trunk-lines-1865';
function seated(): RailGameState {
  const g = newRailGame(TRUNK, 5);
  g.cash = 5_000_000;
  partiesMonth(g, []);
  membersMonth(g);
  return g;
}
const base = seated();
const fresh = () => structuredClone(base);
const plain = (g: RailGameState, temper: Member['temper'], body = 'Ohio') => membersOf(g, body).find((m) => m.temper === temper && m.role === 'member')!;
const man = (g: RailGameState, id: string, body = 'Ohio') => politiciansIn(g, body).find((p) => p.id === id)!;
const bill = (g: RailGameState, over: Partial<StateBill> = {}): StateBill => {
  const b: StateBill = { id: 'railTax', body: 'Ohio', support: 0, monthsLeft: STATE_SESSION_MONTHS, ...over };
  stateBills(g).open = [b];
  return b;
};
/** Someone with this temper, made if the house has none. */
function withTemper(g: RailGameState, temper: Member['temper']): string {
  const m = plain(g, temper) ?? membersOf(g, 'Ohio').find((x) => x.role === 'member')!;
  g.members!.Ohio!.list.find((x) => x.id === m.id)!.temper = temper;
  return m.id;
}

describe('what a politician remembers', () => {
  it('fades, and an injury lasts longer than a kindness', () => {
    const g = fresh();
    const p = man(g, withTemper(g, 'ambitious'));
    noteDeed(g, p.key, 'kept');
    const kind = regard(g, p);
    g.year += HALF_LIFE.good / 12;
    expect(regard(g, p)).toBeCloseTo(kind / 2);
    const h = fresh();
    noteDeed(h, p.key, 'broken');
    const hurt = regard(h, p);
    h.year += HALF_LIFE.good / 12;
    expect(regard(h, p) / hurt).toBeGreaterThan(0.7);
    expect(standingOf(h, 'Ohio', p).word).toBe('Bears a grudge');
  });

  it('pulls nobody where nothing has been done', () => {
    const g = fresh();
    g.bosses = { mine: {}, sold: {}, fallen: {} };
    for (const p of politiciansIn(g, 'Ohio')) expect(pullOn(g, 'Ohio', p, 1, 1)).toBe(0);
    expect(housePull(g, 'Ohio', 1, 1)).toBe(0);
    expect(governorFeels(g, 'Ohio', 1)).toEqual({ sign: 0 });
  });

  it('makes a paid man vote your side, whichever side that is, and a rival\'s man the other', () => {
    for (const side of [1, -1] as const) {
      const g = fresh();
      const id = withTemper(g, 'venal');
      bill(g, { side });
      const next = railStep(g, { type: 'seeMan', body: 'Ohio', id, move: 'pay' });
      expect(next.cash).toBeLessThan(g.cash);
      expect(ownerOf(next, 'Ohio', man(next, id))?.who).toBe('you');
      const b = next.stateBills!.open[0]!;
      expect(Math.sign(b.support)).toBe(side);
      expect(billCount(next, 'Ohio', b, -1, STATE_SESSION_MONTHS)!.members.find((m) => m.member.id === id)!.vote).toBe(side === 1 ? 'yes' : 'no');
      expect(housePull(next, 'Ohio', side, -1) * side).toBeGreaterThan(0);
    }
    const g = fresh();
    const p = man(g, withTemper(g, 'venal'));
    noteMoney(g, p.key, { what: 'x', amount: 5000, by: 'gould' });
    // A tax on railroads: the rival pays for it, and you are against it.
    expect(pullOn(g, 'Ohio', p, -1, -1)).toBeGreaterThan(0);
    expect(manPrice(g, 'Ohio', p)).toBeGreaterThan(manPrice(fresh(), 'Ohio', p));
  });

  it('has a price for venal men, odds for ambitious ones, and none for the principled', () => {
    const g = fresh();
    expect(payManOdds(g, 'Ohio', man(g, withTemper(g, 'venal')))).toBe(1);
    const a = man(g, withTemper(g, 'ambitious'));
    const odds = payManOdds(g, 'Ohio', a);
    expect(odds).toBeLessThan(1);
    noteDeed(g, a.key, 'broken');
    expect(payManOdds(g, 'Ohio', a)).toBeLessThan(odds);
    const honest = withTemper(g, 'principled');
    expect(payManProblem(g, 'Ohio', honest)).toMatch(/not for sale/);
    expect(promiseProblem(g, 'Ohio', honest)).toBeNull();
    // The pilot is one map: nobody elsewhere can be reached yet.
    expect(payManProblem(newRailGame('indiana-1840', 5), 'Ohio', 'ohio-speaker')).not.toBeNull();
  });

  it('keeps a promise at a cost, or breaks it when the year is up', () => {
    const g = fresh();
    const id = withTemper(g, 'venal');
    const given = railStep(g, { type: 'seeMan', body: 'Ohio', id, move: 'promise' });
    expect(given.cash).toBe(g.cash);
    expect(standingOf(given, 'Ohio', man(given, id)).word).toBe('Has your word');
    expect(keepProblem(given, 'Ohio', id)).toBeNull();
    const kept = railStep(given, { type: 'seeMan', body: 'Ohio', id, move: 'keep' });
    expect(kept.cash).toBeLessThan(given.cash);
    expect(regard(kept, man(kept, id))).toBeGreaterThan(0.4);
    const late = structuredClone(given);
    late.year += 1;
    memoryMonth(late, []);
    expect(recordOf(late, man(late, id)).promise).toBeDefined();
    late.month += 1;
    const mood = late.legislatures!.Ohio!.mood;
    memoryMonth(late, []);
    expect(recordOf(late, man(late, id)).promise).toBeUndefined();
    expect(regard(late, man(late, id))).toBeLessThan(-0.5);
    expect(late.legislatures!.Ohio!.mood).toBeLessThan(mood);
    expect(promiseProblem(late, 'Ohio', id)).not.toBeNull();
    expect(parseSave(stringifySave(late)).politicians).toEqual(late.politicians);
  });

  it('lets old money come out, and the man turns on you', () => {
    const g = fresh();
    const id = withTemper(g, 'ambitious');
    const p = man(g, id);
    noteMoney(g, p.key, { what: 'x', amount: 9000, by: PLAYER, secret: true });
    g.month += 1;
    // Every seed has its own luck, so try seeds until it comes out.
    for (let k = 0; k < 2000 && !recordOf(g, p).money![0]!.out; k++) {
      g.seed = k;
      memoryMonth(g, []);
    }
    expect(recordOf(g, p).money![0]!.out).toBe(true);
    expect(ownerOf(g, 'Ohio', p)?.who).not.toBe('you');
    expect(standingOf(g, 'Ohio', p).word).toBe('Turned on you');
    expect(regard(g, p)).toBeLessThan(0);
  });
});

describe('men who move up', () => {
  it('take their record, their debts and their face to the governor\'s chair', () => {
    const g = fresh();
    politiciansMonth(g);
    const m = g.members!.Ohio!.list[0]!;
    const was = polKey(m.id, m.name);
    noteDeed(g, was, 'favor');
    g.favours = { asks: [], ious: [{ body: 'Ohio', member: m.name, memberId: m.id, left: 9 }], next: 1 };
    const face = politicianFaces(g, 'Ohio')[was]!.portrait!.sitter;
    const gov = officialsOf('Ohio', g).find((o) => o.office === 'governor')!;
    const risen = memberForGovernor(g, 'Ohio', gov.id, m.party, m.temper, 0)!;
    g.officeholders = { ...g.officeholders, [gov.id]: { name: risen.name, temper: risen.temper, party: m.party } };
    const now = man(g, gov.id);
    expect(now.name).toBe(risen.name);
    expect(risen.id).toBe(m.id);
    expect(regard(g, now)).toBeGreaterThan(0);
    expect(standingOf(g, 'Ohio', now).word).toBe('Owes you');
    expect(politicianFaces(g, 'Ohio')[now.key]!.portrait!.sitter).toBe(face);
    expect(politiciansIn(g, 'Ohio').filter((p) => p.name === m.name)).toHaveLength(1);
    expect(memberForGovernor(g, 'Ohio', gov.id, m.party, m.temper, 0.99)).toBeUndefined();
  });

  it('give a house that changes hands a Speaker from its new majority', () => {
    const g = fresh();
    const house = structuredClone(houseOf(g, 'Ohio')!);
    const [a, b] = [control(house).party, control(house).next!];
    const speaker = () => officialsOf('Ohio', g).find((o) => o.office === 'speaker')!;
    const old = speaker().name;
    chooseSpeaker(g, 'Ohio', g.members!.Ohio!, house);
    expect(speaker().name).toBe(old);
    [house.seats[a], house.seats[b]] = [house.seats[b]!, house.seats[a]!];
    chooseSpeaker(g, 'Ohio', g.members!.Ohio!, house);
    expect(speaker().name).not.toBe(old);
    expect(speaker().party).toBe(b);
  });

  it('seat the man you backed under his own name, owing you', () => {
    const g = fresh();
    const m = g.members!.Ohio!.list.at(-1)!;
    g.favours = { asks: [], ious: [
      { body: 'Ohio', member: 'Zebedee Quillfeather', seat: true, party: m.party, left: 30 },
      { body: 'Ohio', member: 'Gone Home', memberId: 'Ohio#999', left: 30 },
    ], next: 1 };
    seatFriends(g, 'Ohio', [m]);
    expect(m.name).toBe('Zebedee Quillfeather');
    expect(g.favours.ious).toHaveLength(1);
    expect(standingOf(g, 'Ohio', man(g, m.id)).word).toBe('Owes you');
    expect(regard(g, man(g, m.id))).toBeGreaterThan(0.5);
  });

  it('sways the very man whose debt you call in', () => {
    const g = fresh();
    const id = withTemper(g, 'ambitious');
    bill(g);
    g.favours = { asks: [], ious: [{ body: 'Ohio', member: man(g, id).name, memberId: id, left: 30 }], next: 1 };
    const next = railStep(g, { type: 'stateBill', body: 'Ohio', move: 'callIn', side: -1 });
    expect(next.stateBills!.open[0]!.swayed).toEqual({ [id]: -1 });
    expect(next.favours!.ious).toHaveLength(0);
  });
});

it('rolls its own dice', () => {
  const g = fresh();
  const s = g.rngState;
  memoryMonth(g, []);
  expect(g.rngState).toBe(s);
});
