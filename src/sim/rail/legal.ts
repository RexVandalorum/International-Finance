import { inNation } from './era';
import { priced } from './prices';
import { huntFactor } from './agentJobs';
import { attorneyDefence, detectiveSuits } from './agents';
import { difficultyOf } from './difficulty';
import { baronFx } from './baronFx';
import { shotTrait } from './traits';
import type { Rng } from '../rng';
import { charteredStates } from './charters';
import { PLAYER } from './control';
import { counselFactor } from './executives';
import { CONGRESS, effectiveMood, LEGISLATURES } from './politics';
import { baronActive } from './rivals';
import { firmProceeds, listedFirms, tradeFirm } from './firmMarket';
import { printTrade, parOf, sellProceeds, worldOf, type RailGameState, type RailNews } from './railGame';
import { repayFromSale } from './margin';
import { saleLots, sellLot } from './personal';
import { coin, coinRate, cur } from './money';
import { agesOn, die, heirOf } from './succession';
import { anger } from './backlash';

// When a scheme is revealed, the law follows. Shareholders sue for what they
// lost; a prosecutor swears out a warrant in any state where you broke the
// law without the political pull to stop him, and sooner if a rival owns the
// judges. A warrant keeps you out of that state's capitol until it is quashed
// or lapses. And a man with enough enemies may one day meet one on the stairs
// of the Grand Central Hotel, as Jim Fisk did.

export interface Suit {
  railroad: string;
  damages: number;
  months: number;
  cause: string;
  /** The state whose court hears it. */
  state: string;
}

/** Damages a court has ordered you to pay. */
export interface Judgment {
  railroad: string;
  amount: number;
  state: string;
  cause: string;
  /** Months left to pay before you are in contempt. */
  months: number;
  /** You refused, or let the time run out. */
  contempt?: boolean;
}

export interface Warrant {
  state: string;
  cause: string;
  /** Months until it lapses on its own. */
  months: number;
  /** A bench warrant for contempt: it stands until you pay. */
  contempt?: boolean;
}

export interface LegalState {
  suits: Suit[];
  warrants: Warrant[];
  judgments?: Judgment[];
  /** Times you have been arrested. */
  arrests?: number;
  /** Bodyguards at your side. */
  guards?: boolean;
  /** Which bodyguards: watchmen, agency men or Pinkerton men. Missing means Pinkerton men, as before there was a choice. */
  guardTier?: GuardTier;
}

export const SUIT_MONTHS = 6;
/** What a scheme come to light adds to the anger of its state, for its weight. */
export const SCANDAL_HEAT = 0.5;
export const WARRANT_MONTHS = 24;
/** The three kinds of bodyguard, cheapest first. */
export type GuardTier = 'watchmen' | 'agency' | 'pinkerton';
export const GUARD_TIERS: Record<GuardTier, { name: string; mania: string; german: string; japanese: string; monthly: number; cut: number }> = {
  watchmen: { name: 'Hired watchmen', mania: 'A pair of night watchmen', german: 'Two old sergeants', japanese: 'Two old wrestlers', monthly: 400, cut: 1 / 3 },
  agency: { name: 'Private agency men', mania: 'Two retired constables', german: 'Pensioned gendarmes', japanese: 'Retired constables', monthly: 800, cut: 1 / 2 },
  pinkerton: { name: 'Pinkerton men', mania: 'Men off Scotland Yard', german: 'Four hussars on leave', japanese: 'Four swordsmen of the old school', monthly: 1_500, cut: 2 / 3 },
};
export const guardName = (scenarioId: string, t: GuardTier) => inNation(scenarioId, GUARD_TIERS[t].name, GUARD_TIERS[t].mania, GUARD_TIERS[t].german, GUARD_TIERS[t].japanese);
export const GUARD_TIER_IDS = Object.keys(GUARD_TIERS) as GuardTier[];
/** What the best guards, the Pinkerton men, cost a month. */
export const GUARDS_MONTHLY = GUARD_TIERS.pinkerton.monthly;

