import { priced } from './prices';
import { BOSSES, bossesNow, bossPrice, isMine } from './bosses';
import { charteredStates } from './charters';
import { controlledBy, PLAYER } from './control';
import { control, houseOf, PARTIES } from './parties';
import { CONGRESS, LEGISLATURES } from './politics';
import { hasLaw } from './stateBills';
import type { RailGameState } from './railGame';

// Who has to be squared before a construction company can be organized. A
// company of this kind needs a charter, and a charter needs the men who hold
// the house that grants it: the party with the votes, and the boss who
// delivers them. Each takes cash, or a slice of the company. Others are
// worth cutting in for the friendship: the parties and machines where your
// roads run, and members of Congress, "where they will do most good".

/** Lawyers to draw the papers, and a straw man in front for a second company. */
export const LAWYERS_COST = 10_000;
/** The state's fee for a special charter. */
export const CHARTER_FEE = 5_000;
/** Where a general incorporation law stands the company files its papers and no one need be squared, but the clerk. */
export const GENERAL_LAW_FEE = 2_000;
/** What the party holding a house wants in cash, as a share of what the whole house costs for a session. */
export const PARTY_CASH = 0.15;
/** What a boss wants in cash, in months of his price. */
export const BOSS_MONTHS = 4;
/** Slices of the company a friend may be given. */
export const GIFT_SHARES = [0.025, 0.05, 0.1];
/** At most this much of the company may be given away at its founding. */
export const FOUNDING_GIFT_CAP = 0.3;
/** At most this much of the company may be in other hands, all told. */
export const GIFT_CAP = 0.7;
/** Most capital you may pay in at the founding. */
export const MAX_CAPITAL = 250_000;

export type FriendKind = 'party' | 'boss' | 'members';

/** Someone who holds shares in the company. */
export interface ShellFriend {
  kind: 'party' | 'boss';
  /** A party code or a boss id. */
  id: string;
  /** The house they sit in or deliver. */
  body: string;
  /** Fraction of the company. */
  share: number;
  since: number;
  /** His machine fell and the books named the company. */
  fell?: boolean;
}

/** A man or a party to be squared, or worth cutting in. */
export interface FriendOffer {
  key: string;
  kind: FriendKind;
  id: string;
  body: string;
  label: string;
  /** Why they matter, for a tooltip. */
  tip: string;
  /** The charter does not pass until they are squared. */
  required: boolean;
  /** What they would take in cash, if they take cash at all. */
  cash?: number;
  /** The slice of the company they want, if paid in shares. */
  share: number;
}

export type Deal = { pay: 'cash' } | { pay: 'shares'; share: number } | { pay: 'none' };

export interface FoundingPlan {
  charter?: string;
  capital?: number;
  deals?: Record<string, Deal>;
}

export const friendKey = (kind: FriendKind, id: string, body: string) => `${kind}:${id}:${body}`;

/** Houses that can grant the company a charter: the states on the map, or Parliament where there are none. */
export function charterBodies(state: RailGameState): string[] {
  const out = Object.keys(LEGISLATURES).filter((b) => b !== CONGRESS && state.legislatures?.[b]).sort();
  return out.length ? out : [CONGRESS];
}

/** States your roads run in, most track first. */
export function roadStates(state: RailGameState): string[] {
  const count = new Map<string, number>();
  for (const id of controlledBy(state, PLAYER)) for (const s of charteredStates(state, id)) count.set(s, (count.get(s) ?? 0) + 1);
  return [...count.entries()].filter(([s]) => LEGISLATURES[s] && state.legislatures?.[s]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([s]) => s);
}

/** Where a company would be chartered unless you say otherwise: where your roads are, or Pennsylvania, like the Crédit Mobilier. */
export function defaultCharter(state: RailGameState): string {
  const bodies = charterBodies(state);
  return roadStates(state).find((s) => bodies.includes(s)) ?? ['Pennsylvania', 'Prussia'].find((s) => bodies.includes(s)) ?? bodies[0]!;
}

/** A general incorporation law means no special act, and no one to square. */
export function generalLaw(state: RailGameState, body: string): boolean {
  return body !== CONGRESS && hasLaw(state, body, 'incorporation');
}

/** The party that holds a house, if any party does. */
export function holdingParty(state: RailGameState, body: string): string | null {
  const h = houseOf(state, body);
  if (!h) return null;
  const c = control(h);
  return PARTIES[c.party] ? c.party : null;
}

function partyOffer(state: RailGameState, body: string, required: boolean): FriendOffer | null {
  const p = holdingParty(state, body);
  if (!p) return null;
  const spec = PARTIES[p]!;
  const where = body === CONGRESS ? CONGRESS : body;
  return {
    key: friendKey('party', p, body), kind: 'party', id: p, body, required,
    label: `The ${spec.plural} in ${where}`,
    tip: required
      ? `They hold the ${where} house, and the charter does not pass without their votes.`
      : `They hold the ${where} house. Cut in, they lend you their weight there while they hold it.`,
    cash: required ? priced(state, Math.round((LEGISLATURES[body]!.price * PARTY_CASH) / 500) * 500) : undefined,
    share: 0.05,
  };
}

