import { japaneseErrands, japaneseLobbyists, japanesePresets } from './japanesePolitics';
import { GERMAN_LOBBYISTS, GERMAN_PRESETS, GERMAN_WORDS } from './germanPolitics';
import { priced } from './prices';
import { legalChance } from './difficulty';
import type { Rng } from '../rng';
import { PLAYER } from './control';
import { BILLS, type BillId } from './federal';
import { offence } from './legal';
import { bringOff, GAIN_ORDER, GAINS, gainApplies, hasGain, NEIGHBORS, playerStates, type GainKind } from './lobbying';
import { AID_ACT_MONTHS, aidActPays, aidActPerMile, CONGRESS, effectiveMood, LEGISLATURES } from './politics';
import { charterSupport } from './charters';
import { isBritain, isPacific, isSouth, onEra, refill, inNation, isGermany, isJapan } from './era';
import { southLobbyists } from './south';
import { westLobbyists } from './west';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { lobbyTrait } from './traits';
import { coin } from './money';
import { ANTI_PASS_FACTOR, billBefore, billTitle, leanStateBills, wantOf } from './stateBills';
import { markup, noteSpend } from './backlash';

// The lobbyist. You hire a man, pay his salary, and give him a monthly
// budget to spend on the legislatures and Congress you choose. The more he
// spends in a place, and the better his friends there, the more he gets
// done on his own. Special projects are errands you pay for on top.

export type LobbyistId = 'ward' | 'weed' | 'hanley' | 'beckwith' | 'pruitt' | 'doyle' | 'dyson' | 'hooper' | 'macrae' | 'lloyd' | 'quill' | 'tapper'
  | 'wentzel' | 'brabeck' | 'haller' | 'oehme' | 'spatz';

export interface Lobbyist {
  id: LobbyistId;
  name: string;
  /** What the papers call him. */
  title: string;
  blurb: string;
  /** His own pay, a month, on top of the budget. */
  salary: number;
  /** Agents he keeps in the capitols. */
  agents: number;
  /** Capitols where his agents are thick on the ground: his money goes half as far again there. */
  network: string[];
  /** How far each dollar goes in a state house. */
  reach: number;
  /** How far each dollar goes in Congress. */
  congress: number;
  /** Odds on special projects, as a multiplier. */
  fixer: number;
  /** How likely he is to be caught, as a multiplier: lower is safer. */
  exposure: number;
}

export const LOBBYISTS = ({
  ward: {
    id: 'ward', name: 'Sam Ward', title: 'The King of the Lobby',
    blurb: 'Gourmet, poet and the best-loved host in Washington. Congressmen come for the terrapin and stay for the arguments.',
    salary: 2_500, agents: 9, network: ['Congress', 'New York', 'Maryland'], reach: 1, congress: 1.6, fixer: 1.05, exposure: 0.8,
  },
  weed: {
    id: 'weed', name: 'Thurlow Weed', title: 'The Wizard of the Lobby',
    blurb: 'Forty years the boss of Albany. He knows which members can be had and for how much, and so do they.',
    salary: 2_000, agents: 8, network: ['New York', 'Pennsylvania'], reach: 1.3, congress: 0.8, fixer: 1.15, exposure: 1,
  },
  hanley: {
    id: 'hanley', name: 'Col. Elias Hanley', title: 'The Ohio Valley man',
    blurb: 'A war colonel with friends in every county seat between Pittsburgh and Indianapolis.',
    salary: 1_200, agents: 7, network: ['Ohio', 'West Virginia', 'Indiana', 'Pennsylvania'], reach: 1.1, congress: 0.7, fixer: 1, exposure: 1,
  },
  beckwith: {
    id: 'beckwith', name: 'Major Cyrus Beckwith', title: 'The prairie lobbyist',
    blurb: 'Knows the Springfield and Jefferson City crowd, and the Grange men better than they know themselves.',
    salary: 1_200, agents: 6, network: ['Illinois', 'Missouri', 'Michigan', 'Indiana'], reach: 1.1, congress: 0.7, fixer: 1, exposure: 1,
  },
  pruitt: {
    id: 'pruitt', name: 'Abel Pruitt', title: 'The honest lobbyist',
    blurb: 'Two terms in Congress and never a breath of scandal. He persuades rather than pays, which is slower but safe.',
    salary: 1_800, agents: 4, network: ['Congress'], reach: 0.8, congress: 1.2, fixer: 0.75, exposure: 0.35,
  },
  doyle: {
    id: 'doyle', name: 'Patrick Doyle', title: 'A ward heeler',
    blurb: 'Cheap, willing and not particular. He gets things done, and sometimes gets caught doing them.',
    salary: 500, agents: 3, network: [], reach: 0.8, congress: 0.5, fixer: 0.95, exposure: 1.8,
  },
} as Partial<Record<LobbyistId, Lobbyist>>) as Record<LobbyistId, Lobbyist>;

const AMERICAN_LOBBYISTS = { ...LOBBYISTS };

