import { worldOf, type RailGameState } from './railGame';
import { CONGRESS, LEGISLATURES } from './politics';
import { officialsOf, type Office, type Temper } from './charters';
import { control, houseOf, PARTIES, ranked, type House } from './parties';
import { BLOC_ORDER, blocShares, hasBlocs, partyAffinity, type BlocId } from './blocs';
import { officerName } from './officerNames';
import { opinionIn } from './opinion';
import { mapStates } from './politics';
import { chooseSpeaker, seatFriends } from './politicalMemory';
import { driveOn, DRIVE_RETIRE } from './backlash';
import { ownerOf, polKey } from './politicians';
import { blocRail, blocsVote } from './blocTimes';
import { eraOf, familyName, onEra, refill } from './era';
import { joinedIn, officeSits, roleTitles } from './politicsAbroad';

// The named members of a house (roadmap step 7.1). A house of a hundred men
// is counted by party and bloc; the dozen who matter have names: the Speaker
// and the chairman of the railroad committee, the two floor leaders, and the
// men in between whose votes go one way or the other. Each keeps his seat
// until an election turns him out or he goes home, so a man you know this
// session is the same man the next. For now they are only shown: no bill and
// no move reads them yet. Their memory and their votes come in 7.2 and 7.3.

export type MemberRole = 'speaker' | 'chairman' | 'leader' | 'minority' | 'member';

export interface Member {
  /** Stable for as long as he sits: the official's id for the Speaker and chairman. */
  id: string;
  name: string;
  party: string;
  bloc: BlocId;
  role: MemberRole;
  /** The town he sits for. */
  home: string;
  /** The year he took his seat. */
  since: number;
  /** Venal men stay bought, ambitious ones go with the public, principled ones are not for sale. */
  temper: Temper;
  /** His own lean toward the railroads, before bloc and party, -0.2 to 0.2. */
  own: number;
}

/** The members of one house as this game seated them. */
export interface HouseMembers {
  /** The house's record entry (parties.ts House.at) when they were last fitted: a new one is an election. */
  at: number;
  /** Its seats when last fitted, to see a close race or a bolt. */
  sig: string;
  /** Named members other than the Speaker and the chairman, who come from the officials. */
  list: Member[];
  /** The next number for a new member's id. */
  next: number;
}

/** Named members in a house, Speaker and chairman among them. */
export const NAMED = 12;
/** Of the named members not in office, the share who go home at an election even when their party holds the seat. */
export const RETIRE = 0.25;

/** Where the men of a party went when it broke up or changed its name. They kept their seats under the new one. */
export const JOINED: Record<string, string> = { U: 'R', Opp: 'R', W: 'R', NR: 'W', AM: 'W', FS: 'R', LP: 'FS', KN: 'R', LR: 'R', C: 'D', AX: 'D', G: 'D' };

/** The party a man sits for in a house now: his own, or the one it went into. */
export function partyNow(house: Pick<House, 'seats'>, party: string): string {
  let p = party;
  const joined = joinedIn(eraOf(), JOINED);
  for (let i = 0; i < 4 && !house.seats[p] && joined[p]; i++) p = joined[p]!;
  return house.seats[p] ? p : party;
}

export const ROLE_TITLE: Record<MemberRole, string> = {
  speaker: 'Speaker',
  chairman: 'Railroad committee chairman',
  leader: 'Majority leader',
  minority: 'Minority leader',
  member: 'Member',
};

const AMERICAN_ROLES = { ...ROLE_TITLE };
onEra((id) => refill(ROLE_TITLE, roleTitles(id, AMERICAN_ROLES)));

/** The officials of a state who sit in its house. */
const sitting = (state: RailGameState, body: string) => (body === CONGRESS ? [] : officialsOf(body, state).filter((o) => officeSits(state.scenarioId, o.office)));

