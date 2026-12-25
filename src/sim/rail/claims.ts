import { priced } from './prices';
import { attorneyOf, detectiveSuits } from './agents';
import { isBritain, inNation, isGermany, isJapan } from './era';
import { counselFactor } from './executives';
import { instrument } from './exchange';
import { coin } from './money';
import { CONGRESS } from './politics';
import { PLAYER } from './control';
import { recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { roll } from './street';

// What you are owed and did not get. A borrower defaults on your note, a
// plunger's pool sells out under you, a company you subscribed to proves a
// sham: you may sue, if you keep an attorney, and see what the court gives;
// take what an arbitrator thinks fair, now; or forgive the debt, which the
// town will think handsome of you.

export type ClaimKind = 'road' | 'government' | 'company' | 'speculator';

export interface Claim {
  id: number;
  kind: ClaimKind;
  /** A road's id, a legislature's name, a stock's id, or a speculator's number. */
  against: string;
  /** Who it is against, as the papers name him. */
  name: string;
  /** What you are still owed. */
  amount: number;
  cause: string;
  since: { year: number; month: number };
  /** Before the court: months until the verdict, and the fee paid. */
  suit?: { months: number; fee: number };
  /** You put it off once. When it comes back you must sue, settle or forgive. */
  later?: boolean;
}

/** `later` puts the claim off for a month, once. */
export type ClaimChoice = 'sue' | 'arbitrate' | 'forgive' | 'later';

/** The least a claim is worth troubling over. */
export const MIN_CLAIM = 1_000;

const money = (x: number) => `${coin(Math.abs(x))}`;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Put a claim on your desk, to be decided. Mutates the state. */
export function fileClaim(state: RailGameState, c: Omit<Claim, 'id' | 'since'>): void {
  if (c.amount < MIN_CLAIM) return;
  const id = state.nextClaim ?? 1;
  state.nextClaim = id + 1;
  (state.claims ??= []).push({ ...c, amount: Math.round(c.amount), id, since: { year: state.year, month: state.month } });
}

/** Claims still waiting on your word. */
export function openClaims(state: Pick<RailGameState, 'claims'>): Claim[] {
  return (state.claims ?? []).filter((c) => !c.suit);
}

/** What bringing suit costs: a twentieth of the claim, at least a little. */
export function suitFee(state: RailGameState, c: Claim): number {
  const least = isBritain(state.scenarioId) ? 400 : isJapan(state.scenarioId) ? 1_000 : 2_000;
  return Math.round(Math.max(priced(state, least), c.amount * 0.05) * (attorneyOf(state) ? 1 : 1.5));
}

/** How strongly your side presses a suit: your attorney, with your roads' counsel beside him, and your detective's witnesses. */
export function suitPower(state: RailGameState): number {
  const a = attorneyOf(state);
  if (!a) return 0;
  const roadCounsel = 1 - counselFactor(state);
  return clamp(a.power + 0.3 * roadCounsel + detectiveSuits(state), 0, 0.95);
}

/** The chances of each verdict, as your attorney reckons them. */
export function suitOdds(state: RailGameState, c: Claim): { dismissed: number; partial: number; full: number; seize: number } {
  const p = suitPower(state);
  const dismissed = clamp(0.6 - 0.6 * p, 0.08, 0.5);
  const rest = 1 - dismissed;
  // What can be taken: a road's shares, a company's stock, a plunger's money. A state's revenues are beyond any court.
  const seize = c.kind === 'government' ? 0 : rest * (0.1 + 0.2 * p);
  const full = rest * (0.25 + 0.15 * p);
  return { dismissed, partial: rest - seize - full, full, seize };
}

/** What an arbitrator would award you now, as a share of the claim. */
export function arbitrateShare(state: RailGameState, c: Claim): number {
  return clamp(0.4 + (attorneyOf(state) ? 0.1 : 0) + (c.kind === 'government' ? 0.05 : 0), 0, 0.6);
}

/** Standing in society that forgiving it would bring. */
export function forgiveStanding(c: Claim): number {
  return Math.round(clamp(2 + c.amount / 50_000, 2, 10));
}

export function claimProblem(state: RailGameState, id: number, choice: ClaimChoice): string | null {
  if (state.finished) return 'The game is over.';
  const c = openClaims(state).find((x) => x.id === id);
  if (!c) return 'That claim is settled.';
  if (choice === 'later' && c.later) return 'You put it off once already. Decide it now.';
  if (choice === 'sue') {
    if (c.kind === 'government') return 'A state cannot be sued without its own consent.';
    if (!attorneyOf(state)) return 'Retain an attorney in the Agents drawer first.';
    if (state.cash < suitFee(state, c)) return `The suit wants ${money(suitFee(state, c))} in fees, and you have not got it.`;
  }
  return null;
}

/** Your word on a claim. Mutates the state; the caller checks claimProblem first. */
export function decideClaim(state: RailGameState, id: number, choice: ClaimChoice, news: RailNews[]): void {
  const c = openClaims(state).find((x) => x.id === id)!;
  if (choice === 'later') {
    c.later = true;
    return;
  }
  if (choice === 'sue') {
    const fee = suitFee(state, c);
    state.cash -= fee;
    c.suit = { months: 3 + Math.floor(roll(state, `claim-${c.id}-long`) * 4), fee };
    news.push({ kind: 'personal', text: `Your attorney files suit against ${c.name} for ${money(c.amount)}, ${c.cause}. The fees come to ${money(fee)}, and the court will hear it in ${c.suit.months} months.` });
    return;
  }
  state.claims = (state.claims ?? []).filter((x) => x.id !== id);
  if (choice === 'arbitrate') {
    const got = Math.round(c.amount * arbitrateShare(state, c));
    state.cash += got;
    takeFrom(state, c, got);
    news.push({ kind: 'personal', text: `An arbitrator hears you and ${c.name}, and awards you ${money(got)} of the ${money(c.amount)}. It is paid at once.` });
    return;
  }
  const gain = forgiveStanding(c);
  if (state.personal) state.personal.standing = Math.min(100, state.personal.standing + gain);
  state.notoriety = Math.max(0, state.notoriety - 2);
  if (c.kind === 'government') {
    const l = state.legislatures?.[c.against];
    if (l) l.mood = Math.min(1, l.mood + 0.1);
  }
  news.push({ kind: 'personal', text: `You forgive ${c.name} the ${money(c.amount)}. The papers call it handsome, and you are asked to dine where you were not before.` });
}

/** Whoever pays, pays from his own pocket. Mutates the state. */
function takeFrom(state: RailGameState, c: Claim, amount: number): void {
  if (c.kind === 'road') {
    const co = state.companies[c.against];
    if (co) co.treasury -= amount;
  } else if (c.kind === 'speculator') {
    const s = state.speculators?.find((x) => String(x.id) === c.against);
    if (s) s.cash = Math.max(0, s.cash - amount);
  }
}

/** The court seizes what the debtor owns and hands it to you. Returns what it is worth, and says what. */
function seize(state: RailGameState, c: Claim, worth: number): { value: number; what: string; cash?: boolean } {
  if (c.kind === 'road') {
    const co = state.companies[c.against];
    const rr = worldOf(state).network.railroads.get(c.against);
    if (co && rr && co.price > 0 && co.controller !== PLAYER) {
      // The court has the road issue new shares to you, as a receiver's certificate would be.
      const n = Math.max(1, Math.floor(worth / co.price));
      co.shares += n;
      state.holdings[c.against] = (state.holdings[c.against] ?? 0) + n;
      recordDeal(state, { side: 'buy', id: c.against, qty: n, amount: 0 });
      return { value: n * co.price, what: `${n.toLocaleString('en-US')} new shares of the ${rr.short}` };
    }
  }
  if (c.kind === 'company') {
    const i = instrument(c.against);
    const x = state.exchange;
    const price = x?.prices[c.against] ?? i?.base ?? 0;
    if (i && x && price > 0) {
      const lots = Math.max(1, Math.floor(worth / (price * i.lot)));
      x.held[c.against] = (x.held[c.against] ?? 0) + lots;
      x.cost[c.against] = (x.cost[c.against] ?? 0);
      return { value: lots * i.lot * price, what: `${lots.toLocaleString('en-US')} lots of ${i.short} stock from its treasury` };
    }
  }
  if (c.kind === 'speculator') {
    const s = state.speculators?.find((x) => String(x.id) === c.against);
    if (s) {
      const got = Math.min(worth, Math.max(0, s.cash));
      s.cash -= got;
      state.cash += got;
      return { value: got, cash: true, what: got > 0 ? `${money(got)} from his accounts, and his house and carriages besides` : 'his house and carriages, for his accounts are empty' };
    }
  }
  state.cash += worth;
  return { value: worth, cash: true, what: money(worth) };
}

/** A month in court for each suit of yours. Mutates the state. */
export function claimsMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.claims?.length) return;
  const keep: Claim[] = [];
  for (const c of state.claims) {
    if (!c.suit) {
      keep.push(c);
      continue;
    }
    c.suit.months -= 1;
    if (c.suit.months > 0) {
      keep.push(c);
      continue;
    }
    const odds = suitOdds(state, c);
    const r = roll(state, `claim-${c.id}-verdict`);
    if (r < odds.dismissed) {
      news.push({ kind: 'personal', text: `The court dismisses your suit against ${c.name}. You are out the ${money(c.suit.fee)} in fees, and the ${money(c.amount)} is gone.` });
    } else if (r < odds.dismissed + odds.partial) {
      const share = 0.4 + 0.4 * roll(state, `claim-${c.id}-share`);
      const got = Math.round(c.amount * share);
      state.cash += got;
      takeFrom(state, c, got);
      news.push({ kind: 'personal', text: `The court finds for you against ${c.name}, in part, for ${money(got)} of the ${money(c.amount)}, about ${Math.round(share * 100)} cents on the dollar.` });
    } else if (r < odds.dismissed + odds.partial + odds.full) {
      const got = c.amount + c.suit.fee;
      state.cash += got;
      takeFrom(state, c, got);
      news.push({ kind: 'personal', text: `The court finds for you against ${c.name} on every count, for the ${money(c.amount)} in full, with your costs.` });
    } else {
      const s = seize(state, c, c.amount * 1.25);
      const whose = c.kind === 'speculator' ? 'his' : 'its';
      const worth = s.cash ? '' : `, worth about ${money(s.value)}`;
      news.push({ kind: 'personal', text: `The court finds for you against ${c.name} and orders ${whose} property seized. On a claim of ${money(c.amount)} you receive ${s.what}${worth}.` });
    }
  }
  state.claims = keep;
}

/** The name a claim's debtor goes by. */
export function claimName(state: RailGameState, kind: ClaimKind, id: string): string {
  if (kind === 'road') return `the ${worldOf(state).network.railroads.get(id)?.short ?? id}`;
  if (kind === 'government') return id === CONGRESS ? inNation(state.scenarioId, 'the United States', 'the Exchequer', 'the Prussian Treasury', 'the Finance Ministry') : isGermany(state.scenarioId) || isJapan(state.scenarioId) ? `the government of ${id}` : `the state of ${id}`;
  if (kind === 'company') return instrument(id)?.name ?? id;
  return state.speculators?.find((x) => String(x.id) === id)?.name ?? 'the promoter';
}
