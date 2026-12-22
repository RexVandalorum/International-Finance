import { PLAYER } from './control';
import { isSouth } from './era';
import { hash } from './executives';
import { noteIllicit } from './illicit';
import { handsOf } from './industry';
import { offence } from './legal';
import { cur } from './money';
import { LEGISLATURES, stateOf } from './politics';
import { priced } from './prices';
import type { Rng } from '../rng';
import type { RailGameState, RailNews } from './railGame';

// Convict leasing, as the Southern states practiced it after the war. The
// courts sent freedmen to prison for vagrancy and small debts, and the states
// leased them out by the head to whoever would pay. You may lease a gang and
// work it on your roads' new lines and in your mines and furnaces. It costs a
// fraction of free labor because the men are not paid and are badly fed, and
// they die of it. The game counts the dead, and so will the newspapers.

/** The states that leased their prisoners to railroads and mines, and the years. */
export const CONVICT_STATES: Record<string, [number, number]> = {
  Virginia: [1868, 1890], Tennessee: [1866, 1896], 'North Carolina': [1872, 1894], 'South Carolina': [1877, 1894], Georgia: [1868, 1908], Florida: [1877, 1923],
  Alabama: [1866, 1928], Mississippi: [1867, 1890], Louisiana: [1868, 1901], Arkansas: [1867, 1913], Texas: [1867, 1910],
};

export const GANG_SIZES = [100, 300, 600, 1000] as const;
export type Keep = 'bare' | 'decent';
/** What a man costs a month in lease, guards and keep; and the share of a gang that dies in a year. */
export const KEEP: Record<Keep, { label: string; cost: number; deaths: number }> = {
  bare: { label: 'Bare keep', cost: 9, deaths: 0.14 },
  decent: { label: 'Decent keep', cost: 14, deaths: 0.04 },
};
/** What a free laborer earns in a month: what a convict's work is worth to whoever has it. */
export const FREE_WAGE = 36;
/** What you charge your own roads for a man. The road keeps the rest of what it saves. */
export const HIRE = 22;
/** The share of a line's cost that is common labor, and of a works' hands whose jobs a convict could be put to. */
export const LABOR_SHARE = 0.4;
export const WORKS_SHARE = 0.4;
/** Works where convicts were put. */
const CONVICT_WORKS = new Set(['colliery', 'mine', 'furnace', 'sawmill', 'quarry']);
/** Notoriety a month for each hundred men. */
export const GANG_NOTORIETY = 0.12;
/** Odds a month that a paper sends a man to look, for each hundred men on bare keep. */
export const EXPOSE_CHANCE = 0.006;
export const EXPOSE_NOTORIETY = 8;

export interface ConvictLease {
  men: number;
  keep: Keep;
  /** Months since year 0 when it was signed. */
  since: number;
  /** Men who have died under it. */
  dead: number;
  /** A part of a death, carried to the next month. */
  part: number;
  /** What the roads' new lines in the state had cost when last looked at, by project. */
  seen: Record<string, number>;
  /** Men at work last month, and what the gang made you. */
  working: number;
  made: number;
}

