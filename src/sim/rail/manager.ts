import { agentSalary, managerOf, type ManagerSpec } from './agents';
import { chancesFor, laneMonths, stillGood, worriesFor, type Found } from './managerEyes';
import { at, type OfficeView, type Step } from './officeBooks';
import type { WorksKind } from './industry';
import type { RailGameState, RailNews } from './railGame';

// Your manager. At each month's end he goes through the figures of the
// Statistician's Office and leaves on your Desk the few that want your
// attention: what is losing money, and what could be earning more. He decides
// nothing and touches nothing. What he looks for is in managerEyes.ts, and
// here is how he keeps from being a nuisance: he brings only a few matters at
// a time, only what is worth his wages, and does not bring the same one twice
// in a year. A game without one runs as it always did.

export interface Matter {
  /** What he found and where, "lanes:erie". The page behind it and the place to act both follow from it. */
  key: string;
  /** Something that could go better, not something going wrong. */
  chance?: true;
  title: string;
  detail: string;
  /** Roughly what it comes to in a year, for telling the great from the small. */
  worth: number;
  /** The month he brought it, counted from the year nought. */
  since: number;
  /** A figure it rests on, to see whether it has moved. */
  mark?: number;
}

export interface ManagerBook {
  /** What stands on your Desk. */
  matters: Matter[];
  /** When he last brought each matter, and what it was worth then. */
  said: Record<string, [month: number, worth: number]>;
}

export type DropMatter = { type: 'dropMatter'; key: string };

/** Months a matter stays on the Desk, and before he brings the same one again, unless it has grown by half. */
const STANDS = 6;
const AGAIN = 12;
const GROWN = 1.5;
/** The least a matter must be worth in a year, in months of his wages: a dearer man leaves the small change alone. */
const LEAST = 4;
/** A dollar being lost speaks louder than one that might be made. */
const LOSS = 1.5;

const kindOf = (m: Found): string => m.key.split(':', 1)[0]!;
const weight = (m: Found): number => m.worth * (m.chance ? 1 : LOSS);

/** All he sees this month, the greatest first. */
function look(state: RailGameState, man: ManagerSpec): Found[] {
  const least = LEAST * agentSalary(state, man);
  const found = [...worriesFor(state, man.sees), ...chancesFor(state, man.sees)];
  return found.filter((m) => m.worth >= least).sort((a, b) => weight(b) - weight(a) || a.key.localeCompare(b.key));
}

/** The month's end: he looks over what is on your Desk, takes off what no longer holds, and adds what is new. Mutates the state. */
export function managerMonth(state: RailGameState, news: RailNews[]): void {
  const man = managerOf(state);
  if (!man || state.finished) {
    delete state.managerBook;
    return;
  }
  const now = at(state);
  const book = (state.managerBook ??= { matters: [], said: {} });
  const found = new Map(look(state, man).map((m) => [m.key, m]));
  book.matters = book.matters.flatMap((m) => {
    if (now - m.since >= STANDS) return [];
    const again = found.get(m.key) ?? stillGood(state, m);
    return again ? [{ ...again, since: m.since }] : [];
  });
  for (const [k, [when]] of Object.entries(book.said)) if (now - when >= AGAIN) delete book.said[k];
  const standing = new Set(book.matters.map((m) => m.key));
  // One of a kind at a time, so that three roads with the same fault do not crowd out the rest. A second site can wait until the first is off the Desk.
  const kinds = new Set(book.matters.some((m) => kindOf(m) === 'site') ? ['site'] : []);
  const fresh = [...found.values()]
    .filter((m) => !standing.has(m.key) && m.worth >= GROWN * (book.said[m.key]?.[1] ?? 0) && !kinds.has(kindOf(m)) && !!kinds.add(kindOf(m)))
    .slice(0, Math.max(0, Math.min(man.fresh, man.most - book.matters.length)));
  if (!fresh.length) return;
  for (const m of fresh) {
    book.matters.push({ ...m, since: now });
    book.said[m.key] = [now, Math.round(m.worth)];
  }
  news.push({ kind: 'advice', from: 'manager', text: `${fresh.length === 1 ? 'There is something new on your Desk.' : 'There are new matters on your Desk.'} ${fresh.map((m) => `${m.title}.`).join(' ')}` });
}

/** What he has left on your Desk, the newest first, and of those the greatest. */
export const mattersOf = (state: Pick<RailGameState, 'agents' | 'managerBook'>): Matter[] =>
  managerOf(state) ? [...(state.managerBook?.matters ?? [])].sort((a, b) => b.since - a.since || weight(b) - weight(a)) : [];

/** Take a matter off your Desk. He will not bring it again this year unless it grows. */
export function dropMatter(state: RailGameState, action: DropMatter): RailGameState {
  const book = state.managerBook;
  if (!book?.matters.some((m) => m.key === action.key)) return state;
  return { ...state, managerBook: { ...book, matters: book.matters.filter((m) => m.key !== action.key) } };
}

/** Where you would act on a matter. */
export type MatterAct =
  | { road: string; tab?: 'finances' | 'management' }
  | { firm: 'works' | 'line'; id: number }
  | { found: WorksKind; city: string }
  | { desk: 'banker' | 'broker' | 'markets' };

/** The page of the Statistician's Office behind a matter, and where you would act on it. Nothing for a matter whose road or works is no longer there. */
export function matterLinks(state: RailGameState, m: Pick<Matter, 'key' | 'since'>): { view?: OfficeView; act?: MatterAct } {
  const [what = '', id = '', third = ''] = m.key.split(':');
  const year = (path: Step[], more: Partial<OfficeView> = {}): OfficeView => ({ path, period: { unit: 'year' }, beside: 'before', ...more });
  const worth: Step = { k: 'worth' };
  switch (what) {
    case 'debt': return { view: year([worth, { k: 'part', id: id === 'bank' ? 'personalLoan' : 'marginLoan' }]), act: { desk: id === 'bank' ? 'banker' : 'broker' } };
    case 'cash': return { view: year([worth, { k: 'part', id: 'cash' }]), act: { desk: 'markets' } };
    case 'site': return { act: { found: id as WorksKind, city: third } };
    case 'firm': case 'buyers': case 'output': {
      const works = id === 'works';
      if (!(works ? state.industries : state.shippingLines)?.some((f) => f.id === Number(third))) return {};
      const firm: Step[] = [worth, { k: 'gain', id: works ? 'works' : 'shipping' }, { k: 'firm', id: `${id}:${third}` }];
      return {
        view: what === 'buyers' ? year([...firm, { k: 'entry', id: 'sales' }], { split: 'buyer', period: { unit: 'one', year: Math.floor(m.since / 12) - 1 } }) : year(firm),
        act: { firm: works ? 'works' : 'line', id: Number(third) },
      };
    }
  }
  if (!state.companies[id]?.results.length) return {};
  const road: Step = { k: 'road', id };
  switch (what) {
    case 'lanes': return { view: year([road, { k: 'gross' }], { split: 'lane', period: { unit: laneMonths(state, id) ?? 'year' } }), act: { road: id, tab: 'management' } };
    case 'net': return { view: year([road]), act: { road: id, tab: 'finances' } };
    case 'slide': return { view: year([road], { period: { unit: 'quarter' }, beside: 'lastYear' }), act: { road: id, tab: 'finances' } };
    case 'rate': return { view: year([road]), act: { road: id, tab: 'management' } };
    case 'idle': return { view: year([road, { k: 'interest' }]), act: { road: id, tab: 'finances' } };
    default: return { view: year([road]), act: { road: id } };
  }
}
