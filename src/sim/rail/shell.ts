import { difficultyOf } from './difficulty';
import type { Rng } from '../rng';
import { DEFAULT_SPEC, SHELL_MARKUPS, type Project } from './building';
import { counselFactor } from './executives';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { offence, statesOf } from './legal';

// A construction company of your own, after Crédit Mobilier. The railroads
// you run award it their contracts at a markup, and the margin comes to you.
// Every dollar taken raises the talk, and when a newspaper gets the story the
// line's shares fall, your name is in the papers and a committee of Congress
// claws the money back. Shares placed with congressmen keep the story quiet
// for longer, and make it far worse when it breaks.

/** Lawyers and a Pennsylvania charter for a construction company. */
export const SHELL_COST = 50_000;
/** Shares placed with members of Congress, "where they will do most good". */
export const CONGRESS_COST = 100_000;
/** What your company charges the railroad against what the work really costs. */
export const MARKUPS = SHELL_MARKUPS;
/** Each earlier exposé makes the next company this much hotter, and the reckoning this much harsher. */
export const REPEAT_SEVERITY = 0.5;
/** Each earlier exposé adds this share of the profits to what the committee takes back, as fines. */
export const REPEAT_CLAWBACK = 0.25;
/** Months the committee sits before it reports. */
export const INQUIRY_MONTHS = 6;
/** Share of the profits the committee makes you pay back to the railroads. */
export const CLAWBACK = 0.5;

export interface Shell {
  name: string;
  founded: number;
  /** Margin paid out to you so far. */
  profits: number;
  /** Margin taken from each railroad, for restitution. */
  skimmed: Record<string, number>;
  /** How much talk there is: it grows with what you take and fades slowly. */
  exposure: number;
  /** Shares have been placed with congressmen. */
  congress: boolean;
  /** Highest markup ever billed: it sets how hard the committee comes down. */
  worst?: number;
  /** The story is out and the company is finished. */
  exposed?: boolean;
  /** Year it was exposed. */
  closedYear?: number;
  /** Months until the committee reports. */
  inquiry?: number;
  /** Companies of yours exposed before this one was organized. */
  strikes?: number;
}

/** Companies of yours the papers have already exposed. */
export function strikesOf(state: RailGameState): number {
  return (state.pastShells?.length ?? 0) + (state.shell?.exposed ? 1 : 0);
}

/** How much hotter a company runs for its owner's record: 1 for a first offender. */
export function severityOf(s: Shell): number {
  return 1 + REPEAT_SEVERITY * (s.strikes ?? 0);
}

/** A second company needs a straw man in front, and lawyers who charge for their nerve. */
export function shellCost(state: RailGameState): number {
  return SHELL_COST * (1 + strikesOf(state));
}

/** What the committee will take back from this company, as a share of its profits. */
export function clawbackShare(s: Shell): number {
  return clawbackFor(s.worst ?? 1.2) + REPEAT_CLAWBACK * (s.strikes ?? 0);
}

export function shellActive(state: RailGameState): boolean {
  return !!state.shell && !state.shell.exposed;
}

/** Markups from older saves. */
const LEGACY_MARKUPS: Record<string, number> = { modest: 1.15, fat: 1.4, outrageous: 1.8 };

export function markupOf(name: string | undefined): number {
  return MARKUPS[name ?? ''] ?? LEGACY_MARKUPS[name ?? ''] ?? 1;
}

/** Talk each $100,000 of margin raises: a little skim goes unnoticed, a fat one is the talk of the press gallery. */
export function heatOf(markup: number): number {
  const pct = Math.round((markup - 1) * 100);
  return pct <= 5 ? 0.3 : pct <= 10 ? 1 : pct <= 20 ? 3 : 7;
}

/** Monthly chance an engineer or auditor spots the padding while contracts run, by markup. */
export function auditChance(markup: number): number {
  const pct = Math.round((markup - 1) * 100);
  return pct <= 5 ? 0.002 : pct <= 10 ? 0.006 : pct <= 20 ? 0.015 : 0.035;
}

/** Share of the profits the committee makes you repay, by the worst markup you charged. */
export function clawbackFor(worst: number): number {
  return worst <= 1.1 ? CLAWBACK : worst <= 1.2 ? 0.75 : 1;
}

/** How much talk there is, in words. */
export function exposureWord(exposure: number): string {
  if (exposure < 1) return 'Nobody is asking questions.';
  if (exposure < 4) return 'There is talk in the press gallery.';
  if (exposure < 8) return 'Reporters are asking questions about your contracts.';
  return 'A newspaper is digging through your books.';
}

/** Monthly chance a newspaper breaks the story. */
export function exposeChance(state: RailGameState): number {
  const s = state.shell;
  if (!s || s.exposed) return 0;
  // Talk builds up across contracts and fades slowly; padding on work still running can be spotted any month.
  const running = state.projects.filter((p) => p.spec?.contractor === 'shell' && p.stage === 'building' && !p.held).map((p) => markupOf(p.spec?.markup));
  const audit = running.length ? auditChance(Math.max(...running)) : 0;
  const base = s.exposure * 0.004 + (s.exposure > 1 ? state.notoriety * 0.0003 : 0) + audit;
  return Math.min(0.3, base * (s.congress ? 0.5 : 1) * severityOf(s) * difficultyOf(state).legal);
}