/** The parliamentary agents and the club men of Westminster. Invented, though the trade was real. */
const BRITISH_LOBBYISTS: Partial<Record<LobbyistId, Lobbyist>> = {
  dyson: {
    id: 'dyson', name: 'Mr. Thomas Dyson', title: 'The parliamentary agent',
    blurb: 'A solicitor of Great George Street who has carried two hundred private bills through committee. He knows every clerk, every standing order and every member\'s price in claret.',
    salary: 600, agents: 9, network: ['Parliament', 'England'], reach: 1.1, congress: 1.5, fixer: 1.1, exposure: 0.8,
  },
  hooper: {
    id: 'hooper', name: 'Captain Hooper', title: 'The club man',
    blurb: 'Half-pay, and a member of the Carlton, the Reform and Crockford\'s. He can put a word in any ear at Westminster over a rubber of whist.',
    salary: 500, agents: 6, network: ['Parliament'], reach: 0.9, congress: 1.4, fixer: 1, exposure: 1,
  },
  macrae: {
    id: 'macrae', name: 'Mr. Alexander Macrae, W.S.', title: 'The Edinburgh agent',
    blurb: 'A Writer to the Signet who acts for half the Scottish schemes. The Scottish members dine with him when they are in town.',
    salary: 300, agents: 5, network: ['Scotland'], reach: 1.3, congress: 0.8, fixer: 1, exposure: 0.9,
  },
  lloyd: {
    id: 'lloyd', name: 'Mr. Owen Lloyd', title: 'The Welsh border man',
    blurb: 'Agent to three ironmasters and two marquesses. He knows the Welsh members and the Shropshire squires.',
    salary: 300, agents: 4, network: ['Wales', 'England'], reach: 1.1, congress: 0.7, fixer: 1, exposure: 1,
  },
  quill: {
    id: 'quill', name: 'Mr. Septimus Quill', title: 'The honest agent',
    blurb: 'Once a clerk of the House. He persuades rather than pays, with evidence and engineers\' plans, which is slower but safe.',
    salary: 450, agents: 4, network: ['Parliament'], reach: 0.8, congress: 1.2, fixer: 0.75, exposure: 0.35,
  },
  tapper: {
    id: 'tapper', name: 'Mr. Tapper', title: 'A touter',
    blurb: 'Cheap, willing and not particular. He haunts the lobby and the committee corridors, and sometimes gets caught doing it.',
    salary: 120, agents: 3, network: [], reach: 0.8, congress: 0.5, fixer: 0.95, exposure: 1.8,
  },
};

export const LOBBYIST_ORDER = Object.keys(LOBBYISTS) as LobbyistId[];
const AMERICAN_ORDER = [...LOBBYIST_ORDER];
const BRITISH_ORDER = Object.keys(BRITISH_LOBBYISTS) as LobbyistId[];

export type BudgetTier = 'none' | 'modest' | 'generous' | 'lavish' | 'extraordinary';

export const BUDGETS: Record<BudgetTier, { label: string; monthly: number; risk: number; odds: number }> = {
  none: { label: 'None', monthly: 0, risk: 0, odds: 0.4 },
  modest: { label: 'Modest', monthly: 1_000, risk: 0, odds: 0.5 },
  generous: { label: 'Generous', monthly: 3_000, risk: 0.01, odds: 0.6 },
  lavish: { label: 'Lavish', monthly: 8_000, risk: 0.03, odds: 0.7 },
  extraordinary: { label: 'Extraordinary', monthly: 15_000, risk: 0.06, odds: 0.8 },
};

export const BUDGET_ORDER = Object.keys(BUDGETS) as BudgetTier[];

/** Broad selections that tick the capitols for him. */
export type LobbyPreset = 'chartered' | 'pending' | 'expansion' | 'congress';

export const PRESETS: Record<LobbyPreset, { label: string; blurb: string }> = {
  chartered: { label: 'Chartered railroads', blurb: 'the states your roads run in' },
  pending: { label: 'Pending charters', blurb: 'every state with a charter before its legislature, yours or a rival\'s' },
  expansion: { label: 'Expansion opportunities', blurb: 'the states next door to yours' },
  congress: { label: 'Congress', blurb: 'the bills before Congress' },
};

export const PRESET_ORDER = Object.keys(PRESETS) as LobbyPreset[];

const AMERICAN_PRESETS = { ...PRESETS };
const BRITISH_PRESETS: typeof PRESETS = {
  chartered: { label: 'Where your lines run', blurb: 'the committees for the countries your lines run in' },
  pending: { label: 'Bills before Parliament', blurb: 'every committee with a railway bill before it, yours or a rival\'s' },
  expansion: { label: 'Expansion opportunities', blurb: 'the countries next door to yours' },
  congress: { label: 'Parliament', blurb: 'the public bills before the House' },
};

onEra((id) => {
  refill(LOBBYISTS, (isBritain(id) ? BRITISH_LOBBYISTS : isGermany(id) ? GERMAN_LOBBYISTS : isJapan(id) ? japaneseLobbyists() : isPacific(id) ? westLobbyists(AMERICAN_LOBBYISTS) : isSouth(id) ? southLobbyists(AMERICAN_LOBBYISTS) : AMERICAN_LOBBYISTS) as Record<LobbyistId, Lobbyist>);
  refill(LOBBYIST_ORDER, inNation(id, AMERICAN_ORDER, BRITISH_ORDER, Object.keys(GERMAN_LOBBYISTS) as LobbyistId[], Object.keys(japaneseLobbyists()) as LobbyistId[]));
  refill(PRESETS, inNation(id, AMERICAN_PRESETS, BRITISH_PRESETS, GERMAN_PRESETS, japanesePresets()));
});

export function hired(state: RailGameState): Lobbyist | undefined {
  return state.lobbyHire ? LOBBYISTS[state.lobbyHire] : undefined;
}

