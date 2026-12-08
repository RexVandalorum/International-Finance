import { railStep, type RailGameState } from './railGame';

// A test that plays years of the game in one go holds its worker for a minute
// or more, and vitest's worker gives up on the main process if it hears
// nothing back in 60 seconds ("Timeout calling onTaskUpdate"), failing the run
// with every test passed. Long runs hand the event loop back now and then.

/** Let the worker answer its messages. */
export const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Play this many months, or to the end, yielding every year of game time. */
export async function playMonths(state: RailGameState, turns: number): Promise<RailGameState> {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) {
    s = railStep(s, { type: 'endTurn' });
    if (i % 12 === 11) await breathe();
  }
  return s;
}