export function shellProblem(state: RailGameState, name: string): string | null {
  const s = state.shell;
  if (s && !s.exposed) return 'You already own a construction company.';
  if (!name.trim()) return 'Give it a name.';
  if (state.cash < shellCost(state)) return 'You do not have the cash.';
  return null;
}

export function congressProblem(state: RailGameState): string | null {
  if (!shellActive(state)) return 'You have no construction company.';
  if (state.shell!.congress) return 'The shares are already placed.';
  if (state.cash < CONGRESS_COST) return 'You do not have the cash.';
  return null;
}

/** Your company's margin on a month's work: paid to you. Mutates the state. */
export function takeMargin(state: RailGameState, p: Project, spend: number): void {
  takeMarginOn(state, p.railroad, p.spec?.markup, spend);
}

/** Your company's margin on any contract it holds for a railroad: track, works or a change of gauge. Mutates the state. */
export function takeMarginOn(state: RailGameState, railroad: string, markupName: string | undefined, spend: number): void {
  const s = state.shell;
  if (!s || s.exposed) return;
  const markup = markupOf(markupName);
  const margin = Math.round(spend * (1 - 1 / markup));
  state.cash += margin;
  s.profits += margin;
  s.skimmed[railroad] = (s.skimmed[railroad] ?? 0) + margin;
  s.exposure += (margin / 100_000) * heatOf(markup) * severityOf(s);
  s.worst = Math.max(s.worst ?? 1, markup);
}

function expose(state: RailGameState, news: RailNews[]): void {
  const s = state.shell!;
  const { network } = worldOf(state);
  s.exposed = true;
  s.closedYear = state.year;
  s.inquiry = INQUIRY_MONTHS;
  state.notoriety = Math.min(100, state.notoriety + Math.round((15 + ((s.worst ?? 1.2) - 1) * 50 + (s.congress ? 15 : 0)) * severityOf(s)));
  for (const id of Object.keys(s.skimmed)) {
    const c = state.companies[id];
    if (c) c.price = Math.max(2, Math.round(c.price * 0.8 * 8) / 8);
  }
  // The work goes on with honest contractors, at what it really costs.
  for (const p of state.projects) {
    if (p.spec?.contractor !== 'shell') continue;
    p.cost = Math.round(p.spent + (p.cost - p.spent) / markupOf(p.spec.markup));
    p.spec = { ...p.spec, contractor: DEFAULT_SPEC.contractor, markup: undefined };
  }
  for (const w of [...(state.works ?? []), ...(state.regauges ?? [])]) {
    if (!w.markup) continue;
    w.cost = Math.round(w.spent + (w.cost - w.spent) / markupOf(w.markup));
    delete w.markup;
  }
  const lines = Object.keys(s.skimmed).map((id) => network.railroads.get(id)?.short).filter(Boolean).join(', ');
  news.push({
    kind: 'scandal',
    text: `The Sun prints the books of ${s.name} and names you as its owner${s.strikes ? `, behind a straw man. It is the ${s.strikes === 1 ? 'second' : s.strikes === 2 ? 'third' : 'latest'} such company of yours, and the editors are merciless` : ''}. You have taken $${Math.round(s.profits).toLocaleString('en-US')} out of the ${lines || 'railroads you run'} through padded construction contracts. ${s.congress ? 'Worse, it names the congressmen who took shares, and the House orders an inquiry. ' : 'Congress orders an inquiry. '}The shares fall and the shareholders want their money back.`,
  });
}

/** The talk grows or fades; the story may break; the committee reports. Mutates the state. */
export function shellMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  for (const old of state.pastShells ?? []) inquiryMonth(state, old, news);
  const s = state.shell;
  if (!s) return;
  if (s.exposed) {
    inquiryMonth(state, s, news);
    return;
  }
  if (rng.chance(exposeChance(state))) {
    expose(state, news);
    const s2 = state.shell!;
    for (const [id, amount] of Object.entries(s2.skimmed)) {
      offence(state, rng, news, { states: statesOf(state, id), severity: 0.2 + ((s2.worst ?? 1.2) - 1) + 0.2 * (s2.strikes ?? 0), cause: `the ${s2.name} contracts`, suit: { railroad: id, damages: amount * 0.5 * severityOf(s2) } });
    }
    return;
  }
  s.exposure *= 0.995;
}

/** The committee sits on an exposed company, and in time reports. Mutates the state. */
function inquiryMonth(state: RailGameState, s: Shell, news: RailNews[]): void {
  if (s.inquiry && s.inquiry > 0) {
    s.inquiry -= 1;
    if (s.inquiry === 0) {
      const total = Object.values(s.skimmed).reduce((a, b) => a + b, 0);
      const owed = Math.round(s.profits * clawbackShare(s) * counselFactor(state));
      const paid = Math.min(owed, Math.max(0, state.cash));
      state.cash -= paid;
      for (const [id, amount] of Object.entries(s.skimmed)) {
        const c = state.companies[id];
        if (c && total > 0) c.treasury += (paid * amount) / total;
      }
      news.push({ kind: 'scandal', text: `The committee reports on ${s.name}. ${s.congress ? 'Two congressmen are censured and ' : ''}You are ordered to repay $${owed.toLocaleString('en-US')} to the railroads${paid < owed ? `, and hand over the $${paid.toLocaleString('en-US')} you have` : ''}. ${s.strikes ? 'The fines are heavier for a man who has done it before. ' : ''}No one goes to prison.` });
    }
  }
}