export function lobbyistName(state: RailGameState): string {
  return hired(state)?.name ?? 'Your lobbyist';
}

/** The most the spending slider goes to. */
export const LOBBY_SPEND_MAX = BUDGETS.extraordinary.monthly;

/** Dollars a month he has to spend: the slider, or else the old tier. */
export function budgetMonthly(state: RailGameState): number {
  if (!state.lobbyHire) return 0;
  return state.lobbySpend ?? priced(state, BUDGETS[state.lobbyBudget ?? 'none'].monthly);
}

/** Risk and odds for any monthly sum, drawn between the tiers. */
export function budgetAt(monthly: number, price = 1): { monthly: number; risk: number; odds: number } {
  // The tiers are in the map's own money: a sum this year is worth what it buys.
  const pts = BUDGET_ORDER.map((t) => ({ ...BUDGETS[t], monthly: BUDGETS[t].monthly * price }));
  if (monthly <= 0) return { monthly: 0, risk: pts[0]!.risk, odds: pts[0]!.odds };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    if (monthly <= b.monthly) {
      const f = (monthly - a.monthly) / (b.monthly - a.monthly);
      return { monthly, risk: a.risk + (b.risk - a.risk) * f, odds: a.odds + (b.odds - a.odds) * f };
    }
  }
  const top = pts[pts.length - 1]!;
  return { monthly, risk: top.risk, odds: top.odds };
}

export function budgetSpec(state: RailGameState): { monthly: number; risk: number; odds: number } {
  return budgetAt(budgetMonthly(state), state.priceDrift ?? 1);
}

/** The tier a sum falls in, for its name. */
export function tierAt(monthly: number, price = 1): BudgetTier {
  return BUDGET_ORDER.find((t) => monthly <= BUDGETS[t].monthly * price) ?? 'extraordinary';
}

export function budgetOf(state: RailGameState): BudgetTier {
  return tierAt(budgetMonthly(state), state.priceDrift ?? 1);
}

/** What he costs a month: salary and budget. */
export function lobbyCost(state: RailGameState): number {
  const l = hired(state);
  return l ? priced(state, l.salary) + budgetMonthly(state) : 0;
}

/** Every body he could work: the state legislatures in the scenario, and Congress. */
export function bodies(): string[] {
  return Object.keys(LEGISLATURES).sort((a, b) => (a === CONGRESS ? 1 : b === CONGRESS ? -1 : a.localeCompare(b)));
}

/** The bodies a preset covers just now. */
export function presetBodies(state: RailGameState, preset: LobbyPreset): string[] {
  const mine = playerStates(state);
  let out: string[];
  if (preset === 'chartered') out = [...mine];
  else if (preset === 'pending') out = state.projects.filter((p) => p.stage === 'charter').flatMap((p) => p.states ?? []);
  else if (preset === 'expansion') out = [...mine].flatMap((s) => NEIGHBORS[s] ?? []).filter((s) => !mine.has(s));
  else out = [CONGRESS];
  return [...new Set(out)].filter((s) => LEGISLATURES[s]);
}

/** Whether he works a body: your own tick or untick, or else any preset that covers it. */
export function isTarget(state: RailGameState, body: string): boolean {
  const manual = state.lobbyManual?.[body];
  if (manual !== undefined) return manual;
  return (state.lobbyPresets ?? []).some((p) => presetBodies(state, p).includes(body));
}

export function lobbyTargets(state: RailGameState): string[] {
  return bodies().filter((b) => isTarget(state, b));
}

/** Each target's share of the budget: bigger bodies take more money to move. */
export function lobbyShares(state: RailGameState): Map<string, number> {
  const t = lobbyTargets(state);
  const total = t.reduce((s, b) => s + LEGISLATURES[b]!.price, 0);
  return new Map(t.map((b) => [b, total ? LEGISLATURES[b]!.price / total : 0]));
}

/** Dollars a month he spends in a body. */
export function lobbySpend(state: RailGameState, body: string): number {
  return Math.round(budgetMonthly(state) * (lobbyShares(state).get(body) ?? 0));
}

/** How far his money goes in a body. */
export function reachIn(l: Lobbyist, body: string): number {
  return (body === CONGRESS ? l.congress : l.reach) * (l.network.includes(body) ? 1.5 : 1);
}

/** Toggle a preset: its bodies follow it again, whatever you ticked by hand. Mutates the state. */
export function setPreset(state: RailGameState, preset: LobbyPreset, on: boolean): void {
  const now = new Set(state.lobbyPresets ?? []);
  if (on) now.add(preset);
  else now.delete(preset);
  state.lobbyPresets = PRESET_ORDER.filter((p) => now.has(p));
  for (const b of presetBodies(state, preset)) if (state.lobbyManual) delete state.lobbyManual[b];
}