/** The guards you keep, if any. */
export function guardTier(state: Pick<RailGameState, 'legal'>): GuardTier | null {
  return state.legal?.guards ? state.legal.guardTier ?? 'pinkerton' : null;
}

/** What your guards cost a month, nothing without them. */
export function guardsMonthly(state: Pick<RailGameState, 'legal' | 'priceDrift'>): number {
  const t = guardTier(state);
  return t ? priced(state, GUARD_TIERS[t].monthly) : 0;
}
export const QUASH_NOTORIETY = 5;
/** Months the court gives you to pay damages. */
export const PAY_MONTHS = 3;
/** What purging contempt costs on top of the damages. */
export const CONTEMPT_FINE = 0.25;
export const CONTEMPT_NOTORIETY = 6;
/** Monthly chance the sheriff takes you while you are in contempt. */
export const ARREST_CHANCE = 0.12;
export const ARREST_NOTORIETY = 10;

function legal(state: RailGameState): LegalState {
  return (state.legal ??= { suits: [], warrants: [] });
}

export function warrantIn(state: RailGameState, stateName: string): Warrant | undefined {
  return state.legal?.warrants.find((w) => w.state === stateName);
}

/** States where a railroad runs or holds a charter. */
export function statesOf(state: RailGameState, railroad: string): string[] {
  return [...charteredStates(state, railroad)];
}

/** How far your friends in a state can protect you, from 0 to 1. */
export function pullIn(state: RailGameState, stateName: string): number {
  if ((state.legislatures?.[stateName]?.bought ?? 0) > 0 || (state.judges?.[stateName] ?? 0) > 0) return 1;
  return ((effectiveMood(state, stateName) + 1) / 2) * 0.6;
}

/** A rival baron runs lines in the state and keeps its judges. */
export function rivalJudges(state: RailGameState, stateName: string): boolean {
  if ((state.judges?.[stateName] ?? 0) > 0) return false;
  const { scenario, network } = worldOf(state);
  return Object.entries(state.companies).some(([id, c]) => {
    const b = scenario.barons.find((x) => x.id === c.controller);
    if (!b || !baronActive(state, b) || !(b.aims?.aggression ?? 0)) return false;
    return network.railroads.get(id)?.segments.some((s) => network.cities.get(s.from)?.state === stateName || network.cities.get(s.to)?.state === stateName);
  });
}

/** Chance a prosecutor swears out a warrant for an offence of this weight in a state. */
export function warrantChance(state: RailGameState, stateName: string, severity: number): number {
  if (!LEGISLATURES[stateName]) return 0;
  return Math.min(0.95, severity * (1 - pullIn(state, stateName)) * (rivalJudges(state, stateName) ? 1.5 : 1) * counselFactor(state) * difficultyOf(state).legal * baronFx(state, 'legal'));
}

export function quashCost(state: Pick<RailGameState, 'priceDrift'>, stateName: string): number {
  return priced(state, Math.round(((LEGISLATURES[stateName]?.price ?? 50_000) * 0.5) / 1000) * 1000);
}

// ─── What is worth a lawsuit, and what is worth a hearing ─────────
//
// Nobody hires counsel to sue for a few hundred dollars, and no legislature
// calls a witness over pocket money. The Erie suits of 1868 were over millions,
// the Crédit Mobilier committee over twenty-odd million, the Hepburn committee
// over a whole trade's rebates. So a sum has to be large beside the road it was
// taken from before its shareholders go to law, and larger still before a
// committee sits. A notorious man is sued and summoned for less: every lawyer
// and every member wants his name on the case.

/** Least damages worth a suit, in dollars, whatever the road: a lawyer's fee and a year in court. */
export const SUIT_FLOOR = 10_000;
/** Share of a road's paid-in capital its shareholders will sue to get back. */
export const SUIT_SHARE = 0.005;
/** Least sum a committee will sit over, in dollars. */
export const INQUIRY_FLOOR = 50_000;
/** Share of the roads' paid-in capital that makes a committee sit. */
export const INQUIRY_SHARE = 0.02;
/** Notoriety above which the papers and the members come for smaller sums. */
export const NOTORIOUS = 40;

