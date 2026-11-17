import type { Rng } from '../rng';
import { OFFICIALS, type Temper } from './charters';
import { CONGRESS, LEGISLATURES } from './politics';
import { isMania } from './era';
import type { RailGameState, RailNews } from './railGame';
import { cur } from './money';

// Elections every November. State legislatures and Congress every two years,
// governors and the President every four. A new legislature starts from the
// state's own leanings and whatever money you put behind the right men; a
// notorious name brings out the reformers. Members bought in the old session
// go home, and a new governor takes office.

export const ELECTION_MONTH = 11;

export const PRESIDENTS: Record<number, { name: string; note: string }> = {
  1868: { name: 'Ulysses S. Grant', note: 'The general promises to let the country have peace. Wall Street expects to be left alone.' },
  1872: { name: 'Ulysses S. Grant', note: 'Grant is re-elected over Horace Greeley, though the Crédit Mobilier talk follows his party.' },
  1876: { name: 'Rutherford B. Hayes', note: 'After a disputed count, Hayes takes office pledged to reform. Congress grows warier of railroad money.' },
  1880: { name: 'James A. Garfield', note: 'Garfield wins narrowly. The new Congress talks of regulating the railroads.' },
};

/** A national mood swing toward or against the railroads in each presidential year. */
const PRESIDENT_SWING: Record<number, number> = { 1868: 0.15, 1872: 0, 1876: -0.25, 1880: -0.15 };

export function legislatureYear(year: number): boolean {
  return year % 2 === 0;
}

export function governorYear(year: number): boolean {
  return year % 4 === 2;
}

export function presidentYear(year: number): boolean {
  return year % 4 === 0;
}

/** Britain's general elections, year and month, from the Mania on. */
export const GENERAL_ELECTIONS: [number, number][] = [[1847, 8], [1852, 7], [1857, 4], [1859, 5], [1865, 7], [1868, 11], [1874, 2], [1880, 4]];

const generalElectionNow = (state: RailGameState) => GENERAL_ELECTIONS.some(([y, m]) => y === state.year && m === state.month);

/** Year and month of the next November election. */
export function nextElection(state: RailGameState): { year: number; governor: boolean; president: boolean } {
  if (isMania(state.scenarioId)) {
    const next = GENERAL_ELECTIONS.find(([y, m]) => y * 12 + m >= state.year * 12 + state.month);
    return { year: next?.[0] ?? state.year + 5, governor: false, president: false };
  }
  let y = state.year;
  if (!legislatureYear(y) || state.month > ELECTION_MONTH) y = legislatureYear(y + 1) ? y + 1 : y + 2;
  return { year: y, governor: governorYear(y), president: presidentYear(y) };
}

/** Campaign gifts, as shares of the legislature's price. */
export const CAMPAIGN_TIERS = [0.1, 0.25, 0.5] as const;
/** Gifts at or above this share of the price get noticed. */
const CAMPAIGN_NOTICED = 0.5;

export function campaignCost(name: string, share: number): number {
  return Math.round(((LEGISLATURES[name]?.price ?? 0) * share) / 1000) * 1000;
}

export function campaignProblem(state: RailGameState, name: string, share: number): string | null {
  if (!LEGISLATURES[name]) return 'Unknown legislature.';
  if (state.legal?.warrants.some((w) => w.state === name)) return `There is a warrant for your arrest in ${name}.`;
  if (state.cash < campaignCost(name, share)) return 'You do not have the cash.';
  return null;
}

/** Give to friendly candidates before the next election. Mutates the state. */
export function campaign(state: RailGameState, name: string, share: number, news: RailNews[]): void {
  const cost = campaignCost(name, share);
  state.cash -= cost;
  (state.campaigns ??= {})[name] = (state.campaigns[name] ?? 0) + cost;
  if (share >= CAMPAIGN_NOTICED) state.notoriety = Math.min(100, state.notoriety + 3);
  news.push({ kind: 'politics', text: `You put ${cur()}${cost.toLocaleString('en-US')} behind friendly candidates in ${name === CONGRESS ? 'the races for Congress' : name}.` });
}