/** A month of his own work. Mutates the state. */
function lobbyWork(state: RailGameState, l: Lobbyist, rng: Rng, news: RailNews[]): void {
  const tier = budgetSpec(state);
  const shares = lobbyShares(state);
  const inf = (state.lobbyInfluence ??= {});
  for (const b of Object.keys(inf)) {
    inf[b] = inf[b]! * 0.9;
    if (inf[b]! < 0.005) delete inf[b];
  }
  if (!tier.monthly) return;
  const pending = state.projects.filter((p) => (p.owner ?? PLAYER) === PLAYER && p.stage === 'charter');
  for (const [b, w] of shares) {
    const price = priced(state, LEGISLATURES[b]!.price);
    // No free passes for the members: his friends come slower.
    const passes = state.stateLaws?.[b]?.antiPass ? ANTI_PASS_FACTOR : 1;
    inf[b] = (inf[b] ?? 0) + ((tier.monthly * w) / price) * reachIn(l, b) * lobbyTrait(state) * passes / markup(state, b);
    noteSpend(state, b, tier.monthly * w);
    const leg = state.legislatures?.[b];
    if (leg) leg.mood = Math.min(1, leg.mood + Math.min(0.06, inf[b]! * 0.02 * (60_000 / price)));
    if (b === CONGRESS) {
      // In Congress his friends lean every bill your way.
      for (const bill of state.federal?.bills ?? []) bill.support = Math.max(-1, Math.min(1, bill.support + (BILLS[bill.id].good ? 1 : -1) * Math.min(0.04, inf[b]! * 0.02)));
      continue;
    }
    for (const p of pending) if ((p.states ?? []).includes(b)) p.support = (p.support ?? 0) + (0.05 * Math.min(2, inf[b]!)) / Math.max(1, (p.states ?? []).length);
    leanStateBills(state, b, inf[b]!);
    const open = GAIN_ORDER.filter((k) => GAINS[k].needs > 0 && GAINS[k].needs <= inf[b]! && !hasGain(state, b, k) && gainApplies(state, b, k));
    if (open.length && rng.chance(0.15 * Math.min(2, inf[b]! / GAINS[open[0]!].needs))) bringOff(state, b, open[0]!, news);
  }
  if (shares.size && tier.risk > 0 && rng.chance(legalChance(state, tier.risk * l.exposure))) {
    let r = rng.next();
    let caught = [...shares.keys()][0]!;
    for (const [b, w] of shares) {
      caught = b;
      if ((r -= w) <= 0) break;
    }
    state.notoriety = Math.min(100, state.notoriety + 6);
    const leg = state.legislatures?.[caught];
    if (leg) leg.mood = Math.max(-1, leg.mood - 0.15);
    if (inf[caught]) inf[caught] = inf[caught]! * 0.5;
    news.push({ pop: 'bribery', kind: 'scandal', text: `A clerk ${caught === CONGRESS ? (CONGRESS === 'Parliament' ? 'in the Committee Office at Westminster' : 'on Capitol Hill') : CONGRESS === 'Parliament' ? `of the ${caught} committees` : `in the ${caught} capitol`} talks. ${l.name} has been paying members' hotel bills on your account. Some of his friends there go quiet.` });
    offence(state, rng, news, { states: caught === CONGRESS ? [] : [caught], body: caught, severity: 0.2, cause: 'corrupting the legislature' });
  }
}

// Special projects: errands paid for now and done next month.

export type ProjectKind =
  | 'passCharter' | 'blockCharter' | 'buyJudges' | 'stallGranger' | 'repealGranger' | 'dropWarrant'
  | 'aidBonds' | 'aidAct' | 'rightOfWay' | 'taxRelief' | 'smearRival' | 'buyVotes';

export interface ProjectSpec {
  label: string;
  blurb: string;
  /** Cost as a share of what the legislature costs to buy. */
  share: number;
  exposure: number;
  notoriety: number;
  /** Congress only, states only, or either. */
  where: 'state' | 'congress' | 'any';
  /** What else it needs chosen. */
  needs?: 'ownCharter' | 'rivalCharter' | 'bill';
  /** Which heading it sits under on the special-projects form. */
  group: ProjectGroup;
}

/** The headings the special projects are sorted under. */
export type ProjectGroup = 'charters' | 'business' | 'law' | 'rates' | 'votes';
export const PROJECT_GROUPS: Record<ProjectGroup, string> = { charters: 'Charters', business: 'Business', law: 'Law', rates: 'Rates', votes: 'Votes' };
export const PROJECT_GROUP_ORDER = Object.keys(PROJECT_GROUPS) as ProjectGroup[];

export const PROJECTS: Record<ProjectKind, ProjectSpec> = {
  passCharter: { label: 'Push your charter through', blurb: 'He buys enough members to see your charter passed.', share: 0.4, exposure: 0.12, notoriety: 6, where: 'state', needs: 'ownCharter', group: 'charters' },
  blockCharter: { label: 'Buy votes against a rival charter', blurb: 'He buys enough members to vote the charter down.', share: 0.5, exposure: 0.15, notoriety: 8, where: 'state', needs: 'rivalCharter', group: 'charters' },
  buyJudges: { label: 'Buy the judges', blurb: 'For two years warrants are hard to swear out against you there, and suits go your way.', share: 0.6, exposure: 0.2, notoriety: 10, where: 'state', group: 'law' },
  stallGranger: { label: 'Bury the Granger bill', blurb: 'The rate bill stays in committee for a year, however the farmers feel.', share: 0.4, exposure: 0.12, notoriety: 6, where: 'state', group: 'rates' },
  repealGranger: { label: 'Repeal the Granger law', blurb: 'The legislature repeals the rate law. It takes a great many votes.', share: 0.9, exposure: 0.2, notoriety: 10, where: 'state', group: 'rates' },
  dropWarrant: { label: 'Have the prosecutor drop a warrant', blurb: 'The warrant against you there is quietly dropped. Contempt of court is beyond him.', share: 0.5, exposure: 0.2, notoriety: 8, where: 'state', group: 'law' },
  aidBonds: { label: 'Get a bond issue voted', blurb: 'The towns may vote bigger aid bonds for your new lines there for a year and a half.', share: 0.35, exposure: 0.06, notoriety: 3, where: 'state', group: 'business' },
  aidAct: { label: 'Pass a railroad aid act', blurb: 'For five years the state pays every new line built in it so much a mile, yours and your rivals\' alike, and its towns vote half as much again in bonds. A friendly legislature passes it more readily.', share: 0.9, exposure: 0.1, notoriety: 5, where: 'state', group: 'business' },
  rightOfWay: { label: 'Pass a right-of-way act', blurb: 'For two years new lines into or out of the state cost 8% less.', share: 0.5, exposure: 0.08, notoriety: 4, where: 'state', group: 'business' },
  taxRelief: { label: 'Win tax relief', blurb: 'A year of tax rebates on every mile of your track there.', share: 0.3, exposure: 0.06, notoriety: 3, where: 'state', group: 'business' },
  smearRival: { label: 'Plant stories against your rivals', blurb: 'The state papers turn on your rivals, and their charters there lose ground for a year.', share: 0.25, exposure: 0.1, notoriety: 5, where: 'state', group: 'charters' },
  buyVotes: { label: 'Buy votes on a bill', blurb: 'He buys members to swing a bill before Congress or a state house your way.', share: 0.4, exposure: 0.18, notoriety: 8, where: 'any', needs: 'bill', group: 'votes' },
};