/** Sums in sterling run about a fifth of dollars. */
function inCurrency(dollars: number): number {
  return cur() === '£' && coinRate() === 1 ? dollars / 5 : dollars;
}

/** What the shareholders have paid into a road, at the face of its shares. */
export function paidInCapital(state: RailGameState, railroad: string): number {
  const c = state.companies[railroad];
  return c ? c.shares * parOf(c) : 0;
}

/** How much less it takes for a notorious man: 1 for a quiet one, down to 0.4 at the worst. */
function notorietyDiscount(state: RailGameState): number {
  return 1 - 0.6 * Math.max(0, Math.min(1, (state.notoriety - NOTORIOUS) / (100 - NOTORIOUS)));
}

/** Damages below this and the road's shareholders grumble but do not sue. */
export function suitThreshold(state: RailGameState, railroad: string): number {
  return Math.round(Math.max(inCurrency(SUIT_FLOOR), paidInCapital(state, railroad) * SUIT_SHARE) * notorietyDiscount(state));
}

/** A sum taken from these roads below this and no committee sits. */
export function inquiryThreshold(state: RailGameState, railroads: string[]): number {
  const capital = railroads.reduce((a, id) => a + paidInCapital(state, id), 0);
  return Math.round(Math.max(inCurrency(INQUIRY_FLOOR), capital * INQUIRY_SHARE) * notorietyDiscount(state));
}

/** Chance from 0 to 1 the shareholders sue for these damages: none below the bar, a coin toss at it, near certain at four times it. */
export function suitChance(state: RailGameState, railroad: string, damages: number): number {
  const bar = suitThreshold(state, railroad);
  if (damages <= 0 || damages < bar) return 0;
  return Math.min(0.95, 0.5 + 0.25 * Math.log2(damages / bar) + Math.max(0, state.notoriety - NOTORIOUS) / 200);
}

/** Chance a committee sits over this sum: none below the bar, rising to certain at three times it. */
export function inquiryChance(state: RailGameState, railroads: string[], amount: number): number {
  const bar = inquiryThreshold(state, railroads);
  if (amount <= 0 || amount < bar) return 0;
  return Math.min(1, 0.5 + 0.5 * Math.log(amount / bar) / Math.log(3) + Math.max(0, state.notoriety - NOTORIOUS) / 200);
}

/** How hard a scandal lands, by the sum against what makes a hearing: from a quarter for a trifle to the full weight and a little over. */
export function stakesWeight(state: RailGameState, railroads: string[], amount: number): number {
  const bar = inquiryThreshold(state, railroads);
  return Math.max(0.25, Math.min(1.25, 0.25 + 0.75 * (amount / Math.max(1, bar))));
}