function hash(...parts: (string | number)[]): number {
  let x = 2166136261;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

const sigOf = (h: House) => ranked(h.seats).map(([k, n]) => `${k}${n}`).join(' ');

/** Whole slots for each party out of n, by the largest remainder. */
function apportion(seats: Record<string, number>, n: number): Record<string, number> {
  const r = ranked(seats);
  const of = r.reduce((a, [, v]) => a + v, 0) || 1;
  const raw = r.map(([k, v]) => [k, (v / of) * n] as const);
  const out: Record<string, number> = Object.fromEntries(raw.map(([k, v]) => [k, Math.floor(v)]));
  let left = n - Object.values(out).reduce((a, b) => a + b, 0);
  for (const [k] of [...raw].sort((a, b) => (b[1] % 1) - (a[1] % 1))) {
    if (left <= 0) break;
    out[k]! += 1;
    left -= 1;
  }
  return out;
}

/** The towns a house's members can sit for, largest first. */
function homesOf(state: RailGameState, body: string): string[] {
  const { network } = worldOf(state);
  const on = body === CONGRESS ? mapStates(state.scenarioId) : null;
  return [...network.cities.values()]
    .filter((c) => !c.edge && (body === CONGRESS ? !!LEGISLATURES[c.state] && (!on || on.has(c.state)) : c.state === body))
    .sort((a, b) => b.population - a.population)
    .map((c) => c.name);
}

function pickBloc(state: RailGameState, body: string, party: string, roll: number): BlocId {
  const shares = blocShares(state, body);
  const w = BLOC_ORDER.map((b) => shares[b] * partyAffinity(party, b, state.scenarioId));
  const total = w.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  for (let i = 0; i < w.length; i++) {
    acc += w[i]! / total;
    if (roll < acc) return BLOC_ORDER[i]!;
  }
  return 'farm';
}

function newMember(state: RailGameState, body: string, party: string, n: number, taken: Set<string>, homes: string[]): Member {
  const key = `member|${state.seed}|${body}|${n}`;
  // No two named men of a house share a surname, so the papers can tell them apart.
  const last = familyName;
  let name = officerName(state.scenarioId, key, 0, state.year);
  for (let i = 1; taken.has(last(name)) && i < 12; i++) name = officerName(state.scenarioId, key, i, state.year);
  taken.add(last(name));
  const t = hash(key, 'temper');
  // A home town weighted to the larger places: a city sends more members.
  const home = homes.length ? homes[Math.floor(hash(key, 'home') ** 2 * homes.length)]! : body;
  return {
    id: `${body}#${n}`, name, party, role: 'member', home, since: state.year,
    bloc: pickBloc(state, body, party, hash(key, 'bloc')),
    temper: t < 0.35 ? 'venal' : t < 0.75 ? 'ambitious' : 'principled',
    own: Math.round((hash(key, 'own') - 0.5) * 40) / 100 + 0,
  };
}

/** Odds a man goes home at an election: longer odds for one in your pay when a reform drive is on. */
function retires(state: RailGameState, body: string, m: Member): number {
  if (!driveOn(state, body)) return RETIRE;
  const p = { id: m.id, key: polKey(m.id, m.name), kind: 'member', name: m.name, title: '', temper: m.temper } as const;
  return ownerOf(state, body, p)?.who === 'you' ? DRIVE_RETIRE : RETIRE;
}

/**
 * Seat or refit a house's named members to its seats. At an election some go
 * home and the parties that lost seats lose men; the newcomers are drawn from
 * the parties that won them. Mutates the state.
 */
export function fitMembers(state: RailGameState, body: string): void {
  const house = houseOf(state, body);
  if (!house) return;
  const all = (state.members ??= {});
  const was = all[body];
  const sig = sigOf(house);
  // A man who has gone up to be governor leaves a seat to fill.
  if (was && was.sig === sig && was.at === house.at && was.list.length >= NAMED - sitting(state, body).length) return;
  const election = !!was && was.at !== house.at;
  if (election) blocsVote(state, body);
  // A party that has gone takes nobody home with it: its men sit for the party it went into.
  if (was && election) for (const m of was.list) m.party = partyNow(house, m.party);
  // A house that has changed hands takes a new Speaker from its majority.
  if (was && election && body !== CONGRESS && officeSits(state.scenarioId, 'speaker')) chooseSpeaker(state, body, was, house);
  const officers = sitting(state, body).length;
  const slots = apportion(house.seats, Math.max(0, NAMED - officers));
  const keep: Member[] = [];
  let next = was?.next ?? 0;
  for (const [party, n] of Object.entries(slots)) {
    const stay = (was?.list ?? [])
      .filter((m) => m.party === party && !(election && hash(m.id, state.year, 'home') < retires(state, body, m)))
      .sort((a, b) => a.since - b.since)
      .slice(0, n);
    keep.push(...stay);
  }
  const taken = new Set([...keep.map((m) => m.name), ...officialsOf(body, state).map((o) => o.name)].map(familyName));
  const homes = homesOf(state, body);
  const fresh: Member[] = [];
  for (const [party, n] of Object.entries(slots)) {
    for (let have = keep.filter((m) => m.party === party).length; have < n; have++) {
      const m = newMember(state, body, party, next++, taken, homes);
      keep.push(m);
      fresh.push(m);
    }
  }
  // The floor leaders: the longest-sitting man of the majority and of the party next in size.
  const c = control(house);
  for (const m of keep) m.role = 'member';
  const lead = keep.filter((m) => m.party === c.party).sort((a, b) => a.since - b.since)[0];
  if (lead) lead.role = 'leader';
  const minor = keep.filter((m) => m.party === c.next).sort((a, b) => a.since - b.since)[0];
  if (minor) minor.role = 'minority';
  const order: Record<MemberRole, number> = { speaker: 0, chairman: 1, leader: 2, minority: 3, member: 4 };
  keep.sort((a, b) => order[a.role] - order[b.role] || a.since - b.since || a.id.localeCompare(b.id));
  all[body] = { at: house.at, sig, list: keep, next };
  seatFriends(state, body, fresh);
}

/** The month's fitting: every house with blocs, after the parties have seated it. Mutates the state. */
export function membersMonth(state: RailGameState): void {
  if (!hasBlocs(state)) return;
  // A government that has been swept from the map takes its house with it, and one that sends its house home has none.
  for (const body of Object.keys(state.members ?? {})) if (!hasBlocs(state, body)) delete state.members![body];
  for (const body of Object.keys(LEGISLATURES)) if (hasBlocs(state, body)) fitMembers(state, body);
}

/** A house's named members now: the Speaker and the chairman from the officials, then the rest. */
export function membersOf(state: RailGameState, body: string): Member[] {
  if (!hasBlocs(state, body)) return [];
  const house = houseOf(state, body);
  const lead = house ? control(house).party : 'D';
  const officers: Member[] = sitting(state, body)
    .filter((o): o is typeof o & { office: Exclude<Office, 'governor'> } => o.office !== 'governor')
    .map((o) => ({
      id: o.id, name: o.name, party: o.party ?? lead, role: o.office, home: body, since: 0, temper: o.temper, own: 0,
      bloc: o.temper === 'venal' ? 'rail' : pickBloc(state, body, o.party ?? lead, hash(o.id, 'bloc')),
    }));
  return [...officers, ...(state.members?.[body]?.list ?? [])];
}

/** How a member leans toward the railroads, -1 to 1: his bloc, his party, his own mind, and for an ambitious man the public. */
export function memberLean(state: RailGameState, body: string, m: Member): number {
  const party = PARTIES[m.party]?.rail ?? 0;
  const public_ = m.temper === 'ambitious' ? opinionIn(state, body) * 0.3 : 0;
  return Math.max(-1, Math.min(1, blocRail(state, body, m.bloc) * 0.55 + party * 0.35 + m.own + public_));
}

export type LeanWord = 'friendly' | 'open' | 'hostile';

export const leanWord = (lean: number): LeanWord => (lean >= 0.15 ? 'friendly' : lean <= -0.15 ? 'hostile' : 'open');

/** The named members by how they lean. */
export function leanCount(state: RailGameState, body: string): Record<LeanWord, number> {
  const out: Record<LeanWord, number> = { friendly: 0, open: 0, hostile: 0 };
  for (const m of membersOf(state, body)) out[leanWord(memberLean(state, body, m))] += 1;
  return out;
}