const money = (n: number) => `${cur()}${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const monthsOf = (s: Pick<RailGameState, 'year' | 'month'>) => s.year * 12 + s.month - 1;

export function leasesConvicts(state: Pick<RailGameState, 'scenarioId' | 'year'>, st: string): boolean {
  const y = CONVICT_STATES[st];
  return isSouth(state.scenarioId) && !!y && !!LEGISLATURES[st] && state.year >= y[0] && state.year < y[1];
}

const linesIn = (state: RailGameState, st: string) => state.projects.filter((p) => !p.upgrade && p.stage === 'building' && state.companies[p.railroad]?.controller === PLAYER && (stateOf(state, p.from) === st || stateOf(state, p.to) === st));
const worksIn = (state: RailGameState, st: string) => (state.industries ?? []).filter((w) => CONVICT_WORKS.has(w.kind) && !w.building && stateOf(state, w.city) === st);

/** Whether you have anything in a state to set convicts to. */
export const hasConvictWork = (state: RailGameState, st: string) => linesIn(state, st).length > 0 || worksIn(state, st).length > 0;

export function leaseProblem(state: RailGameState, st: string, men: number, keep: Keep): string | null {
  if (state.finished) return 'The game is over.';
  if (!leasesConvicts(state, st)) return 'The state leases no convicts.';
  if (!(GANG_SIZES as readonly number[]).includes(men) || !Object.hasOwn(KEEP, keep)) return 'No such gang.';
  const now = state.convicts?.[st];
  if (now?.men === men && now.keep === keep) return 'You have that lease.';
  if (state.legal?.warrants.some((w) => w.state === st)) return `There is a warrant for your arrest in ${st}.`;
  if (!now && state.cash < signingCost(state, men)) return 'You do not have the cash.';
  return null;
}

/** Bond and stockade for a new gang. */
export const signingCost = (state: RailGameState, men: number) => priced(state, men * 25);

/** Sign or change a lease. Mutates the state; the caller checks leaseProblem. */
export function signLease(state: RailGameState, st: string, men: number, keep: Keep, news: RailNews[]): void {
  const all = (state.convicts ??= {});
  const now = all[st];
  if (now) {
    now.men = men;
    now.keep = keep;
    return;
  }
  state.cash -= signingCost(state, men);
  state.notoriety = Math.min(100, state.notoriety + 3);
  all[st] = { men, keep, since: monthsOf(state), dead: 0, part: 0, seen: Object.fromEntries(linesIn(state, st).map((p) => [p.id, p.spent])), working: 0, made: 0 };
  news.push({ kind: 'politics', text: `${st} leases you ${men.toLocaleString('en-US')} of its prisoners. Most are freedmen, many of them sentenced for vagrancy or a debt.` });
}

/** Give a lease up. Mutates the state. */
export function endLease(state: RailGameState, st: string, news: RailNews[], text?: string): void {
  const l = state.convicts?.[st];
  if (!l) return;
  state.convictDead = (state.convictDead ?? 0) + l.dead;
  delete state.convicts![st];
  if (!Object.keys(state.convicts!).length) delete state.convicts;
  news.push({ kind: 'politics', text: text ?? `You give up your lease of convicts in ${st}. ${l.dead ? `${l.dead.toLocaleString('en-US')} men died under it.` : ''}`.trim() });
}

/** Everyone who has died under your leases. */
export const convictDead = (state: RailGameState) => (state.convictDead ?? 0) + Object.values(state.convicts ?? {}).reduce((s, l) => s + l.dead, 0);

/** The month in the stockades. Mutates the state. */
export function convictsMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  for (const [st, l] of Object.entries(state.convicts ?? {})) {
    if (!leasesConvicts(state, st)) {
      endLease(state, st, news, `${st} ends the leasing of its convicts. ${l.dead ? `${l.dead.toLocaleString('en-US')} men died under your lease.` : ''}`.trim());
      continue;
    }
    // The free miners of Coal Creek open the stockades.
    if (st === 'Tennessee' && worksIn(state, st).length && monthsOf(state) >= 1891 * 12 + 9) {
      endLease(state, st, news, 'Free miners in Tennessee, whose wages the convicts undercut, march on your stockade, set the prisoners loose and burn it. The lease is over.');
      continue;
    }
    // On the roads: a road pays you for each man and saves the rest of a free man's wage.
    const wage = priced(state, FREE_WAGE);
    let idle = l.men;
    let made = 0;
    const seen: Record<string, number> = {};
    // A line finished since the last month is no longer among the projects, and its last bills go by.
    for (const p of linesIn(state, st)) {
      const spent = Math.max(0, p.spent - (l.seen[p.id] ?? 0));
      seen[p.id] = p.spent;
      const n = Math.min(idle, Math.floor((spent * LABOR_SHARE) / wage));
      if (n <= 0) continue;
      idle -= n;
      state.companies[p.railroad]!.treasury += n * priced(state, FREE_WAGE - HIRE);
      made += n * priced(state, HIRE);
    }
    for (const w of worksIn(state, st)) {
      const n = Math.min(idle, Math.floor(handsOf(w) * WORKS_SHARE));
      idle -= n;
      made += n * wage;
    }
    l.seen = seen;
    l.working = l.men - idle;
    l.made = Math.round(made - l.men * priced(state, KEEP[l.keep].cost));
    state.cash += l.made;
    noteIllicit(state, 'convicts', l.made);
    // The dead, whom the state replaces.
    l.part += (l.men * KEEP[l.keep].deaths) / 12 * (0.6 + 0.8 * hash(`${state.seed}|convicts|${st}|${monthsOf(state)}`)) * (l.working ? 1 : 0.5);
    const died = Math.floor(l.part);
    l.part -= died;
    l.dead += died;
    state.notoriety = Math.min(100, state.notoriety + (GANG_NOTORIETY * l.men) / 100 * (l.keep === 'bare' ? 1 : 0.5));
    if (state.opinion?.[st] !== undefined) state.opinion[st] = Math.max(-1, state.opinion[st]! - 0.004 * (l.men / 100));
    if (l.dead > 0 && rng.chance((EXPOSE_CHANCE * l.men) / 100 * (l.keep === 'bare' ? 1 : 0.25))) {
      state.notoriety = Math.min(100, state.notoriety + EXPOSE_NOTORIETY);
      news.push({ kind: 'scandal', text: `A Northern paper prints an account of your convict camp in ${st}, with men in shackles, floggings, and ${l.dead.toLocaleString('en-US')} dead since the lease was signed. ${money(l.men * priced(state, KEEP[l.keep].cost))} a month, it says, is what you spend on ${l.men.toLocaleString('en-US')} men.` });
      offence(state, rng, news, { states: [st], severity: 0.2, cause: `deaths in your convict camp in ${st}` });
    }
  }
}
