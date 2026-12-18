// Settles the month away from the page, so the map and the panels never freeze
// while the month's business is worked out. The traffic plan comes back with
// the month only if the page does not already have that plan cached.
import { nextDay } from '../../sim/rail/scheduler';
import { exportFlows, type FlowTrade, type RailGameState } from '../../sim/rail/railGame';

export interface SettleAsk {
  id: number;
  state: RailGameState;
  knownFlowKeys: string[];
}
export type SettleAnswer = { id: number; state: RailGameState; flows?: FlowTrade } | { id: number; error: string };

self.onmessage = (e: MessageEvent<SettleAsk>) => {
  const { id, state, knownFlowKeys } = e.data;
  let answer: SettleAnswer;
  try {
    const next = nextDay(state);
    answer = { id, state: next, flows: exportFlows(next, knownFlowKeys) };
  } catch (err) {
    answer = { id, error: err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err) };
  }
  self.postMessage(answer);
};