export const PROJECT_ORDER = Object.keys(PROJECTS) as ProjectKind[];

// The same errands as Westminster and the country towns knew them.
const AMERICAN_PROJECTS = { ...PROJECTS };
const BRITISH_WORDS: Partial<Record<ProjectKind, { label: string; blurb: string }>> = {
  passCharter: { label: 'Push your bill through committee', blurb: 'He sees enough members of the committee to have your bill reported.' },
  blockCharter: { label: 'Oppose a rival bill', blurb: 'He briefs counsel, packs the committee and has the rival bill thrown out.' },
  buyJudges: { label: 'Square the magistrates', blurb: 'For two years warrants are hard to swear out against you there, and suits go your way.' },
  stallGranger: { label: 'Bury the rates bill', blurb: 'The bill to cut your fares and rates stays in committee for a year.' },
  repealGranger: { label: 'Repeal the rates act', blurb: 'Parliament repeals the rates act. It takes a great many votes.' },
  dropWarrant: { label: 'Have the prosecution dropped', blurb: 'The warrant against you there is quietly withdrawn. Contempt of court is beyond him.' },
  aidAct: { label: 'Carry a railway guarantee', blurb: 'For five years the country guarantees a dividend on every new mile, yours and your rivals\' alike.' },
  aidBonds: { label: 'Win over the landowners', blurb: 'For a year and a half the landowners on your new lines there take shares for their land, and the towns subscribe more.' },
  rightOfWay: { label: 'Ease the land clauses', blurb: 'For two years the land for new lines into or out of the country costs 8% less.' },
  taxRelief: { label: 'Lower the parish rates', blurb: 'A year of relief from the poor-rate on every mile of your track there.' },
  smearRival: { label: 'Plant stories against your rivals', blurb: 'The papers turn on your rivals, and their bills there lose ground for a year.' },
  buyVotes: { label: 'Buy votes on a bill', blurb: 'He buys members to swing a bill before Parliament your way.' },
};
onEra((id) => {
  const words = inNation<Partial<Record<ProjectKind, { label: string; blurb: string }>>>(id, {}, BRITISH_WORDS, GERMAN_WORDS, japaneseErrands());
  for (const k of PROJECT_ORDER) PROJECTS[k] = { ...AMERICAN_PROJECTS[k], ...(words[k] ?? {}) };
});

export interface ProjectOrder {
  kind: ProjectKind;
  /** The state, or Congress. */
  state: string;
  project?: string;
  bill?: BillId;
  /** For buyVotes: 1 for the bill, -1 against. */
  side?: 1 | -1;
  /** The odds he had when he took the money. */
  odds?: number;
}

export const JUDGE_MONTHS = 24;
export const STALL_MONTHS = 12;
export const BLOCK_OPPOSITION = 0.6;
export const PASS_SUPPORT = 0.6;
export const BUY_VOTES = 0.35;

export function projectCost(state: Pick<RailGameState, 'priceDrift' | 'backlash'>, o: { kind: ProjectKind; state: string }): number {
  return priced(state, Math.round(((LEGISLATURES[o.state]?.price ?? 50_000) * PROJECTS[o.kind].share * markup(state, o.state)) / 1000) * 1000);
}

/** Odds a project comes off: his skill, his budget, and his friends there. */
export function projectOdds(state: RailGameState, o: { state: string }): number {
  const l = hired(state);
  if (!l) return 0;
  const friends = Math.min(1.5, state.lobbyInfluence?.[o.state] ?? 0) * 0.1;
  return Math.min(0.95, budgetSpec(state).odds * l.fixer + friends + (l.network.includes(o.state) ? 0.05 : 0));
}

/** The projects that could do something in a body just now. */
export function projectsFor(body: string): ProjectKind[] {
  return PROJECT_ORDER.filter((k) => PROJECTS[k].where === 'any' || (PROJECTS[k].where === 'congress') === (body === CONGRESS));
}

