import type { BackgroundId } from './backgrounds';
import type { TraitId } from './traits';
import { PAIRINGS, pairingsOf } from './pairings';
import { upbringingFx } from './upbringing';
import type { PlayerProfile } from './player';

// What makes the baron the man he is, as one table. His upbringing, the way
// he made his money, his temperament and the pairings between them each
// carry a set of effects, and every effect on the game is read from here by
// combining all of them. A pairing is just one more row, so a Builder who was
// a consortium agent and one who was a war profiteer can differ without any
// rule knowing about the other.

/** Effects that multiply together, 1 meaning no change. */
export type MulKey =
  | 'build' | 'running' | 'household' | 'strike' | 'darkCash' | 'darkNotoriety' | 'shot' | 'lobby' | 'fade'
  | 'premium' | 'loanLimit' | 'revenue' | 'legal' | 'showCost' | 'retainerCost' | 'aid' | 'shellNotoriety';
/** Effects that add together, 0 meaning no change. */
export type AddKey = 'loyalty' | 'charter' | 'bond' | 'loanRate' | 'tradeEdge' | 'backersRate' | 'recall' | 'standing' | 'notorietyFloor';
/** The share of the price put down on margin: the least of any that apply. */
export type MinKey = 'marginDown';
/** Rules that are on or off. */
export type FlagKey = 'earlyWord' | 'backersWaitBuilding' | 'marginCallMisses' | 'panicShortFloor';

export type FxKey = MulKey | AddKey | MinKey;
export type Fx = Partial<Record<FxKey, number>> & { flags?: FlagKey[] };

const MUL = new Set<FxKey>(['build', 'running', 'household', 'strike', 'darkCash', 'darkNotoriety', 'shot', 'lobby', 'fade', 'premium', 'loanLimit', 'revenue', 'legal', 'showCost', 'retainerCost', 'aid', 'shellNotoriety']);
const MIN = new Set<FxKey>(['marginDown']);

/** How a background changes the game, apart from the money it starts you with. */
export const BACKGROUND_FX: Partial<Record<BackgroundId, Fx>> = {
  heir: { loanRate: -0.01, loanLimit: 1.2 },
  foreign: { bond: -0.0075, lobby: 0.8 },
  profiteer: { lobby: 1.25 },
  contractor: { build: 0.9, loyalty: -0.03 },
  inventor: { loanLimit: 0.5 },
  clerk: { running: 0.97, household: 0.5 },
  broker: { tradeEdge: 0.0025, marginDown: 0.15, loanLimit: 0.8, loanRate: 0.01 },
  speculator: { tradeEdge: 0.005, loanLimit: 0.7, loanRate: 0.02 },
  planter: { lobby: 1.2, loanLimit: 0.5, loanRate: 0.01 },
  northerner: { bond: -0.005, lobby: 0.8 },
  rhinelander: { bond: -0.005, lobby: 0.8 },
  berlinBanker: { loanRate: -0.01, loanLimit: 1.5, flags: ['earlyWord'] },
  financier: { loanRate: -0.01, loanLimit: 1.5, bond: -0.0025, loyalty: -0.03, lobby: 0.85 },
  promoter: { lobby: 1.2, loyalty: 0.03, loanLimit: 0.67, loanRate: 0.01 },
  daimyo: { loanLimit: 1.3, loanRate: -0.01, household: 1.5, lobby: 1.15 },
  edoMerchant: { bond: -0.005, loanLimit: 1.3, lobby: 0.8 },
  cottonMan: { loyalty: 0.03, premium: 1.5, loanRate: 0.005, lobby: 0.9 },
  junker: { lobby: 1.25, loanLimit: 0.5, loanRate: 0.01 },
};

/** How a trait changes the game. Their costs in money a month are in traits.ts. */
export const TRAIT_FX: Record<TraitId, Fx> = {
  builder: { build: 0.9, running: 1.03 },
  pennyPincher: { running: 0.95, strike: 2 },
  speculator: { marginDown: 0.1, loyalty: -0.05 },
  ruthless: { darkCash: 2 / 3, shot: 1.5 },
  politician: { lobby: 1.5, charter: 0.15, fade: 0.5 },
  upright: { fade: 2, loyalty: 0.05, darkNotoriety: 1.5 },
  banker: { bond: -0.005, premium: 2 },
  showman: { loyalty: 0.05 },
  railroader: { revenue: 1.03, tradeEdge: -0.0025 },
  paternalist: { strike: 0.5, running: 1.02 },
  litigious: { legal: 2 / 3 },
  secretive: { darkNotoriety: 2 / 3, fade: 0.75 },
};

type Who = Pick<PlayerProfile, 'background' | 'traits' | 'upbringing'> | undefined;

/** Every set of effects that applies to the baron, in order. */
export function fxSources(p: Who): Fx[] {
  if (!p) return [];
  const out: Fx[] = [];
  if (p.background && BACKGROUND_FX[p.background]) out.push(BACKGROUND_FX[p.background]!);
  for (const t of p.traits) if (TRAIT_FX[t]) out.push(TRAIT_FX[t]);
  for (const id of pairingsOf(p)) out.push(PAIRINGS[id]!.fx);
  out.push(...upbringingFx(p));
  return out;
}

