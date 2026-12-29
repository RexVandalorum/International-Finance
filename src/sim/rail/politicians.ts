import { worldOf, type RailGameState } from './railGame';
import { BLOCS, hasBlocs, type BlocId } from './blocs';
import { BOSSES, bossesNow, isMine } from './bosses';
import { OFFICE_TITLE, officialsOf, type Temper } from './charters';
import type { CharterOutcome } from './charters';
import type { Project } from './building';
import { PLAYER } from './control';
import { eraOf, familyName, isBritain } from './era';
import { memberLean, membersOf, ROLE_TITLE, type LeanWord, leanWord } from './members';
import { governs } from './office';
import { opinionIn } from './opinion';
import { control, houseOf, PARTIES } from './parties';
import { originOfName, ORIGINS } from './peopleOrigins';
import { effectiveMood, LEGISLATURES } from './politics';
import { pickCatalogFace, type CatalogAge } from './portraitCatalog';
import type { PaintedPortrait } from './portraitDesign';
import { officialFaces } from './worldMaps/officials';
import { noteDeed, pullOn, PULL_ON_VOTE, regard, STRONG, type Deed, type PolPromise } from './politicalMemory';
import { officeSits } from './politicsAbroad';

// The men who run a state, one by one: its governor, its Speaker and railroad
// committee chairman, the members who matter, its bosses, and anyone there who
// owes you. Each has a face and a record: how he voted on the bills and
// charters that came before him, whose money he took, and who owns him now.
// The record belongs to the man, not the office, so it goes home with him.

/** One vote on a railroad bill or charter, or a governor's signature or veto. */
export interface PolVote {
  /** The month, year * 12 + month - 1. */
  at: number;
  what: string;
  aye: boolean;
  /** What you wanted: +1 for it, -1 against. Missing where it was no affair of yours. */
  want?: 1 | -1;
  /** A governor signs or vetoes. */
  gov?: boolean;
}

/** Something he took, or was offered. */
export interface PolMoney {
  /** The month, or the last month of a payment that goes on. */
  at: number;
  /** The first month of a payment that goes on. */
  from?: number;
  what: string;
  amount: number;
  /** Who paid: you, or a baron's id. */
  by: string;
  /** It came out in the papers. */
  out?: boolean;
  /** He turned it down. */
  refused?: boolean;
  /** Paid to him alone, and may yet come out (politicalMemory.ts). */
  secret?: boolean;
}

export interface PolRecord {
  votes?: PolVote[];
  money?: PolMoney[];
  /** Which of the faces that suit him he wears, where another man of his house had the first. */
  face?: number;
  /** The man he was when his face was chosen, for one who has since gone up to another office. */
  faceKey?: string;
  /** What he remembers of you (politicalMemory.ts). */
  deeds?: Deed[];
  /** What you have promised him, and by when. */
  promise?: PolPromise;
  /** The month you last went to buy him. */
  asked?: number;
}

export type PolKind = 'you' | 'governor' | 'official' | 'boss' | 'member' | 'owed';

export interface Politician {
  /** The office, seat or boss id. */
  id: string;
  /** The man: his id and name, since an office outlives him. */
  key: string;
  kind: PolKind;
  name: string;
  title: string;
  temper?: Temper;
  party?: string;
  bloc?: BlocId;
  home?: string;
  since?: number;
}

/** Votes and payments kept for each man. */
export const KEPT = 8;
/** Months a venal man stays bought, and an ambitious one remembers who paid. */
export const BOUGHT_MONTHS: Record<Temper, number> = { venal: 24, ambitious: 12, principled: 0 };
/** Months a man holds it against you that your money came out, or that you offered it. */
export const GRUDGE_MONTHS = 36;

export const monthOf = (state: Pick<RailGameState, 'year' | 'month'>) => state.year * 12 + state.month - 1;
export const polKey = (id: string, name: string) => `${id}|${name}`;

