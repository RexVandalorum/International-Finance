import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { bossesNow, BOSSES, retainBoss, bossesMonth } from './bosses';
import { officialsOf, workOfficial } from './charters';
import { PLAYER } from './control';
import { grantFavour } from './favours';
import { LEGISLATURES } from './politics';
import {
  KEPT, legislators, noteCharterVote, noteMoney, noteRollCall, ownerOf, politicianFaces, politiciansIn, politiciansMonth, polKey, recordOf, standingOf,
} from './politicians';
import { membersMonth, membersOf } from './members';
import { endTurn } from './month';
import { partiesMonth } from './parties';
import { newRailGame, RAIL_SCENARIOS } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import type { Project } from './building';

const TRUNK = 'trunk-lines-1865';
/** A game whose houses have taken their seats. */
function seated() {
  const g = newRailGame(TRUNK, 5);
  partiesMonth(g, []);
  membersMonth(g);
  return g;
}
const find = (g: ReturnType<typeof newRailGame>, body: string, id: string) => politiciansIn(g, body).find((p) => p.id === id)!;

describe('the politicians of a state', () => {
  it('gives every man in every scenario a face, and no two in one state the same', () => {
    for (const sc of RAIL_SCENARIOS) {
      const g = newRailGame(sc.id, 5);
      for (const body of Object.keys(LEGISLATURES)) {
        const men = politiciansIn(g, body);
        const cast = politicianFaces(g, body);
        const faces = men.map((p) => cast[p.key]?.portrait?.sitter);
        expect(faces.every(Boolean), `${sc.id} ${body}`).toBe(true);
        expect(new Set(faces).size, `${sc.id} ${body}`).toBe(men.length);
        expect(new Set(men.map((p) => p.key)).size).toBe(men.length);
      }
    }
  }, 60_000);

  it('lists the governor, Speaker, chairman and bosses before the other members', () => {
    const g = seated();
    const men = politiciansIn(g, 'New York');
    expect(men.slice(0, 3).map((p) => p.title)).toEqual(['Governor', 'Speaker', 'Railroad committee chairman']);
    const bosses = bossesNow(g).filter((id) => BOSSES[id]!.body === 'New York');
    expect(bosses.length).toBeGreaterThan(0);
    expect(men.slice(3, 3 + bosses.length).map((p) => p.id)).toEqual(bosses);
  });

  it('records a bribe taken and a bribe refused, and how each man stands after it', () => {
    const g = seated();
    g.cash = 5_000_000;
    const officials = officialsOf('Ohio', g);
    const venal = officials.find((o) => o.temper === 'venal')!;
    const honest = officials.find((o) => o.temper === 'principled')!;
    g.projects.push({ id: 'p', railroad: 'erie', from: 'a', to: 'b', stage: 'charter', states: ['Ohio'], cost: 100, spent: 0, monthsLeft: 1 } as unknown as Project);
    workOfficial(g, 'p', venal.id, 'bribe', []);
    workOfficial(g, 'p', honest.id, 'bribe', []);
    expect(recordOf(g, find(g, 'Ohio', venal.id)).money).toMatchObject([{ by: PLAYER, what: 'For a charter' }]);
    expect(ownerOf(g, 'Ohio', find(g, 'Ohio', venal.id))?.who).toBe('you');
    expect(standingOf(g, 'Ohio', find(g, 'Ohio', venal.id)).word).toBe('In your pay');
    expect(standingOf(g, 'Ohio', find(g, 'Ohio', honest.id)).word).toBe('Refused you');
    // The charter comes to the vote: the man you paid is for it.
    noteCharterVote(g, g.projects.at(-1)!, 'denied', 'the Erie charter');
    if (venal.office !== 'governor') expect(recordOf(g, find(g, 'Ohio', venal.id)).votes).toMatchObject([{ what: 'The Erie charter', aye: true, want: 1 }]);
  });

  it('keeps a retainer as one entry that grows, and shows whose man a boss is', () => {
    const g = seated();
    g.cash = 5_000_000;
    g.baronCash = {};
    retainBoss(g, 'tweed', []);
    // A stream that never brings him down.
    const calm = { chance: () => false, next: () => 0.5 } as unknown as Rng;
    bossesMonth(g, calm, []);
    g.month += 1;
    bossesMonth(g, calm, []);
    const tweed = find(g, 'New York', 'tweed');
    const money = recordOf(g, tweed).money!;
    expect(money).toHaveLength(1);
    expect(money[0]!.at - money[0]!.from!).toBe(1);
    expect(standingOf(g, 'New York', tweed).word).toBe('In your pay');
    g.bosses!.mine = {};
    g.bosses!.sold.tweed = { baron: 'gould', months: 5 };
    expect(standingOf(g, 'New York', tweed).word).toBe("Gould's man");
  });

  it('counts a boss\'s members as yours while you pay him', () => {
    const g = seated();
    retainBoss(g, 'tweed', []);
    const men = politiciansIn(g, 'New York').filter((p) => ownerOf(g, 'New York', p)?.boss === 'tweed');
    expect(men.length).toBeGreaterThan(0);
    expect(men.every((p) => p.temper !== 'principled' && standingOf(g, 'New York', p).word === 'Yours, by Tweed')).toBe(true);
  });

  it('holds only the latest votes, and calls the roll without touching the dice', () => {
    const g = seated();
    for (let i = 0; i < KEPT + 4; i++) noteRollCall(g, 'Ohio', `Bill ${i}`, 0.2, 1, { want: 1 });
    for (const p of legislators(g, 'Ohio')) expect(recordOf(g, p).votes).toHaveLength(KEPT);
    // A bill nearly everyone wants, and one nobody does.
    noteRollCall(g, 'Ohio', 'Sure', 1, 1);
    noteRollCall(g, 'Ohio', 'Lost', -1, 1);
    for (const p of legislators(g, 'Ohio')) expect(recordOf(g, p).votes!.slice(-2).map((v) => v.aye)).toEqual([true, false]);
    const swayed = legislators(g, 'Ohio')[4]!;
    noteRollCall(g, 'Ohio', 'Swayed', -1, 1, { swayed: { [swayed.id]: 1 } });
    expect(recordOf(g, swayed).votes!.at(-1)!.aye).toBe(true);
  });

  it('ties a favor to the member who asked it', () => {
    const g = seated();
    g.cash = 5_000_000;
    const m = membersOf(g, 'Ohio').find((x) => x.temper !== 'principled' && x.role === 'member')!;
    g.favours = { asks: [{ id: 1, body: 'Ohio', member: m.name, memberId: m.id, kind: 'nephew', months: 2 }], ious: [], next: 2 };
    grantFavour(g, 1, new Rng(1), []);
    const p = find(g, 'Ohio', m.id);
    expect(standingOf(g, 'Ohio', p).word).toBe('Owes you');
    expect(politiciansIn(g, 'Ohio').filter((x) => x.kind === 'owed')).toHaveLength(0);
    expect(recordOf(g, p).money).toHaveLength(1);
  });

  it('sends a man\'s record home with him', () => {
    const g = seated();
    const gov = politiciansIn(g, 'Ohio')[0]!;
    noteMoney(g, gov.key, { what: 'A gift', amount: 5000, by: PLAYER });
    g.officeholders = { ...g.officeholders, [gov.id]: { name: 'New Broom', temper: 'principled' } };
    expect(recordOf(g, politiciansIn(g, 'Ohio')[0]!).money).toBeUndefined();
    politiciansMonth(g);
    expect(g.politicians?.[gov.key]).toBeUndefined();
    expect(polKey(gov.id, 'New Broom')).toBe(politiciansIn(g, 'Ohio')[0]!.key);
  });

  it('is saved and loaded', () => {
    let g = newRailGame(TRUNK, 7);
    for (let i = 0; i < 30; i++) g = endTurn(g);
    expect(Object.values(g.politicians ?? {}).some((r) => r.votes?.length)).toBe(true);
    const back = parseSave(stringifySave(g));
    expect(back.politicians).toEqual(g.politicians);
  }, 60_000);
});
