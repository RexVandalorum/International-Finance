import { sameStep, type OfficePage, type OfficeView } from './officeBooks';
import type { RailGameState } from './railGame';

// Your atlas: pages of the Statistician's Office you have kept under a name of
// your own. A plate keeps where the page is and how it is split, never its
// figures, so it opens with those of the day. It goes with the save, and is no
// move in the game: nothing is spent, booked or drawn by lot for it.

export interface OfficePlate { id: number; name: string; view: OfficeView }

/** As many as go on one page and can still be found. */
export const MOST_PLATES = 24;
export const NAME_LONG = 60;

export type PlateAction = { type: 'plate' } & (
  | { do: 'keep'; name: string; view: OfficeView }
  | { do: 'rename'; id: number; name: string }
  /** One place earlier or later in the atlas. */
  | { do: 'move'; id: number; by: -1 | 1 }
  | { do: 'drop'; id: number }
);

const tidy = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, NAME_LONG);

/** The same place, split and set beside the same way, over the same period. */
export function sameView(a: OfficeView, b: OfficeView): boolean {
  const rest = (v: OfficeView) => JSON.stringify([v.split, v.period.unit, 'end' in v.period ? v.period.end : undefined, 'year' in v.period ? v.period.year : undefined, v.beside, v.picture]);
  return a.path.length === b.path.length && a.path.every((s, i) => sameStep(s, b.path[i])) && rest(a) === rest(b);
}
export const plateOf = (state: RailGameState, view: OfficeView): OfficePlate | undefined => state.plates?.find((p) => sameView(p.view, view));

export function plateStep(state: RailGameState, action: PlateAction): RailGameState {
  const plates = state.plates ?? [];
  const i = action.do === 'keep' ? -1 : plates.findIndex((p) => p.id === action.id);
  switch (action.do) {
    case 'keep': {
      const name = tidy(action.name);
      if (!name || plates.length >= MOST_PLATES || plateOf(state, action.view)) return state;
      return { ...state, plates: [...plates, { id: Math.max(0, ...plates.map((p) => p.id)) + 1, name, view: action.view }] };
    }
    case 'rename': {
      const name = tidy(action.name);
      if (i < 0 || !name || plates[i]!.name === name) return state;
      return { ...state, plates: plates.map((p, n) => (n === i ? { ...p, name } : p)) };
    }
    case 'move': {
      const to = i + action.by;
      if (i < 0 || to < 0 || to >= plates.length) return state;
      const next = [...plates];
      [next[i], next[to]] = [next[to]!, next[i]!];
      return { ...state, plates: next };
    }
    case 'drop': return i < 0 ? state : { ...state, plates: plates.filter((_, n) => n !== i) };
  }
}

/** A page as a plate keeps it. One that stands at the last month closed goes on with the months, and one of a time gone by stays there. */
export function toKeep(page: OfficePage): OfficeView {
  const { view } = page;
  if (page.later || !('end' in view.period)) return view;
  return { ...view, period: { unit: view.period.unit } };
}

/** What a page would be called: the thing it is about, and whose it is. */
export function plateName(page: OfficePage): string {
  const words = page.crumbs.map((c) => c.label);
  // The room a page is in says little, unless there is nothing else to say.
  const named = words.length > 1 ? words.slice(1) : words;
  return tidy(named.length > 1 ? `${named[0]}, ${named.at(-1)}` : named[0] ?? page.title);
}