function hash(...parts: (string | number)[]): number {
  let x = 2166136261;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

/** The men of a house who vote: its named members, or its Speaker and chairman where no others are named. */
export function legislators(state: RailGameState, body: string): Politician[] {
  if (hasBlocs(state, body)) return membersOf(state, body).map((m) => ({
    id: m.id, key: polKey(m.id, m.name), kind: 'member', name: m.name, title: ROLE_TITLE[m.role],
    temper: m.temper, party: m.party, bloc: m.bloc, ...(m.home !== body ? { home: m.home } : {}), ...(m.since ? { since: m.since } : {}),
  }));
  return officesIn(state, body, () => true);
}

/** Those who hold a post under a governor or a minister. */
const officesIn = (state: RailGameState, body: string, which: (office: string) => boolean): Politician[] => officialsOf(body, state).filter((o) => o.office !== 'governor' && which(o.office)).map((o) => ({
  id: o.id, key: polKey(o.id, o.name), kind: 'official', name: o.name, title: OFFICE_TITLE[o.office], temper: o.temper, ...(o.party ? { party: o.party } : {}),
}));

/** The governor, unless you hold the office yourself. */
function governorIn(state: RailGameState, body: string): Politician | undefined {
  const o = officialsOf(body, state).find((x) => x.office === 'governor');
  if (!o) return undefined;
  if (governs(state, body)) return { id: o.id, key: polKey(o.id, PLAYER), kind: 'you', name: state.player?.name ?? 'You', title: OFFICE_TITLE.governor };
  return { id: o.id, key: polKey(o.id, o.name), kind: 'governor', name: o.name, title: OFFICE_TITLE.governor, temper: o.temper, ...(o.party ? { party: o.party } : {}) };
}

/** "Boss, Tammany Hall", or a party's agent at Westminster. */
export function bossTitle(id: string): string {
  if (id === 'wentworth') return 'Boss of Chicago';
  const b = BOSSES[id]!;
  return `${isBritain(eraOf()) ? 'Party agent' : 'Boss'}, ${b.machine.replace(/^the /, '')}`;
}

/** Everyone who counts in a state, or in the national body: those in office, the bosses, the members, and any others who owe you. */
export function politiciansIn(state: RailGameState, body: string): Politician[] {
  if (!LEGISLATURES[body]) return [];
  const gov = governorIn(state, body);
  const house = legislators(state, body);
  // Officials who count in a state and have no seat in its house come before the members.
  const men = hasBlocs(state, body) ? [...officesIn(state, body, (o) => !officeSits(state.scenarioId, o)), ...house] : house;
  const bosses = bossesNow(state).filter((id) => BOSSES[id]!.body === body).map((id): Politician => ({
    id, key: polKey(id, BOSSES[id]!.name), kind: 'boss', name: BOSSES[id]!.name, title: bossTitle(id), since: BOSSES[id]!.from,
  }));
  const seated = new Set([...men, ...(gov ? [gov] : [])].map((m) => m.id));
  const owed = new Map((state.favours?.ious ?? []).filter((i) => i.body === body && !(i.memberId && seated.has(i.memberId)))
    .map((i): [string, Politician] => [i.member, { id: 'owed', key: polKey('owed', i.member), kind: 'owed', name: i.member, title: 'Member' }]));
  return [...(gov ? [gov] : []), ...men.slice(0, 2), ...bosses, ...men.slice(2), ...owed.values()];
}

export const recordOf = (state: Pick<RailGameState, 'politicians'>, p: Pick<Politician, 'key'>): PolRecord => state.politicians?.[p.key] ?? {};

export function recordFor(state: RailGameState, key: string): PolRecord {
  return ((state.politicians ??= {})[key] ??= {});
}

/** Write down something a man took. A payment that goes on month by month is one entry that grows. Mutates the state. */
export function noteMoney(state: RailGameState, key: string, m: Omit<PolMoney, 'at'>, monthly = false): void {
  const r = recordFor(state, key);
  const at = monthOf(state);
  const list = (r.money ??= []);
  const last = monthly ? list.find((x) => x.by === m.by && x.what === m.what && at - x.at <= 1) : undefined;
  if (last) {
    last.amount += m.amount;
    last.at = at;
    return;
  }
  list.push({ at, ...(monthly ? { from: at } : {}), ...m });
  r.money = list.slice(-KEPT);
}

/** The last thing he took from you has come out. Mutates the state. */
export function noteExposed(state: RailGameState, key: string): void {
  const last = state.politicians?.[key]?.money?.findLast((m) => m.by === PLAYER);
  if (last) last.out = true;
  noteDeed(state, key, 'exposed');
}

function noteVote(state: RailGameState, key: string, v: Omit<PolVote, 'at'>): void {
  const r = recordFor(state, key);
  r.votes = [...(r.votes ?? []), { at: monthOf(state), ...v }].slice(-KEPT);
}

/** How a man leans toward the railroads, -1 to 1. */
export function polLean(state: RailGameState, body: string, p: Politician): number {
  const m = p.kind === 'member' ? membersOf(state, body).find((x) => x.id === p.id) : undefined;
  if (m) return memberLean(state, body, m);
  const house = houseOf(state, body);
  const party = PARTIES[p.party ?? (house ? control(house).party : '')]?.rail ?? 0;
  const public_ = opinionIn(state, body) * (p.temper === 'venal' ? 0.1 : 0.4);
  return Math.max(-1, Math.min(1, effectiveMood(state, body) * 0.4 + party * 0.35 + public_ + (p.temper === 'venal' ? 0.15 : 0) + (hash(p.key, 'own') - 0.5) * 0.3));
}

/**
 * The roll is called on a bill: each man votes his lean and the way the house
 * is going, unless somebody has his vote. Written down, never decided here:
 * the bill's support has already settled it. Mutates the state.
 */
export function noteRollCall(state: RailGameState, body: string, what: string, final: number, dir: 1 | -1, o: { want?: 1 | -1; side?: 1 | -1; swayed?: Record<string, 1 | -1>; aye?: readonly string[] } = {}): void {
  for (const p of legislators(state, body)) {
    const s = o.swayed?.[p.id];
    const aye = s ? s === 1 : o.aye?.includes(p.id) ? true
      : final + 0.6 * polLean(state, body, p) * dir + (o.want || o.side ? PULL_ON_VOTE * pullOn(state, body, p, o.side ?? dir, dir) : 0) + (hash(p.key, what, monthOf(state)) - 0.5) * 0.1 > 0;
    const want = o.side ?? s ?? o.want;
    noteVote(state, p.key, { what, aye, ...(want ? { want } : {}) });
  }
}

/** A charter comes to the vote in each of its states. Mutates the state. */
export function noteCharterVote(state: RailGameState, p: Project, outcome: CharterOutcome, what: string): void {
  if (outcome === 'delayed') return;
  const want = (p.owner ?? PLAYER) === PLAYER ? 1 : undefined;
  const final = { granted: 0.35, conditions: 0.1, denied: -0.3 }[outcome];
  for (const st of p.states ?? []) {
    if (!state.legislatures?.[st] || !LEGISLATURES[st]) continue;
    // A man you saw about it votes for it, unless he turned you down.
    const aye = legislators(state, st).filter((m) => p.worked?.includes(m.id) && m.temper !== 'principled').map((m) => m.id);
    noteRollCall(state, st, what.replace(/^./, (c) => c.toUpperCase()), final, 1, { ...(want ? { want } : {}), aye });
  }
}

/** The whole house is bought at once: every man in it who takes money takes some. Mutates the state. */
export function noteHouseBought(state: RailGameState, body: string, what: string): void {
  for (const p of legislators(state, body)) if (p.temper !== 'principled') noteMoney(state, p.key, { what, amount: 0, by: PLAYER });
}

/** A rival's money for a bill aimed at you goes through one man of the house, the readiest to take it. Mutates the state. */
export function noteRivalPay(state: RailGameState, body: string, baron: string, what: string, amount: number): void {
  const men = legislators(state, body).filter((p) => p.temper !== 'principled');
  const paid = men.find((p) => recordOf(state, p).money?.some((m) => m.by === baron && m.what === what));
  const man = paid ?? men.sort((a, b) => Number(b.temper === 'venal') - Number(a.temper === 'venal') || polLean(state, body, a) - polLean(state, body, b))[0];
  if (man) noteMoney(state, man.key, { what, amount, by: baron }, true);
}

/** The governor signs a bill or vetoes it. Mutates the state. */
export function noteGovernor(state: RailGameState, body: string, what: string, signed: boolean, want: 1 | -1): void {
  const g = governorIn(state, body);
  if (g?.kind === 'governor') noteVote(state, g.key, { what, aye: signed, want, gov: true });
}

/** The machine a member answers to, if a boss of his state owns him. A principled man is nobody's. */
export function bossOf(state: RailGameState, body: string, p: Pick<Politician, 'id' | 'name' | 'temper'>): string | undefined {
  if (!p.temper || p.temper === 'principled') return undefined;
  return bossesNow(state).find((id) => BOSSES[id]!.body === body && hash(polKey(p.id, p.name), id, 'machine') < 0.25 * BOSSES[id]!.reach);
}

export interface Owner {
  /** You, a rival baron, or a machine that is nobody's but its own. */
  who: 'you' | 'rival' | 'machine';
  text: string;
  /** The boss he answers to, where that is how he is owned. */
  boss?: string;
  /** Paid himself, not through a boss or with the whole session. */
  paid?: boolean;
  /** The rival's name, for a rival's man. */
  baron?: string;
}

const baronName = (state: RailGameState, id: string) => worldOf(state).scenario.barons.find((b) => b.id === id)?.name ?? 'A rival';

/** Who owns a man just now, or null if nobody does. */
export function ownerOf(state: RailGameState, body: string, p: Politician): Owner | null {
  const through = (boss: string, via: string): Owner | null => {
    if (isMine(state, boss)) return { who: 'you', text: `You${via}`, ...(via ? { boss } : {}) };
    const sold = state.bosses?.sold[boss];
    if (!sold) return null;
    const baron = baronName(state, sold.baron);
    return { who: 'rival', text: `${baron}${via}`, baron, ...(via ? { boss } : {}) };
  };
  if (p.kind === 'you') return null;
  if (p.kind === 'boss') return through(p.id, '');
  if (!p.temper || p.temper === 'principled') return null;
  // The last man to pay him, while he stays bought.
  const now = monthOf(state);
  const last = recordOf(state, p).money?.findLast((m) => m.amount > 0 && !m.refused && !m.out && now - m.at <= BOUGHT_MONTHS[p.temper!]);
  if (last) {
    if (last.by === PLAYER) return { who: 'you', text: 'You', paid: true };
    const baron = baronName(state, last.by);
    return { who: 'rival', text: baron, baron, paid: true };
  }
  const session = state.legislatures?.[body]?.bought ?? 0;
  if (session > 0 && p.kind !== 'governor') return { who: 'you', text: 'You, with the rest of the session' };
  const boss = p.kind === 'governor' ? undefined : bossOf(state, body, p);
  if (!boss) return null;
  return through(boss, `, through ${BOSSES[boss]!.name}`) ?? { who: 'machine', text: `${BOSSES[boss]!.name}, of ${BOSSES[boss]!.machine}` };
}

/** How a man stands with you, in one of a few kinds to search by. */
export type StandingLevel = 'yours' | 'owes' | 'word' | 'grateful' | 'friendly' | 'open' | 'hostile' | 'rival' | 'grudge';

export interface Standing { word: string; tone: 'up' | 'down' | ''; tip: string; level: StandingLevel }

/** Members of his house who answer to a boss. */
export function bossMen(state: RailGameState, id: string): string[] {
  const body = BOSSES[id]!.body;
  return legislators(state, body).filter((p) => bossOf(state, body, p) === id).map((p) => p.name);
}

const LEAN: Record<LeanWord, Standing> = {
  friendly: { word: 'Friendly', tone: 'up', tip: 'Leans toward the railroads', level: 'friendly' },
  open: { word: 'Undecided', tone: '', tip: 'Could go either way', level: 'open' },
  hostile: { word: 'Hostile', tone: 'down', tip: 'Leans against the railroads', level: 'hostile' },
};

/** How a man stands with you, in a word or two. */
export function standingOf(state: RailGameState, body: string, p: Politician): Standing {
  if (p.kind === 'you') return { word: 'You', tone: 'up', tip: 'You hold the office yourself', level: 'yours' };
  if (p.kind === 'owed' || state.favours?.ious.some((i) => i.body === body && i.memberId === p.id && i.member === p.name)) return { word: 'Owes you', tone: 'up', tip: 'He owes you a favor. Call it in on a bill', level: 'owes' };
  const now = monthOf(state);
  const mine = recordOf(state, p).money?.findLast((m) => m.by === PLAYER && now - m.at <= GRUDGE_MONTHS);
  if (mine?.refused) return { word: 'Refused you', tone: 'down', tip: 'He turned your money down, and said so', level: 'grudge' };
  if (mine?.out) return { word: 'Turned on you', tone: 'down', tip: 'Your dealings with him came out, and he saves himself at your expense', level: 'grudge' };
  const owner = ownerOf(state, body, p);
  if (owner?.boss && owner.who === 'you') return { word: `Yours, by ${familyName(BOSSES[owner.boss]!.name)}`, tone: 'up', tip: `He answers to ${BOSSES[owner.boss]!.name}, whom you pay`, level: 'yours' };
  if (owner?.who === 'you') return { word: 'In your pay', tone: 'up', tip: 'He is yours for as long as the money lasts', level: 'yours' };
  if (owner?.baron) return { word: `${familyName(owner.baron)}'s man`, tone: 'down', tip: `${owner.baron} pays him`, level: 'rival' };
  if (recordOf(state, p).promise) return { word: 'Has your word', tone: 'up', tip: 'He votes with you while he waits for what you promised', level: 'word' };
  const feels = regard(state, p);
  if (feels <= -STRONG) return { word: 'Bears a grudge', tone: 'down', tip: 'He remembers what you did, and votes against you', level: 'grudge' };
  if (feels >= STRONG) return { word: 'Grateful', tone: 'up', tip: 'He remembers what you did for him, and leans your way', level: 'grateful' };
  if (p.kind === 'boss') return { word: 'Open to offers', tone: '', tip: 'Nobody has him on a retainer', level: 'open' };
  return LEAN[leanWord(polLean(state, body, p))];
}

/** Why a member votes as he does, beyond his own mind, in a word for the count. */
export function pullWord(state: RailGameState, body: string, m: { id: string; name: string; temper: Temper }): { word: string; way: 1 | -1 } | undefined {
  const p: Politician = { id: m.id, key: polKey(m.id, m.name), kind: 'member', name: m.name, title: 'Member', temper: m.temper };
  const owner = ownerOf(state, body, p);
  if (owner?.who === 'you') return { word: 'yours', way: 1 };
  if (owner?.who === 'rival') return { word: `${familyName(owner.baron ?? 'A rival')}'s`, way: -1 };
  if (recordOf(state, p).promise) return { word: 'has your word', way: 1 };
  const feels = regard(state, p);
  return feels <= -STRONG ? { word: 'bears a grudge', way: -1 } : feels >= STRONG ? { word: 'grateful', way: 1 } : undefined;
}

/** What a man answers to, as a member: his bloc. */
export const blocWord = (p: Politician) => (p.bloc ? BLOCS[p.bloc].one : undefined);

const FACES = new Map<string, PaintedPortrait | undefined>();

function faceAt(state: Pick<RailGameState, 'seed' | 'scenarioId' | 'politicians'>, body: string, p: Pick<Politician, 'key' | 'name' | 'kind'>, slot: number): PaintedPortrait | undefined {
  const key = recordOf(state, p).faceKey ?? p.key;
  const id = `${state.scenarioId}|${state.seed}|${key}|${slot}`;
  if (!FACES.has(id)) {
    if (FACES.size > 5000) FACES.clear();
    const a = hash(key, 'age');
    const age: CatalogAge = a < 0.1 ? 'young' : a < 0.6 ? 'mature' : 'senior';
    FACES.set(id, pickCatalogFace(state.seed, `politician|${key}`, 'npc', { gender: 'male', age, ancestries: (p.kind === 'official' || p.kind === 'governor' ? officialFaces(state.scenarioId, body) : undefined) ?? ORIGINS[originOfName(p.name, state.scenarioId)].faces }, slot));
  }
  return FACES.get(id);
}

/**
 * The faces of the men of a state, by key: each suits the origin of its man's
 * name, and no two are the same. A man keeps the face he had last month, and
 * a newcomer who would wear another man's is given one of his own.
 */
export function politicianFaces(state: RailGameState, body: string, men: readonly Politician[] = politiciansIn(state, body)): Record<string, { slot: number; portrait: PaintedPortrait | undefined }> {
  const worn = new Set<string>();
  const out: Record<string, { slot: number; portrait: PaintedPortrait | undefined }> = {};
  const settled = (p: Politician) => Number(recordOf(state, p).face !== undefined);
  for (const p of men.filter((x) => x.kind !== 'you').sort((a, b) => settled(b) - settled(a))) {
    const first = recordOf(state, p).face ?? 0;
    let slot = first;
    while (slot < first + 24 && worn.has(faceAt(state, body, p, slot)?.sitter ?? '')) slot++;
    const portrait = faceAt(state, body, p, slot);
    if (portrait) worn.add(portrait.sitter);
    out[p.key] = { slot, portrait };
  }
  return out;
}

/** The month's housekeeping: faces are settled, and the records of men gone home are closed. Mutates the state; rolls no dice. */
export function politiciansMonth(state: RailGameState): void {
  if (!state.legislatures) return;
  const faces = Object.assign({}, ...Object.keys(LEGISLATURES).map((body) => politicianFaces(state, body))) as ReturnType<typeof politicianFaces>;
  for (const [key, f] of Object.entries(faces)) if (recordOf(state, { key }).face !== f.slot) recordFor(state, key).face = f.slot;
  for (const key of Object.keys(state.politicians ?? {})) if (!faces[key]) delete state.politicians![key];
}