export function projectProblem(state: RailGameState, o: ProjectOrder): string | null {
  const l = hired(state);
  if (!l) return 'Hire a lobbyist first.';
  const spec = PROJECTS[o.kind];
  const info = LEGISLATURES[o.state];
  if (!spec || !info) return 'Choose a state.';
  if (spec.where !== 'any' && (spec.where === 'congress') !== (o.state === CONGRESS)) return spec.where === 'congress' ? `That is for ${CONGRESS}.` : 'Choose a state.';
  const leg = state.legislatures?.[o.state];
  if (o.kind !== 'dropWarrant' && state.legal?.warrants.some((w) => w.state === o.state)) return `There is a warrant for your arrest in ${o.state}.`;
  if ((state.lobbyOrders ?? []).some((x) => x.kind === o.kind && x.state === o.state && x.project === o.project && x.bill === o.bill)) return 'He is already on it.';
  const p = o.project ? state.projects.find((x) => x.id === o.project) : undefined;
  switch (o.kind) {
    case 'passCharter':
      if (!p || p.stage !== 'charter' || (p.owner ?? PLAYER) !== PLAYER) return 'Choose one of your charters before the legislature.';
      if (!(p.states ?? []).includes(o.state)) return 'That legislature has no say in it.';
      break;
    case 'blockCharter':
      if (!p || p.stage !== 'charter' || (p.owner ?? PLAYER) === PLAYER) return 'Choose a rival charter before the legislature.';
      if (!(p.states ?? []).includes(o.state)) return 'That legislature has no say in it.';
      if (p.bribed === 'block' || (p.blocked ?? []).includes(o.state)) return 'The votes are already bought.';
      break;
    case 'buyJudges':
      if ((state.judges?.[o.state] ?? 0) > 0) return `The ${o.state} bench is already yours.`;
      break;
    case 'stallGranger':
      if (!info.granger) return 'There is no Granger movement there.';
      if (state.year < info.granger - 1) return `The Grange will not organize there until about ${info.granger}.`;
      if (leg?.granger) return 'The Granger law has passed. Repeal it instead.';
      if ((leg?.stalled ?? 0) > 0) return 'The bill is already buried in committee.';
      break;
    case 'repealGranger':
      if (!leg?.granger) return 'There is no Granger law there to repeal.';
      break;
    case 'dropWarrant':
      if (!state.legal?.warrants.some((w) => w.state === o.state && !w.contempt)) return 'There is no warrant there he can touch.';
      break;
    case 'aidBonds':
    case 'rightOfWay':
    case 'taxRelief':
      if (hasGain(state, o.state, o.kind as GainKind)) return 'That is already done.';
      if (o.kind === 'taxRelief' && !gainApplies(state, o.state, 'taxRelief')) return 'You have no track there to relieve.';
      break;
    case 'aidAct':
      if ((state.aidActs?.[o.state] ?? 0) > 0) return `An aid act is already in force in ${o.state}.`;
      if ((leg?.mood ?? 0) < -0.3) return `The ${o.state} members are too sore at the railroads to vote them money.`;
      break;
    case 'smearRival':
      if (hasGain(state, o.state, 'rivalDelay')) return 'The papers there are already against your rivals.';
      break;
    case 'buyVotes':
      if (o.state !== CONGRESS) {
        if (!billBefore(state, o.state)) return 'No railroad bill is before that legislature.';
      } else if (!o.bill || !state.federal?.bills.some((b) => b.id === o.bill)) return `Choose a bill before ${CONGRESS}.`;
      if (o.side !== 1 && o.side !== -1) return 'Choose a side.';
      break;
  }
  if (state.cash < projectCost(state, o)) return `It takes ${coin(projectCost(state, o))}.`;
  return null;
}

/** Pay for a project: the money goes now, the work next month. Mutates the state; the caller checks projectProblem first. */
export function placeProject(state: RailGameState, o: ProjectOrder): void {
  const paid = projectCost(state, o);
  state.cash -= paid;
  (state.lobbyOrders ??= []).push({ ...o, odds: projectOdds(state, o) });
  noteSpend(state, o.state, paid);
}

