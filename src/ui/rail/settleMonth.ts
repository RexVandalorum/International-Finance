// The month's end, worked out in a worker where the browser allows one and on
// the page where it does not. Either way the answer is the same state that
// the deterministic day scheduler gives.
import { cachedFlowKeys, importFlows, type RailGameState } from '../../sim/rail/railGame';
import { nextDay, type DayExecutor } from '../../sim/rail/scheduler';
import SettleWorker from './settle.worker.ts?worker&inline';
import type { SettleAnswer, SettleAsk } from './settle.worker';

let worker: Worker | null | undefined;
let asked = 0;
const waiting = new Map<number, { state: RailGameState; done: (s: RailGameState) => void; failed: (error: unknown) => void; timeout: ReturnType<typeof setTimeout> }>();

/** Settle on the page: the worker could not be had, or failed. */
const onPage: DayExecutor = (state, done, failed) => {
  try { done(nextDay(state)); } catch (error) { failed(error); }
};

function settleWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    if (typeof Worker === 'undefined') return (worker = null);
    const w = new SettleWorker();
    w.onmessage = (e: MessageEvent<SettleAnswer>) => {
      const ask = waiting.get(e.data.id);
      if (!ask) return;
      waiting.delete(e.data.id);
      clearTimeout(ask.timeout);
      if ('error' in e.data) {
        // A month the worker could not settle is settled here, where any fault shows as it always has.
        console.error('The month could not be settled in the background:', e.data.error);
        onPage(ask.state, ask.done, ask.failed);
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
      for (const ask of all) { clearTimeout(ask.timeout); onPage(ask.state, ask.done, ask.failed); }
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

/** Settle the month: in the background where possible, calling back with the new month's state. */
export const settleMonth: DayExecutor = (state, done, failed) => {
  const w = settleWorker();
  if (!w) {
    onPage(state, done, failed);
    return;
  }
  const id = ++asked;
  const timeout = setTimeout(() => {
    const ask = waiting.get(id);
    if (!ask) return;
    waiting.delete(id);
    // A late worker result is ignored; the same snapshot is retried locally.
    onPage(state, done, failed);
  }, 60_000);
  waiting.set(id, { state, done, failed, timeout });
  try {
    w.postMessage({ id, state, knownFlowKeys: cachedFlowKeys() } satisfies SettleAsk);
  } catch {
    // A state the browser will not copy across: settle it here.
    waiting.delete(id);
    clearTimeout(timeout);
    onPage(state, done, failed);
  }
};
