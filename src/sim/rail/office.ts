import { noChamber } from './germanPolitics';
import { priced } from './prices';
import type { Rng } from '../rng';
import { isBritain, inNation, isGermany, isJapan } from './era';
import { iousIn } from './favours';
import { governorYear } from './elections';
import { influence } from './lobbying';
import { opinionIn } from './opinion';
import { CONGRESS, effectiveMood, LEGISLATURES } from './politics';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { BILLS } from './federal';

// Office. A railroad man could sit in the Senate (Stanford, Brice, Depew) or
// in a governor's chair (Stanford again). Before 1913 a senator was chosen by
// his state's legislature, and a seat was bought as much as won. In Britain
// a railway king stood for a borough, as Hudson did for Sunderland. In office
// your word goes further in the capitol, and the papers watch you closer.

export type OfficeKind = 'senator' | 'governor';

export interface Office {
  kind: OfficeKind;
  /** The state you sit for, or govern. */
  body: string;
  since: number;
  /** The year the term ends, in January. */
  until: number;
}

export interface Candidacy {
  kind: OfficeKind;
  body: string;
  /** What you have spent on it. */
  spent: number;
  /** When it is decided. */
  year: number;
  month: number;
}

export const SENATE_TERM = 6;
export const GOVERNOR_TERM = 4;
/** What running costs, as a share of the legislature's price: a Senate seat more than a governor's chair. */
export const RUN_SHARE: Record<OfficeKind, number> = { senator: 0.6, governor: 0.4 };
/** How much further your moves go in Congress while you sit in the Senate. */
export const SENATOR_PUSH = 1.25;
/** Your own vote and speeches, on every bill in Congress, a month. */
export const SENATOR_LEAN = 0.015;
/** How much more often your schemes come out while you hold office. */
export const OFFICE_SCRUTINY = 1.25;
/** Notoriety at which the Senate expels you, or the legislature impeaches. */
export const EXPEL_NOTORIETY = 85;

export function officeTitle(state: Pick<RailGameState, 'scenarioId'>, o: Pick<Office, 'kind' | 'body'>): string {
  if (o.kind === 'governor') return `Governor of ${o.body}`;
  return inNation(state.scenarioId, `Senator from ${o.body}`, 'Member of Parliament', 'Deputy in the Prussian Chamber', 'Member of the Diet');
}

/** Your home state, where you may stand for governor. */
export function homeState(state: RailGameState): string | undefined {
  const home = state.personal?.home;
  return home ? worldOf(state).network.cities.get(home)?.state : undefined;
}

export const runCost = (state: Pick<RailGameState, 'priceDrift'>, kind: OfficeKind, body: string) => priced(state, Math.round(((LEGISLATURES[body]?.price ?? 50_000) * RUN_SHARE[kind]) / 1000) * 1000);

/** When the decision comes: the legislature's January session for a senator; the November election of a governor's year. */
export function decidedWhen(state: Pick<RailGameState, 'year' | 'month'>, kind: OfficeKind): { year: number; month: number } {
  if (kind === 'senator') return { year: state.year + 1, month: 1 };
  let y = state.year + (state.month >= 11 ? 1 : 0);
  while (!governorYear(y)) y += 1;
  return { year: y, month: 11 };
}

/** Your chance of winning, as things stand. */
export function winChance(state: RailGameState, kind: OfficeKind, body: string): number {
  const mood = effectiveMood(state, body);
  const name = state.notoriety / 200;
  if (kind === 'senator') {
    return Math.max(0.03, Math.min(0.9, 0.2 + mood * 0.4 + Math.min(1.5, influence(state, body)) * 0.15 + Math.min(5, iousIn(state, body)) * 0.05 - name));
  }
  return Math.max(0.03, Math.min(0.85, 0.25 + opinionIn(state, body) * 0.45 + mood * 0.15 + Math.min(5, iousIn(state, body)) * 0.02 - name));
}

export function runProblem(state: RailGameState, kind: OfficeKind, body: string): string | null {
  if (state.finished) return 'The game is over.';
  if (state.office) return `You already sit as ${officeTitle(state, state.office)}.`;
  if (state.candidacy) return 'You are already standing for office.';
  if (!LEGISLATURES[body] || body === CONGRESS) return 'Choose a state.';
  if (kind === 'governor') {
    if (isBritain(state.scenarioId)) return 'There are no governors in England.';
    if (isGermany(state.scenarioId)) return 'Ministers are chosen by the crown.';
    if (isJapan(state.scenarioId)) return 'Governors are sent from Tokyo.';
    if (homeState(state) !== body) return 'You may stand for governor only in the state you live in.';
  }
  if (isJapan(state.scenarioId) && !state.japan?.diet) return 'There is no Diet to sit in yet.';
  if (isJapan(state.scenarioId) && body === 'Hokkaido') return 'Hokkaido sends nobody to the Diet.';
  if (isGermany(state.scenarioId) && noChamber(body, state.year)) return body === 'Prussia' ? 'Prussia has no elected chamber yet.' : 'Only the Prussian Chamber is worth a railroad man\'s time.';
  if (isBritain(state.scenarioId) && body !== 'England' && body !== 'Scotland' && body !== 'Wales') return 'Choose a country.';
  if (state.legal?.warrants.some((w) => w.state === body)) return `There is a warrant for your arrest in ${body}.`;
  if (state.cash < runCost(state, kind, body)) return `It takes ${coin(runCost(state, kind, body))} to run.`;
  return null;
}