const neutral = (k: FxKey) => (MUL.has(k) ? 1 : MIN.has(k) ? Infinity : 0);

/** One effect, every source combined. */
export function combine(sources: Fx[], k: FxKey): number {
  let v = neutral(k);
  for (const s of sources) {
    const x = s[k];
    if (x === undefined) continue;
    v = MUL.has(k) ? v * x : MIN.has(k) ? Math.min(v, x) : v + x;
  }
  return v;
}

/** One effect on the game of the baron you play. */
export function baronFx(state: { player?: Who }, k: FxKey): number {
  return combine(fxSources(state.player), k);
}

/** Whether a rule of the baron's makeup is on. */
export function baronFlag(state: { player?: Who }, f: FlagKey): boolean {
  return fxSources(state.player).some((s) => s.flags?.includes(f));
}

const pct = (x: number) => `${Math.round(Math.abs(x) * 100)}%`;
const pts = (x: number) => `${Math.round(Math.abs(x) * 10_000) / 100} point${Math.abs(x) === 0.01 ? '' : 's'}`;
const mulText = (x: number, lower: string, higher: string) => `${x < 1 ? lower : higher} ${pct(1 - x)}`;

const TEXT: Record<FxKey, (x: number) => string> = {
  build: (x) => `New track and upgrades ${pct(1 - x)} ${x < 1 ? 'cheaper' : 'more costly'}`,
  running: (x) => mulText(x, 'Running costs lower by', 'Running costs higher by'),
  household: (x) => mulText(x, 'Household costs lower by', 'Household costs higher by'),
  strike: (x) => (x < 1 ? `Strikes ${pct(1 - x)} less likely` : `Strikes ${pct(x - 1)} more likely`),
  darkCash: (x) => `The back room costs ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} in cash`,
  darkNotoriety: (x) => `The back room raises ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} notoriety`,
  shot: (x) => `Attempts on your life ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} likely`,
  lobby: (x) => `Your lobbyist moves ${pct(1 - x)} ${x < 1 ? 'fewer' : 'more'} votes`,
  fade: (x) => `Notoriety fades ${pct(1 - x)} ${x < 1 ? 'slower' : 'faster'}`,
  premium: (x) => `A bad name costs ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} in the bond market`,
  loanLimit: (x) => `Bankers lend ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} on your note`,
  revenue: (x) => `Your roads earn ${pct(1 - x)} ${x < 1 ? 'less' : 'more'}`,
  legal: (x) => `Exposure and warrants ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} likely`,
  showCost: (x) => `Your amusements cost ${pct(1 - x)} ${x < 1 ? 'less' : 'more'}`,
  retainerCost: (x) => `Your lawyers' retainer costs ${pct(1 - x)} ${x < 1 ? 'less' : 'more'}`,
  aid: (x) => `Towns and states ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} likely to pay the aid they vote`,
  shellNotoriety: (x) => `A construction company's exposure raises ${pct(1 - x)} ${x < 1 ? 'less' : 'more'} notoriety`,
  loyalty: (x) => `Shareholders ${x > 0 ? 'more' : 'less'} loyal at annual meetings`,
  charter: (x) => `Charters start with ${x > 0 ? 'more' : 'fewer'} friends`,
  bond: (x) => `Your roads borrow ${pts(x)} ${x < 0 ? 'cheaper' : 'more costly'}`,
  loanRate: (x) => `Your own note ${pts(x)} ${x < 0 ? 'cheaper' : 'more costly'}`,
  tradeEdge: (x) => `Share trades go ${pts(x)} ${x > 0 ? 'better' : 'worse'}`,
  backersRate: (x) => `Your backers take ${pts(x)} ${x < 0 ? 'less' : 'more'} a year`,
  recall: (x) => `Your backers bear ${Math.abs(x)} ${x > 0 ? 'more' : 'fewer'} points of notoriety before they call their money`,
  standing: (x) => `You start with ${Math.abs(x)} ${x > 0 ? 'more' : 'less'} standing in society`,
  notorietyFloor: (x) => `Your name never comes cleaner than ${x}`,
  marginDown: (x) => `Your broker lends on ${pct(x)} down`,
};

const FLAG_TEXT: Record<FlagKey, string> = {
  earlyWord: 'Word of great events reaches you a month before the papers have it',
  backersWaitBuilding: 'While your track is going down your backers let a missed quarter pass',
  marginCallMisses: 'A margin call your cash cannot meet counts as a missed payment to your backers',
  panicShortFloor: 'Shorting in a panic leaves your name a little dirtier for good',
};

/** One line for each effect of a set, for a tooltip. */
export function fxLines(fx: Fx): string[] {
  const lines = (Object.keys(fx) as (FxKey | 'flags')[]).filter((k): k is FxKey => k !== 'flags').map((k) => TEXT[k](fx[k]!));
  return [...lines, ...(fx.flags ?? []).map((f) => FLAG_TEXT[f])];
}