/** A scheme has been revealed: maybe a suit, and maybe warrants in the states where it happened. Mutates the state. */
export function offence(
  state: RailGameState,
  rng: Rng,
  news: RailNews[],
  o: { states: string[]; severity: number; cause: string; /** The house it was done in, where that is not a state. */ body?: string; suit?: { railroad: string; damages: number } },
): void {
  const l = legal(state);
  // The people of the place are told of it too.
  for (const st of new Set([...o.states, ...(o.body ? [o.body] : [])])) anger(state, st, o.severity * SCANDAL_HEAT);
  if (o.suit && o.suit.damages > 0 && !rng.chance(suitChance(state, o.suit.railroad, o.suit.damages))) {
    const short = worldOf(state).network.railroads.get(o.suit.railroad)?.short ?? o.suit.railroad;
    const trifle = o.suit.damages < suitThreshold(state, o.suit.railroad);
    news.push({
      kind: 'scandal',
      railroad: o.suit.railroad,
      text: trifle
        ? `${short} shareholders grumble about ${o.cause} at the meeting, but ${coin(o.suit.damages)} is not worth a lawyer's fee and a year in court. Nobody sues.`
        : `${short} shareholders talk of suing over ${o.cause}, but their lawyers find the evidence too thin to take to court.`,
    });
  } else if (o.suit && o.suit.damages > 0) {
    const venue = suitVenue(state, [...o.states, ...statesOf(state, o.suit.railroad)]);
    l.suits.push({ railroad: o.suit.railroad, damages: Math.round(o.suit.damages / 1000) * 1000, months: SUIT_MONTHS, cause: o.cause, state: venue });
    const short = worldOf(state).network.railroads.get(o.suit.railroad)?.short ?? o.suit.railroad;
    news.push({ pop: 'suit', kind: 'scandal', text: `${short} shareholders sue you in the ${venue} courts for ${coin(Math.round(o.suit.damages / 1000) * 1000)} over ${o.cause}. The case comes up in ${SUIT_MONTHS} months.` });
  }
  for (const st of new Set(o.states)) {
    if (warrantIn(state, st) || !rng.chance(warrantChance(state, st, o.severity))) continue;
    l.warrants.push({ state: st, cause: o.cause, months: WARRANT_MONTHS });
    news.push({
      pop: 'warrant',
      kind: 'scandal',
      text: `A ${st} judge${rivalJudges(state, st) ? ', said to dine with your rivals,' : ''} issues a warrant for your arrest over ${o.cause}. You cannot set foot in the state until it is quashed.`,
    });
  }
}

/** Where shareholders file: the court in the road's states where your friends count for least. */
export function suitVenue(state: RailGameState, states: string[]): string {
  const courts = [...new Set(states)].filter((s) => LEGISLATURES[s] && s !== CONGRESS);
  if (!courts.length) return 'New York';
  return courts.reduce((a, b) => (pullIn(state, b) < pullIn(state, a) ? b : a));
}

/** Chance you win a suit in its court. */
export function suitWinChance(state: RailGameState, s: Suit): number {
  const pull = pullIn(state, s.state);
  // Your own attorney defends you too, and with a road's counsel beside him the two do more than either alone.
  const counsel = 1 - counselFactor(state);
  const yours = attorneyDefence(state) + (attorneyDefence(state) > 0 ? 0.25 * counsel : 0);
  return Math.max(0.05, Math.min(0.92, 0.2 + counsel * 0.8 + (pull >= 1 ? 0.35 : pull * 0.25) - (difficultyOf(state).legal - 1) * 0.15 + detectiveSuits(state) + yours));
}

/** What it takes to settle a judgment now: in contempt, the fine as well. */
export function judgmentDue(j: Judgment): number {
  return Math.round(j.amount * (j.contempt ? 1 + CONTEMPT_FINE : 1));
}

/** What your shares and possessions would fetch if sold now. */
export function saleableAssets(state: RailGameState): number {
  const shares = Object.entries(state.holdings).reduce((s, [id, n]) => s + (state.companies[id] ? sellProceeds(state.companies[id]!, n) : 0), 0)
    + listedFirms(state).reduce((s, { f }) => s + ((f.mine ?? 0) > 0 ? firmProceeds(state, f, f.mine!) : 0), 0);
  return shares - (state.marginLoan ?? 0) + saleLots(state).reduce((s, l) => s + l.value, 0);
}

/**
 * Sell shares, biggest holding first, then possessions, until your cash
 * reaches `need`. Returns what was sold. Mutates the state.
 */