function bossOffer(state: RailGameState, id: string, required: boolean): FriendOffer {
  const b = BOSSES[id]!;
  const sold = !!state.bosses?.sold[id];
  return {
    key: friendKey('boss', id, b.body), kind: 'boss', id, body: b.body, required,
    label: `${b.name} of ${b.machine}`,
    tip: `${required ? `He delivers the ${b.body} members, and the charter goes nowhere without his word.` : `He delivers the ${b.body} members. Cut in, he keeps them friendly to you.`}${sold ? ' He works for a rival just now, so his price is doubled.' : ''} If he falls, his books name the company.`,
    cash: required ? bossPrice(state, id) * BOSS_MONTHS * (sold ? 2 : 1) : undefined,
    share: b.traits.includes('grasping') ? 0.075 : 0.05,
  };
}

/** Everyone to square, and everyone worth cutting in, for a company chartered in a house. */
export function foundingOffers(state: RailGameState, charter: string): FriendOffer[] {
  const out: FriendOffer[] = [];
  const seen = new Set<string>();
  const add = (o: FriendOffer | null) => {
    if (!o || seen.has(o.key)) return;
    seen.add(o.key);
    out.push(o);
  };
  const now = bossesNow(state);
  if (!generalLaw(state, charter)) {
    add(partyOffer(state, charter, true));
    for (const id of now) if (BOSSES[id]!.body === charter && !isMine(state, id)) add(bossOffer(state, id, true));
  }
  // Members of Congress, as Oakes Ames placed them.
  if (charter !== CONGRESS) add({ key: friendKey('members', CONGRESS, CONGRESS), kind: 'members', id: CONGRESS, body: CONGRESS, required: false, label: `Members of ${CONGRESS}`, tip: `Shares placed with members of ${CONGRESS} keep the story down better than anything, and make it far worse if it breaks.`, share: 0.05 });
  add(partyOffer(state, CONGRESS, false));
  for (const st of [charter, ...roadStates(state)]) {
    if (st === CONGRESS) continue;
    add(partyOffer(state, st, false));
    for (const id of now) if (BOSSES[id]!.body === st) add(bossOffer(state, id, false));
  }
  return out;
}

/** What the founding costs you in cash, what it gives away, and why it can't go ahead, if it can't. */
export interface FoundingSums {
  charter: string;
  lawyers: number;
  fee: number;
  /** Cash to those squared. */
  squaring: number;
  capital: number;
  cash: number;
  /** Fraction of the company given away. */
  given: number;
  /** Offers not squared that must be. */
  unsquared: FriendOffer[];
  problem: string | null;
}

/** Earlier exposed companies of yours make the lawyers dearer: a straw man has to stand in front. */
export function foundingSums(state: RailGameState, plan: FoundingPlan = {}, strikes = 0): FoundingSums {
  const charter = plan.charter && charterBodies(state).includes(plan.charter) ? plan.charter : defaultCharter(state);
  const offers = foundingOffers(state, charter);
  const lawyers = priced(state, LAWYERS_COST * (1 + strikes));
  const fee = priced(state, generalLaw(state, charter) ? GENERAL_LAW_FEE : CHARTER_FEE);
  let squaring = 0;
  let given = 0;
  const unsquared: FriendOffer[] = [];
  for (const o of offers) {
    // Unless you say otherwise, those who must be squared are paid in cash.
    const d = plan.deals?.[o.key] ?? (o.required ? { pay: 'cash' as const } : { pay: 'none' as const });
    if (d.pay === 'cash' && o.cash !== undefined) squaring += o.cash;
    else if (d.pay === 'shares' && (GIFT_SHARES.includes(d.share) || d.share === o.share) && (!o.required || d.share >= o.share)) given += d.share;
    else if (o.required) unsquared.push(o);
  }
  const capital = Math.max(0, Math.min(priced(state, MAX_CAPITAL), Math.round(plan.capital ?? 0)));
  const cash = lawyers + fee + squaring + capital;
  const problem = unsquared.length
    ? `${unsquared[0]!.label} must be squared first.`
    : given > FOUNDING_GIFT_CAP + 1e-9
      ? `Give away no more than ${Math.round(FOUNDING_GIFT_CAP * 100)}% of it at the start.`
      : state.cash < cash
        ? 'You do not have the cash.'
        : null;
  return { charter, lawyers, fee, squaring, capital, cash, given, unsquared, problem };
}

/** The deals struck at the founding, as shareholders and placed shares. */
export function foundingHolders(state: RailGameState, plan: FoundingPlan, charter: string): { friends: ShellFriend[]; placed: Record<string, number> } {
  const friends: ShellFriend[] = [];
  const placed: Record<string, number> = {};
  for (const o of foundingOffers(state, charter)) {
    const d = plan.deals?.[o.key];
    if (d?.pay !== 'shares') continue;
    if (o.kind === 'members') placed[o.body] = (placed[o.body] ?? 0) + d.share;
    else friends.push({ kind: o.kind, id: o.id, body: o.body, share: d.share, since: state.year });
  }
  return { friends, placed };
}

/** A friend's name, for the books and the news. */
export function friendLabel(f: Pick<ShellFriend, 'kind' | 'id' | 'body'>): string {
  if (f.kind === 'boss') return BOSSES[f.id] ? `${BOSSES[f.id]!.name} of ${BOSSES[f.id]!.machine}` : f.id;
  return `The ${PARTIES[f.id]?.plural ?? f.id} in ${f.body}`;
}
