// The month's end, worked out in a worker where the browser allows one and on
// the page where it does not. Either way the answer is the same state that
// the deterministic day scheduler gives.
import { cachedFlowKeys, importFlows, type RailGameState } from '../../sim/rail/railGame';
import { nextDay, type DayExecutor, type DayExecutionContext } from '../../sim/rail/scheduler';
import SettleWorker from './settle.worker.ts?worker&inline';
import type { SettleAnswer, SettleAsk } from './settle.worker';

let worker: Worker | null | undefined;
let asked = 0;
const waiting = new Map<number, { state: RailGameState; done: (s: RailGameState) => void; failed: (error: unknown) => void; context: DayExecutionContext; timeout: ReturnType<typeof setTimeout> }>();

/** Settle on the page: the worker could not be had, or failed. */
const onPage: DayExecutor = (state, done, failed, context) => {
  if (!context.isCurrent()) return;
  context.progress('local');
  // Give the status and controls a chance to paint before a synchronous
  // fallback. Unlike requestAnimationFrame alone this also works hidden.
  setTimeout(() => {
    if (!context.isCurrent()) return;
    try { done(nextDay(state)); } catch (error) { failed(error); }
  }, 32);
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
      if (!ask.context.isCurrent()) return;
      if ('error' in e.data) {
        // A month the worker could not settle is settled here, where any fault shows as it always has.
        console.error('The month could not be settled in the background:', e.data.error);
        onPage(ask.state, ask.done, ask.failed, ask.context);
        return;
      }
      try { importFlows(e.data.flows); }
      catch (error) {
        console.error('The background traffic plan could not be received:', error);
        onPage(ask.state, ask.done, ask.failed, ask.context);
        return;
      }
      ask.done(e.data.state);
    };
    // A worker the page may not start: settle on the page from now on, the waiting months too.
    w.onerror = (e) => {
      e.preventDefault?.();
      worker = null;
      w.terminate();
      const all = [...waiting.values()];
      waiting.clear();
      for (const ask of all) { clearTimeout(ask.timeout); onPage(ask.state, ask.done, ask.failed, ask.context); }
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

/** Settle the month: in the background where possible, calling back with the new month's state. */
export const settleMonth: DayExecutor = (state, done, failed, context) => {
  const w = settleWorker();
  if (!w) {
    onPage(state, done, failed, context);
    return;
  }
  const id = ++asked;
  const timeout = setTimeout(() => {
    const ask = waiting.get(id);
    if (!ask) return;
    waiting.delete(id);
    // A late worker result is ignored; the same snapshot is retried locally.
    onPage(state, done, failed, context);
  }, 60_000);
  waiting.set(id, { state, done, failed, context, timeout });
  try {
    w.postMessage({ id, state, knownFlowKeys: cachedFlowKeys() } satisfies SettleAsk);
  } catch {
    // A state the browser will not copy across: settle it here.
    waiting.delete(id);
    clearTimeout(timeout);
    onPage(state, done, failed, context);
  }
};