export function sellAssets(state: RailGameState, need: number): string[] {
  const { network } = worldOf(state);
  const sold: string[] = [];
  for (let guard = 0; guard < 300 && state.cash < need; guard++) {
    const entries = Object.entries(state.holdings).filter(([id, n]) => n > 0 && state.companies[id]);
    const firm = listedFirms(state).filter((e) => (e.f.mine ?? 0) > 0).sort((a, b) => b.f.mine! * b.f.quote!.price - a.f.mine! * a.f.quote!.price)[0];
    if (firm && !entries.some(([id, n]) => n * state.companies[id]!.price >= firm.f.mine! * firm.f.quote!.price)) {
      const { f, key } = firm;
      tradeFirm(state, key, 'sell', Math.min(f.mine!, Math.max(20, Math.ceil((need - state.cash) / Math.max(1, f.quote!.price) / 50) * 10)));
      if (!sold.includes(`${f.name} shares`)) sold.push(`${f.name} shares`);
      continue;
    }
    if (!entries.length) break;
    const [id, held] = entries.sort((a, b) => b[1] * state.companies[b[0]]!.price - a[1] * state.companies[a[0]]!.price)[0]!;
    const c = state.companies[id]!;
    const lot = Math.min(held, Math.max(100, Math.ceil((need - state.cash) / Math.max(1, c.price) / 50) * 10));
    const proceeds = sellProceeds(c, lot);
    printTrade(c, lot, 'sell');
    state.holdings[id] = held - lot;
    if (state.holdings[id] === 0) delete state.holdings[id];
    state.cash += repayFromSale(state, proceeds);
    const name = `${network.railroads.get(id)?.short ?? id} shares`;
    if (!sold.includes(name)) sold.push(name);
  }
  const p = state.personal;
  if (p) {
    for (const lot of saleLots(state)) {
      if (state.cash >= need) break;
      sellLot(state, lot.key);
      sold.push(lot.key.startsWith('art:') ? lot.label : lot.label.replace(/^(A|An) /, 'the ').toLowerCase());
    }
  }
  return sold;
}

/** Problems with paying a judgment, or null. */
export function payProblem(state: RailGameState, index: number, sell: boolean): string | null {
  const j = state.legal?.judgments?.[index];
  if (!j) return 'There is no such judgment.';
  const due = judgmentDue(j);
  if (!sell && state.cash < due) return `You need ${formatMoney(due)} in cash. Sell shares or possessions first.`;
  if (sell && state.cash + saleableAssets(state) < due) return 'Everything you own would not cover it.';
  return null;
}

const formatMoney = (n: number) => `${coin(n)}`;

/** Pay a judgment, selling what it takes if `sell`, and purge any contempt. Mutates the state. */
export function payJudgment(state: RailGameState, index: number, sell: boolean, news: RailNews[]): void {
  const l = state.legal!;
  const j = l.judgments![index]!;
  const due = judgmentDue(j);
  const sold = sell && state.cash < due ? sellAssets(state, due) : [];
  state.cash -= due;
  const c = state.companies[j.railroad];
  if (c) c.treasury += j.amount;
  l.judgments!.splice(index, 1);
  const short = worldOf(state).network.railroads.get(j.railroad)?.short ?? j.railroad;
  if (j.contempt) l.warrants = l.warrants.filter((w) => !(w.contempt && w.state === j.state && !l.judgments!.some((x) => x.contempt && x.state === j.state)));
  news.push({
    pop: 'verdict', kind: 'scandal',
    text: `${sold.length ? `You sell ${sold.join(', ')} and ` : 'You '}pay the ${short} shareholders ${formatMoney(due)}${j.contempt ? ', with the fine,' : ''} as the ${j.state} court ordered.${j.contempt ? ' The judge lifts the contempt order.' : ''}`,
  });
}

/** Refuse to pay: the court holds you in contempt and a bench warrant goes out. Mutates the state. */
export function refuseJudgment(state: RailGameState, index: number, news: RailNews[]): void {
  const j = state.legal?.judgments?.[index];
  if (!j || j.contempt) return;
  contempt(state, j, news, `You refuse to pay the ${j.state} judgment.`);
}

