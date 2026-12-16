// Settles the month away from the page, so the map and the panels never freeze
// while the month's business is worked out. The traffic plan comes back with
// the month, so the page need not plan the same network again.
import { exportFlows, railStep, type FlowTrade, type RailGameState } from '../../sim/rail/railGame';

export interface SettleAsk {
  id: number;
  state: RailGameState;
}
export type SettleAnswer = { id: number; state: RailGameState; flows?: FlowTrade } | { id: number; error: string };

self.onmessage = (e: MessageEvent<SettleAsk>) => {
  const { id, state } = e.data;
  let answer: SettleAnswer;
  try {
    const next = railStep(state, { type: 'endTurn' });
    answer = { id, state: next, flows: exportFlows(next) };
  } catch (err) {
    answer = { id, error: err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err) };
  }
  self.postMessage(answer);
};