/** Declare: the money goes now, the decision on its day. Mutates the state. */
export function run(state: RailGameState, kind: OfficeKind, body: string, news: RailNews[]): void {
  const cost = runCost(state, kind, body);
  const when = decidedWhen(state, kind);
  state.cash -= cost;
  state.candidacy = { kind, body, spent: cost, ...when };
  state.notoriety = Math.min(100, state.notoriety + 2);
  news.push({ kind: 'politics', text: kind === 'senator'
    ? isGermany(state.scenarioId)
      ? `You stand for the Prussian Chamber at the next by-election. The electors dine at your expense, and they choose in January ${when.year}.`
      : isJapan(state.scenarioId)
      ? `You stand for the Diet at the next vacancy in ${body}. Four hundred and fifty thousand men in all Japan pay enough tax to vote, and you call on those of ${body} at home. They choose in January ${when.year}.`
      : isBritain(state.scenarioId)
      ? `You stand for Parliament at the next by-election in ${body}. Your agents treat the electors, and the poll is in January ${when.year}.`
      : `You let it be known you want the ${body} Senate seat. Your friends in the legislature begin counting heads, and it chooses in January ${when.year}.`
    : `You stand for governor of ${body}. The election is in November ${when.year}.` });
}

/** Your moves on a bill in Congress, while you sit in the Senate. */
export function senateFactor(state: Pick<RailGameState, 'office'>): number {
  return state.office?.kind === 'senator' ? SENATOR_PUSH : 1;
}

/** Whether you are governor of a state: you sign and veto its bills yourself. */
export const governs = (state: Pick<RailGameState, 'office'>, body: string) => state.office?.kind === 'governor' && state.office.body === body;

/** How much more often schemes come out while you hold office. */
export function officeScrutiny(state: Pick<RailGameState, 'office'>): number {
  return state.office ? OFFICE_SCRUTINY : 1;
}

/** Candidacies are decided, terms run out, and a disgraced man is put out. Mutates the state. */
export function officeMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const c = state.candidacy;
  if (c) {
    if (state.year * 12 + state.month >= c.year * 12 + c.month) {
      delete state.candidacy;
      const won = rng.chance(winChance(state, c.kind, c.body));
      if (won) {
        const term = c.kind === 'senator' ? SENATE_TERM : GOVERNOR_TERM;
        state.office = { kind: c.kind, body: c.body, since: state.year, until: state.year + term + (c.kind === 'governor' ? 1 : 0) };
        news.push({ pop: 'won', kind: 'politics', text: c.kind === 'senator'
          ? isGermany(state.scenarioId)
            ? 'The electors return you to the Prussian Chamber. You take your seat among the deputies, and the ministers answer your letters now.'
            : isJapan(state.scenarioId)
            ? `${c.body} returns you to the Diet. You take your seat in a wooden hall in Hibiya, in a frock coat, and the ministers answer your letters now.`
            : isBritain(state.scenarioId)
            ? `You are returned for ${c.body} at the poll. You take your seat in the House of Commons as a railway member, and the committees listen when you speak.`
            : `The ${c.body} legislature sends you to the Senate. Your word carries in Washington now, and the papers watch your roads closer.`
          : `You are elected governor of ${c.body}. Every railroad bill in ${c.body} comes to your desk.` });
      } else {
        news.push({ pop: 'lost', kind: 'politics', text: c.kind === 'senator'
          ? `The ${c.body} ${inNation(state.scenarioId, 'legislature chooses another man for the Senate', 'electors return your opponent', 'electors return your opponent', 'voters return your opponent')}. The money is spent.`
          : `You lose the race for governor of ${c.body}. The money is spent.` });
      }
    }
  }
  const o = state.office;
  if (!o) return;
  if (state.notoriety >= EXPEL_NOTORIETY) {
    delete state.office;
    news.push({ pop: 'lost', kind: 'scandal', text: o.kind === 'senator'
      ? `The ${inNation(state.scenarioId, 'Senate', 'House', 'Chamber', 'Diet')} votes to expel you. Your name has become too much for your colleagues.`
      : `The ${o.body} legislature impeaches you, and you resign the governorship before it can try you.` });
    return;
  }
  if (state.month === 1 && state.year >= o.until) {
    delete state.office;
    news.push({ kind: 'politics', text: `Your term as ${officeTitle(state, o)} ends.` });
    return;
  }
  // In the Senate your vote and your speeches lean every bill your way.
  if (o.kind === 'senator') {
    for (const b of state.federal?.bills ?? []) {
      const want = BILLS[b.id].good ? 1 : -1;
      b.support = Math.max(-1, Math.min(1, b.support + want * SENATOR_LEAN));
    }
  }
}