function contempt(state: RailGameState, j: Judgment, news: RailNews[], lead: string): void {
  const l = legal(state);
  j.contempt = true;
  state.notoriety = Math.min(100, state.notoriety + CONTEMPT_NOTORIETY);
  if (!l.warrants.some((w) => w.state === j.state && w.contempt)) {
    l.warrants = l.warrants.filter((w) => w.state !== j.state);
    l.warrants.push({ state: j.state, cause: 'contempt of court', months: 0, contempt: true });
  }
  news.push({ pop: 'warrant', kind: 'scandal', text: `${lead} The judge holds you in contempt and issues a bench warrant. The ${j.state} ${inNation(state.scenarioId, 'sheriff', 'sheriff', 'gendarmes', 'police')} may arrest you any day until you pay ${formatMoney(judgmentDue(j))}, the damages and a fine.` });
}

/** Monthly chance the sheriff arrests you for contempt. */
export function arrestChance(state: RailGameState): number {
  const courts = new Set((state.legal?.judgments ?? []).filter((j) => j.contempt).map((j) => j.state));
  if (!courts.size) return 0;
  const homeState = state.personal ? worldOf(state).network.cities.get(state.personal.home)?.state : undefined;
  let p = 0;
  for (const st of courts) {
    const friends = (state.judges?.[st] ?? 0) > 0 ? 0.4 : 1;
    p = 1 - (1 - p) * (1 - ARREST_CHANCE * friends * (st === homeState ? 2 : 1));
  }
  return Math.min(0.6, p);
}

/** Monthly chance an enemy shoots you, as Edward Stokes shot Jim Fisk. */
export function shotChance(state: RailGameState): number {
  if (state.notoriety < 60) return 0;
  const base = ((state.notoriety - 60) / 40) * 0.006 + (state.legal?.warrants.length ?? 0) * 0.001;
  const t = guardTier(state);
  return base * (t ? 1 - GUARD_TIERS[t].cut : 1) * shotTrait(state) * huntFactor(state);
}

/** Suits come to trial, warrants lapse, the guards are paid, and an enemy may be waiting. Mutates the state. */
export function legalMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const l = state.legal;
  if (!l) return;
  const { network } = worldOf(state);
  for (const s of l.suits) {
    s.months -= 1;
    if (s.months > 0) continue;
    const short = network.railroads.get(s.railroad)?.short ?? s.railroad;
    s.state ??= suitVenue(state, statesOf(state, s.railroad));
    if (rng.chance(suitWinChance(state, s))) {
      news.push({ pop: 'verdict', kind: 'scandal', text: `The ${s.state} court throws out the ${short} shareholders' suit. Your lawyers earn their fees.` });
    } else {
      (l.judgments ??= []).push({ railroad: s.railroad, amount: s.damages, state: s.state, cause: s.cause, months: PAY_MONTHS });
      news.push({
        pop: 'verdict', kind: 'scandal',
        text: `The ${s.state} jury finds for the ${short} shareholders, with ${formatMoney(s.damages)} in damages. The court gives you ${PAY_MONTHS} months to pay${state.cash < s.damages ? ', and you will have to sell something to do it' : ''}.`,
      });
    }
  }
  l.suits = l.suits.filter((s) => s.months > 0);
  for (const j of l.judgments ?? []) {
    if (j.contempt) continue;
    j.months -= 1;
    if (j.months > 0) continue;
    const short = network.railroads.get(j.railroad)?.short ?? j.railroad;
    contempt(state, j, news, `The time the ${j.state} court gave you to pay the ${short} shareholders has run out.`);
  }
  if (rng.chance(arrestChance(state))) arrest(state, news);
  for (const w of l.warrants) {
    if (w.contempt) continue;
    w.months -= 1;
    if (w.months === 0) news.push({ kind: 'politics', text: `The ${w.state} warrant lapses. You can go back to the capitol.` });
  }
  l.warrants = l.warrants.filter((w) => w.contempt || w.months > 0);
  if (l.guards) {
    const wage = guardsMonthly(state);
    if (state.cash >= wage) state.cash -= wage;
    else l.guards = false;
  }
  if (!state.finished && rng.chance(shotChance(state))) {
    if (agesOn(state) && heirOf(state)) {
      news.push({ pop: 'shot', kind: 'scandal', text: `You are shot on the stairs of ${inNation(state.scenarioId, 'the Grand Central Hotel', 'your club', 'the Exchange', 'the Exchange')} by a man you ruined.` });
      die(state, news, 'shot');
      return;
    }
    state.finished = true;
    state.shot = true;
    news.push({ pop: 'shot', kind: 'scandal', text: `You are shot on the stairs of ${inNation(state.scenarioId, 'the Grand Central Hotel', 'your club', 'the Exchange', 'the Exchange')} by a man you ruined. You die the next morning. The papers that hounded you print your fortune to ${inNation(state.scenarioId, 'the dollar', 'the pound', 'the thaler', 'the yen')}, and your heirs settle the estate.` });
  }
}

