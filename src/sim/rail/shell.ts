import type { Rng } from '../rng';
import { DEFAULT_SPEC, SHELL_MARKUPS, type Project } from './building';
import { counselFactor } from './executives';
import { worldOf, type RailGameState, type RailNews } from './railGame';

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
/** Years before you can organize another after an exposé. */
export const SHELL_BAN_YEARS = 3;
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
  /** The story is out and the company is finished. */
  exposed?: boolean;
  /** Year it was exposed. */
  closedYear?: number;
  /** Months until the committee reports. */
  inquiry?: number;
}

export function shellActive(state: RailGameState): boolean {
  return !!state.shell && !state.shell.exposed;
}

export function markupOf(name: string | undefined): number {
  return MARKUPS[name ?? ''] ?? 1;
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
  const base = s.exposure * 0.004 + (s.exposure > 1 ? state.notoriety * 0.0003 : 0);
  return Math.min(0.3, base * (s.congress ? 0.5 : 1));
}

export function shellProblem(state: RailGameState, name: string): string | null {
  const s = state.shell;
  if (s && !s.exposed) return 'You already own a construction company.';
  if (s?.closedYear && state.year < s.closedYear + SHELL_BAN_YEARS) return `After the last scandal no lawyer will touch it until ${s.closedYear + SHELL_BAN_YEARS}.`;
  if (!name.trim()) return 'Give it a name.';
  if (state.cash < SHELL_COST) return 'You do not have the cash.';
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
  const s = state.shell;
  if (!s || s.exposed) return;
  const markup = markupOf(p.spec?.markup);
  const margin = Math.round(spend * (1 - 1 / markup));
  state.cash += margin;
  s.profits += margin;
  s.skimmed[p.railroad] = (s.skimmed[p.railroad] ?? 0) + margin;
  s.exposure += (margin / 100_000) * (markup - 1);
}

function expose(state: RailGameState, news: RailNews[]): void {
  const s = state.shell!;
  const { network } = worldOf(state);
  s.exposed = true;
  s.closedYear = state.year;
  s.inquiry = INQUIRY_MONTHS;
  state.notoriety = Math.min(100, state.notoriety + 20 + (s.congress ? 15 : 0));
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
  const lines = Object.keys(s.skimmed).map((id) => network.railroads.get(id)?.short).filter(Boolean).join(', ');
  news.push({
    kind: 'scandal',
    text: `The Sun prints the books of ${s.name} and names you as its owner. You have taken $${Math.round(s.profits).toLocaleString('en-US')} out of the ${lines || 'railroads you run'} through padded construction contracts. ${s.congress ? 'Worse, it names the congressmen who took shares, and the House orders an inquiry. ' : 'Congress orders an inquiry. '}The shares fall and the shareholders want their money back.`,
  });
}

/** The talk grows or fades; the story may break; the committee reports. Mutates the state. */
export function shellMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const s = state.shell;
  if (!s) return;
  if (s.exposed) {
    if (s.inquiry && s.inquiry > 0) {
      s.inquiry -= 1;
      if (s.inquiry === 0) {
        const total = Object.values(s.skimmed).reduce((a, b) => a + b, 0);
        const owed = Math.round(s.profits * CLAWBACK * counselFactor(state));
        const paid = Math.min(owed, Math.max(0, state.cash));
        state.cash -= paid;
        for (const [id, amount] of Object.entries(s.skimmed)) {
          const c = state.companies[id];
          if (c && total > 0) c.treasury += (paid * amount) / total;
        }
        news.push({ kind: 'scandal', text: `The committee reports on ${s.name}. ${s.congress ? 'Two congressmen are censured and ' : ''}You are ordered to repay $${owed.toLocaleString('en-US')} to the railroads${paid < owed ? `, and hand over the $${paid.toLocaleString('en-US')} you have` : ''}. No one goes to prison.` });
      }
    }
    return;
  }
  if (rng.chance(exposeChance(state))) {
    expose(state, news);
    return;
  }
  s.exposure *= 0.97;
}