function runProjects(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const orders = state.lobbyOrders ?? [];
  if (!orders.length) return;
  state.lobbyOrders = [];
  const who = lobbyistName(state);
  const { network } = worldOf(state);
  for (const o of orders) {
    const spec = PROJECTS[o.kind];
    if (!spec) continue;
    const ok = rng.chance(o.odds ?? 0.5);
    const p = o.project ? state.projects.find((x) => x.id === o.project) : undefined;
    const rr = p ? network.railroads.get(p.railroad)?.short ?? 'the' : '';
    const leg = state.legislatures?.[o.state];
    let done = '';
    let failed = '';
    switch (o.kind) {
      case 'passCharter':
      case 'blockCharter':
        if (!p || p.stage !== 'charter') {
          news.push({ kind: 'politics', text: `The charter ${who} was to work is already decided. He keeps the money for next time, he says.` });
          continue;
        }
        if (o.kind === 'passCharter') {
          if (ok) p.support = (p.support ?? 0) + PASS_SUPPORT;
          done = `${who} has the votes in ${o.state}, and your ${rr} charter will pass there.`;
          failed = `${who} could not find enough ${o.state} members for your ${rr} charter. Your rivals got to them first.`;
        } else {
          if (ok) {
            p.opposition = (p.opposition ?? 0) + BLOCK_OPPOSITION;
            (p.blocked ??= []).push(o.state);
          }
          done = `${who} has the votes in ${o.state}, and the ${rr} charter will find the committee room cold.`;
          failed = `${who} could not buy enough of the ${o.state} members to stop the ${rr} charter. Someone outbid him.`;
        }
        break;
      case 'buyJudges':
        if (ok) (state.judges ??= {})[o.state] = JUDGE_MONTHS;
        done = `The ${o.state} bench is friendly now, for two years.`;
        failed = `The ${o.state} judges take ${who}'s dinners but not his envelopes.`;
        break;
      case 'stallGranger':
        if (ok && leg) leg.stalled = STALL_MONTHS;
        done = `The Granger bill in ${o.state} goes to a committee that never meets. It is safe for a year.`;
        failed = `The Grange men in ${o.state} will not be bought. ${who} comes back with nothing.`;
        break;
      case 'repealGranger':
        if (ok && leg) {
          leg.granger = false;
          leg.stalled = STALL_MONTHS;
        }
        done = `The ${o.state} legislature repeals its Granger law. The roads may set their own rates there again.`;
        failed = `The ${o.state} members will not face the farmers over a repeal. ${who} could not move them.`;
        break;
      case 'dropWarrant':
        if (ok && state.legal) {
          const w = state.legal.warrants.find((x) => x.state === o.state && !x.contempt);
          state.legal.warrants = state.legal.warrants.filter((x) => x !== w);
        }
        done = `The ${o.state} prosecutor lets your warrant drop. ${who} says only that the man has ambitions.`;
        failed = `The ${o.state} prosecutor will not deal. The warrant stands.`;
        break;
      case 'aidBonds':
      case 'rightOfWay':
      case 'taxRelief':
        if (ok) bringOff(state, o.state, o.kind as GainKind, news);
        else failed = `${who} could not get the ${o.state} legislature to act. Maybe next session.`;
        break;
      case 'aidAct': {
        // The bill wants a majority: his money buys some of it, and the members' own feeling for the railroads the rest.
        const passes = ok && rng.chance(Math.max(0.2, Math.min(1, 0.6 + (leg?.mood ?? 0))));
        if (passes) {
          (state.aidActs ??= {})[o.state] = AID_ACT_MONTHS;
          if (leg) leg.mood = Math.max(-1, leg.mood - 0.05);
          const pays = aidActPays(state, o.state);
          news.push({ kind: 'politics', text: pays
            ? `The ${o.state} legislature passes a railroad aid act ${who} had a hand in drafting. For five years every new line in ${o.state} gets ${coin(aidActPerMile(state))} a mile from the state, and the towns may vote half as much again in bonds. Your rivals are as pleased as you are.`
            : `The ${o.state} legislature passes the township aid law ${who} drafted. The constitution forbids the state to give a railroad anything, but for five years its towns and townships may vote half as much again in bonds, for anyone's road.` });
        } else news.push({ kind: 'politics', text: ok
          ? `The ${o.state} aid bill comes to a vote and fails by four. The members from the counties with no railroad coming would not vote to tax their farmers for the ones that have.`
          : `${who} could not get the ${o.state} aid bill out of committee. The canal men and the river towns were against it.` });
        break;
      }
      case 'smearRival':
        if (ok) {
          ((state.lobbyGains ??= {})[o.state] ??= {}).rivalDelay = 12;
          for (const x of state.projects) if (x.stage === 'charter' && (x.owner ?? PLAYER) !== PLAYER && (x.states ?? []).includes(o.state)) x.opposition = (x.opposition ?? 0) + 0.2;
        }
        done = `The ${o.state} papers are full of your rivals' watered stock and wrecked trains. Their charters there will find it hard going.`;
        failed = `The ${o.state} editors print ${who}'s stories, and then print who paid for them.`;
        break;
      case 'buyVotes': {
        if (o.state !== CONGRESS) {
          const sb = billBefore(state, o.state);
          if (!sb) {
            news.push({ kind: 'politics', text: `The ${o.state} bill ${who} was to work on has already been decided.` });
            continue;
          }
          if (ok) sb.support = Math.max(-1, Math.min(1, sb.support + BUY_VOTES * (o.side ?? wantOf(sb))));
          done = `${who} has bought enough ${o.state} members to swing ${billTitle(sb).toLowerCase()} ${(o.side ?? wantOf(sb)) === -1 ? 'against' : 'toward'} passing.`;
          failed = `The ${o.state} members ${who} approached on ${billTitle(sb).toLowerCase()} took his money and voted their consciences.`;
          break;
        }
        const b = state.federal?.bills.find((x) => x.id === o.bill);
        if (!b) {
          news.push({ kind: 'politics', text: `The bill ${who} was to work on has already been decided.` });
          continue;
        }
        if (ok) b.support = Math.max(-1, Math.min(1, b.support + BUY_VOTES * (o.side ?? 1)));
        done = `${who} has bought enough members to swing ${BILLS[b.id].title.toLowerCase()} ${o.side === -1 ? 'against' : 'toward'} passing.`;
        failed = `The members ${who} approached on ${BILLS[b.id].title.toLowerCase()} took his money and voted their consciences.`;
        break;
      }
    }
    if (ok && done) news.push({ kind: 'politics', text: done });
    if (!ok && failed) news.push({ kind: 'politics', text: failed });
    if (rng.chance(legalChance(state, spec.exposure * (hired(state)?.exposure ?? 1)))) {
      state.notoriety = Math.min(100, state.notoriety + spec.notoriety);
      news.push({ pop: 'bribery', kind: 'scandal', text: `The papers have it. You paid ${who} to ${spec.label.toLowerCase()} ${o.state === CONGRESS ? (CONGRESS === 'Parliament' ? 'at Westminster' : 'in Washington') : `in ${o.state}`}.` });
      offence(state, rng, news, { states: o.state === CONGRESS ? [] : [o.state], body: o.state, severity: o.kind === 'buyJudges' ? 0.5 : 0.35, cause: o.kind === 'buyJudges' ? 'corrupting the courts' : o.state === CONGRESS ? `bribing ${CONGRESS}` : 'corrupting the legislature' });
      if (o.kind === 'buyJudges' && state.judges?.[o.state]) delete state.judges[o.state];
    }
  }
}

