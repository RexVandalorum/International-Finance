// The sandbox: the same map with the rules of your choosing. Come to the
// Street some years after the war, when the barons have had a start on you;
// bring as much or as little money as you like; play with the panics and
// fires of history or without them; and stop in 1880, later, or never.

export interface SandboxOptions {
  /** The January you arrive. The barons play the years before it without you. */
  startYear?: number;
  /** Ready money, in place of what your baron or background would have. */
  cash?: number;
  /** Whether the events of history happen on their dates. On when missing. */
  history?: boolean;
  /** The last year of play; null for a game with no end. */
  endYear?: number | null;
}

/** The rules a sandbox game was started with, kept on the game. */
export interface Sandbox {
  startYear: number;
  history: boolean;
  endYear: number | null;
}

/** Years after the scenario opens that you may arrive. */
export const LATE_STARTS = [0, 2, 4, 6];
export const SANDBOX_FUNDS = [250_000, 1_000_000, 5_000_000, 20_000_000];
/** Years after the scenario's own end that a game may run to. */
export const LATE_ENDS = [0, 10, 20];
