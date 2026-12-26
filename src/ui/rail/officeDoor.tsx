import { createContext, useContext, type ReactNode } from 'react';
import { OPENING_VIEW, type OfficeView, type Period, type SplitId, type Step } from '../../sim/rail/officeBooks';
import type { RailGameState } from '../../sim/rail/railGame';
import type { PartId } from '../../sim/rail/worthBook';

// Doors into the Statistician's Office. Any figure of the game that the Office
// can take apart may be put inside one, and opens there at a click. Outside
// the game proper, in a test or a picture of a page, it is only the figure.

const Doors = createContext<((view: OfficeView) => void) | undefined>(undefined);
export const OfficeDoors = Doors.Provider;

/** The page a figure opens: twelve months to the last one closed, unless it says another. */
export interface DoorTo { path: Step[]; split?: SplitId; period?: Period }

const WAY = 'Click to open it in the Statistician’s Office';

export function OfficeDoor({ to, tip, children }: { to: DoorTo | false | undefined; tip?: string | undefined; children: ReactNode }) {
  const open = useContext(Doors);
  if (!open || !to) return <>{children}</>;
  return (
    <button type="button" className="link report-door" data-tip={tip ? `${tip}\n${WAY}` : WAY} onClick={(e) => {
      e.stopPropagation();
      // A figure on the line that folds a list out does not fold it too.
      e.preventDefault();
      open({ ...OPENING_VIEW, ...to });
      // The window it stood in goes to the dock, out from in front of the page.
      e.currentTarget.closest('.float-window')?.querySelector<HTMLButtonElement>('.float-min[aria-label^="Send"]')?.click();
    }}>{children}</button>
  );
}

/** A road's books, or a place in them. */
export const booksOf = (road: string, ...steps: Step[]): DoorTo => ({ path: [{ k: 'road', id: road }, ...steps] });
/** The same for a road that may have closed no month yet, and so have no books. */
export const openBooksOf = (game: RailGameState, road: string, ...steps: Step[]): DoorTo | false => !!game.companies[road]?.results.length && booksOf(road, ...steps);
/** Part of your own fortune, or one thing in it. */
export const fortuneOf = (part: PartId, item?: string): DoorTo => ({ path: [{ k: 'worth' }, { k: 'part', id: part }, ...(item === undefined ? [] : [{ k: 'item' as const, id: item }])] });
/** What one line of your cash came to. */
export const cashLine = (id: string): DoorTo => ({ path: [{ k: 'worth' }, { k: 'part', id: 'cash' }, { k: 'flow', id }] });
/** The books of a works, a company or a shipping line of yours. */
export const firmBooksOf = (kind: 'works' | 'company' | 'line', id: number, ...steps: Step[]): DoorTo => ({ path: [{ k: 'worth' }, { k: 'gain', id: kind === 'line' ? 'shipping' : 'works' }, { k: 'firm', id: `${kind}:${id}` }, ...steps] });