/** He is paid, works the capitols you chose, and runs his errands. Mutates the state. */
export function lobbyistMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  runProjects(state, rng, news);
  const l = hired(state);
  if (!l) return;
  if (state.cash < lobbyCost(state)) {
    if (state.cash >= priced(state, l.salary) && budgetMonthly(state) > 0) {
      state.lobbyBudget = 'none';
      state.lobbySpend = 0;
      news.push({ kind: 'politics', text: `You cannot fund ${l.name}'s budget this month. He draws his salary and spends nothing.` });
    } else {
      state.lobbyHire = undefined;
      news.push({ kind: 'politics', text: `${l.name} goes unpaid and takes his dinners elsewhere.` });
      return;
    }
  }
  state.cash -= lobbyCost(state);
  lobbyWork(state, l, rng, news);
}

/** Charters and laws before the legislatures and Congress just now, for the top of Politics. */
export interface Debate {
  kind: 'charter' | 'granger' | 'bill';
  body: string;
  title: string;
  detail: string;
  /** The project to open for it. */
  project: ProjectKind;
  projectId?: string;
  bill?: BillId;
  /** For a bill: the side you want. */
  side?: 1 | -1;
  mine?: boolean;
  /** A bill waiting for the house to finish the one before it: nothing to work yet. */
  waiting?: boolean;
  /** Rough odds, 0 to 1, that it passes when the house votes. */
  odds?: number;
}

/**
 * Rough odds a measure passes, from where its votes stand (above 0 it
 * passes) and how long they have to move: the further off the vote, the
 * less anyone can say.
 */
export function passOdds(support: number, monthsLeft: number): number {
  const spread = 0.12 + 0.05 * Math.sqrt(Math.max(0, monthsLeft));
  const p = 1 / (1 + Math.exp(-support / spread));
  return Math.max(0.02, Math.min(0.98, p));
}

export function debates(state: RailGameState): Debate[] {
  const { network } = worldOf(state);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const out: Debate[] = [];
  for (const p of state.projects.filter((x) => x.stage === 'charter')) {
    const mine = (p.owner ?? PLAYER) === PLAYER;
    const rr = network.railroads.get(p.railroad)?.short ?? p.railroad;
    for (const st of p.states ?? []) {
      out.push({ kind: 'charter', body: st, title: `${rr} charter, ${name(p.from)} to ${name(p.to)}`, detail: `${mine ? 'yours' : network.scenario.barons.find((b) => b.id === p.owner)?.name ?? 'a rival'}, vote in ${p.monthsLeft} month${p.monthsLeft === 1 ? '' : 's'}`, project: mine ? 'passCharter' : 'blockCharter', projectId: p.id, mine, odds: passOdds(charterSupport(state, p), p.monthsLeft) });
    }
  }
  for (const [st, info] of Object.entries(LEGISLATURES)) {
    const leg = state.legislatures?.[st];
    if (!info.granger || state.year < info.granger - 1 || !leg || leg.granger) continue;
    // It passes in January if the house is against the railroads and it is not buried in committee.
    const toJan = (13 - state.month) % 12 || 12;
    const odds = (leg.stalled ?? 0) >= toJan ? 0.02 : passOdds(-effectiveMood(state, st), toJan);
    out.push({ kind: 'granger', body: st, title: 'A Granger rate bill', detail: (leg.stalled ?? 0) > 0 ? `buried in committee for ${leg.stalled} more months` : 'would cap railroad rates', project: 'stallGranger', odds });
  }
  for (const b of state.stateBills?.open ?? []) {
    out.push({ kind: 'bill', body: b.body, title: billTitle(b), detail: `vote in ${b.monthsLeft} month${b.monthsLeft === 1 ? '' : 's'}, ${b.support > 0.15 ? 'likely to pass' : b.support < -0.15 ? 'likely to fail' : 'too close to call'}`, project: 'buyVotes', side: wantOf(b), mine: b.mine, odds: passOdds(b.support, b.monthsLeft) });
  }
  for (const b of state.stateBills?.queue ?? []) {
    out.push({ kind: 'bill', body: b.body, title: billTitle(b), detail: 'waits for the bill before it', project: 'buyVotes', side: wantOf(b), mine: b.mine, waiting: true });
  }
  for (const b of state.federal?.bills ?? []) {
    out.push({ kind: 'bill', body: CONGRESS, title: BILLS[b.id].title, detail: `vote in ${b.monthsLeft} month${b.monthsLeft === 1 ? '' : 's'}, ${b.support > 0.15 ? 'likely to pass' : b.support < -0.15 ? 'likely to fail' : 'too close to call'}`, project: 'buyVotes', bill: b.id, side: BILLS[b.id].good ? 1 : -1, odds: passOdds(b.support, b.monthsLeft) });
  }
  return out;
}