/** How far your campaign money will lift the next legislature's mood. */
export function campaignLift(state: RailGameState, name: string): number {
  const price = LEGISLATURES[name]?.price ?? 1;
  return Math.min(0.6, ((state.campaigns?.[name] ?? 0) / price) * 0.8);
}

const NEW_NAMES = [
  'Lucius Fairchild', 'Marcus Pell', 'Jonas Whitfield', 'Anson Grier', 'Simeon Laud', 'Barnabas Toll', 'Isaac Venn',
  'Reuben Stroud', 'Gideon Marsh', 'Asa Lockridge', 'Ephraim Dole', 'Nathan Cobb', 'Hiram Teague', 'Ira Blanchard',
  'Elias Wendt', 'Caleb Ormsby', 'Moses Tarbell', 'Jared Pike', 'Levi Hatch', 'Obadiah Crane',
];

/** Officials who have replaced the ones the game began with, by office id. */
export type Officeholders = Record<string, { name: string; temper: Temper }>;

/** November: the votes are counted. Mutates the state. */
export function electionsMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const britain = isMania(state.scenarioId);
  if (!state.legislatures || (britain ? !generalElectionNow(state) : state.month !== ELECTION_MONTH || !legislatureYear(state.year))) return;
  const backedAny = Object.keys(state.campaigns ?? {}).length > 0;
  const warmer: string[] = [];
  const cooler: string[] = [];
  const reform = state.notoriety >= 50 ? (state.notoriety - 50) / 100 : 0;
  const national = !britain && presidentYear(state.year) ? PRESIDENT_SWING[state.year] ?? 0 : 0;
  for (const [name, l] of Object.entries(state.legislatures)) {
    const info = LEGISLATURES[name]!;
    const before = l.mood;
    let mood = info.base * 0.5 + l.mood * 0.3 + (rng.next() - 0.5) * 0.6 + campaignLift(state, name) - reform;
    if (info.granger && state.year >= info.granger) mood -= 0.15;
    if (name === CONGRESS) mood += national;
    l.mood = Math.max(-1, Math.min(1, mood));
    if (l.bought > 0) l.bought = 0;
    if (l.mood > before + 0.1) warmer.push(name);
    else if (l.mood < before - 0.1) cooler.push(name);
    if (!britain && name !== CONGRESS && governorYear(state.year)) {
      const o = OFFICIALS.find((x) => x.state === name && x.office === 'governor');
      if (o) {
        const backed = campaignLift(state, name) >= 0.3;
        const roll = rng.next();
        const temper: Temper = backed ? (roll < 0.6 ? 'ambitious' : 'venal') : roll < 0.4 ? 'principled' : roll < 0.75 ? 'ambitious' : 'venal';
        (state.officeholders ??= {})[o.id] = { name: NEW_NAMES[Math.floor(rng.next() * NEW_NAMES.length)]!, temper };
      }
    }
  }
  state.campaigns = {};
  const pres = !britain && presidentYear(state.year) ? PRESIDENTS[state.year] : undefined;
  const list = (xs: string[]) => xs.map((x) => (x === CONGRESS ? CONGRESS : x)).join(', ');
  if (britain) {
    news.push({
      ...(backedAny ? { pop: 'election' as const } : {}),
      kind: 'politics',
      text: `A general election. The hustings, the beer and the bribery are over, and a new Parliament is returned.${warmer.length ? ` Friendlier to the railways: ${list(warmer)}.` : ''}${cooler.length ? ` Cooler: ${list(cooler)}.` : ''}${reform > 0.1 ? ' Candidates who ran against the railway kings did well.' : ''} Any members you had bought must be bought again.`,
    });
    return;
  }
  news.push({
    ...(backedAny ? { pop: 'election' as const } : {}),
    kind: 'politics',
    text: `Election day.${pres ? ` ${pres.name} is elected President. ${pres.note}` : ''} New legislatures${governorYear(state.year) ? ' and governors' : ''} are chosen.${warmer.length ? ` Friendlier to the railroads: ${list(warmer)}.` : ''}${cooler.length ? ` Cooler: ${list(cooler)}.` : ''}${reform > 0.1 ? ' Reform candidates ran against your name and did well.' : ''} Any members you had bought have gone home.`,
  });
}
