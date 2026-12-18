// The month's end, worked out in a worker where the browser allows one and on
// the page where it does not. Either way the answer is the same state that
// railStep(state, endTurn) gives.
import { cachedFlowKeys, importFlows, railStep, type RailGameState } from '../../sim/rail/railGame';
import SettleWorker from './settle.worker.ts?worker&inline';
import type { SettleAnswer, SettleAsk } from './settle.worker';

let worker: Worker | null | undefined;
let asked = 0;
const waiting = new Map<number, { state: RailGameState; done: (s: RailGameState) => void }>();

/** Settle on the page: the worker could not be had, or failed. */
const onPage = (state: RailGameState) => railStep(state, { type: 'endTurn' });

function settleWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    if (typeof Worker === 'undefined') return (worker = null);
    const w = new SettleWorker();
    w.onmessage = (e: MessageEvent<SettleAnswer>) => {
      const ask = waiting.get(e.data.id);
      if (!ask) return;
      waiting.delete(e.data.id);
      if ('error' in e.data) {
        // A month the worker could not settle is settled here, where any fault shows as it always has.
        console.error('The month could not be settled in the background:', e.data.error);
        ask.done(onPage(ask.state));
        return;
      }
      importFlows(e.data.flows);
      ask.done(e.data.state);
    };
    // A worker the page may not start: settle on the page from now on, the waiting months too.
    w.onerror = (e) => {
      e.preventDefault?.();
      worker = null;
      const all = [...waiting.values()];
      waiting.clear();
      for (const ask of all) ask.done(onPage(ask.state));
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

/** Settle the month: in the background where possible, calling back with the new month's state. */
export function settleMonth(state: RailGameState, done: (next: RailGameState) => void): void {
  const w = settleWorker();
  if (!w) {
    done(onPage(state));
    return;
  }
  const id = ++asked;
  waiting.set(id, { state, done });
  try {
    w.postMessage({ id, state, knownFlowKeys: cachedFlowKeys() } satisfies SettleAsk);
  } catch {
    // A state the browser will not copy across: settle it here.
    waiting.delete(id);
    done(onPage(state));
  }
}