/**
 * The sheriff takes you. A night in Ludlow Street Jail, as Boss Tweed knew it;
 * the court's receiver sells what it must to pay every judgment you defied,
 * with the fines. Mutates the state.
 */
function arrest(state: RailGameState, news: RailNews[]): void {
  const l = legal(state);
  const defied = (l.judgments ?? []).filter((j) => j.contempt);
  const due = defied.reduce((s, j) => s + judgmentDue(j), 0);
  const sold = state.cash < due ? sellAssets(state, due) : [];
  const paid = Math.min(due, Math.max(0, state.cash));
  state.cash -= paid;
  for (const j of defied) {
    const c = state.companies[j.railroad];
    if (c) c.treasury += Math.round(j.amount * (paid / Math.max(1, due)));
  }
  l.judgments = (l.judgments ?? []).filter((j) => !j.contempt);
  l.warrants = l.warrants.filter((w) => !w.contempt);
  l.arrests = (l.arrests ?? 0) + 1;
  state.notoriety = Math.min(100, state.notoriety + ARREST_NOTORIETY);
  if (state.personal) state.personal.standing = Math.max(0, state.personal.standing - 15);
  const states = [...new Set(defied.map((j) => j.state))].join(' and ');
  news.push({
    pop: 'arrest',
    kind: 'scandal',
    text: `The ${states} ${inNation(state.scenarioId, 'sheriff arrests', 'sheriff arrests', 'gendarmes arrest', 'police arrest')} you for contempt of court in front of your office. You spend a week in jail while the court's receiver ${sold.length ? `sells ${sold.join(', ')} and ` : ''}collects ${formatMoney(paid)}${paid < due ? ', all there is,' : ''} for the judgment and the fine. Every paper in the country has the story.`,
  });
}

/** Problems with quashing a warrant, or null. */
export function quashProblem(state: RailGameState, stateName: string): string | null {
  if (!warrantIn(state, stateName)) return 'There is no warrant there.';
  if (warrantIn(state, stateName)?.contempt) return 'Only paying the judgment purges contempt.';
  if (state.cash < quashCost(state, stateName)) return 'You do not have the cash.';
  return null;
}

/** Pay a judge to quash a warrant. Mutates the state. */
export function quash(state: RailGameState, stateName: string, news: RailNews[]): void {
  state.cash -= quashCost(state, stateName);
  state.notoriety = Math.min(100, state.notoriety + QUASH_NOTORIETY);
  state.legal!.warrants = state.legal!.warrants.filter((w) => w.state !== stateName);
  news.push({ pop: 'verdict', kind: 'scandal', text: `A ${stateName} judge finds a flaw in the warrant and quashes it. Nobody asks how.` });
}

/** States where you run a line, for offences committed across your whole empire. */
export function yourStates(state: RailGameState): string[] {
  const out = new Set<string>();
  for (const [id, c] of Object.entries(state.companies)) if (c.controller === PLAYER) for (const s of statesOf(state, id)) out.add(s);
  return [...out];
}
