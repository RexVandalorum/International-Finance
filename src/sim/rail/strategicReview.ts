import { defendLines } from './control';
import { runOrders } from './orders';
import { type RailGameState, type RailNews, worldOf } from './railGame';
import { strategicActorActive, raid } from './rivals';
import { newStrategicLedger, strategicReviewDue, type StrategicReview } from './strategicTrades';

/** Review the latest committed state, never a forecast. Historical arrivals
 * and succession still happen at their existing monthly stage. In particular,
 * no new strategic purchase precedes its baron's arrival notice. */
export function reviewStrategy(state: RailGameState): RailGameState {
  if (!strategicReviewDue(state)) return state;
  const next = structuredClone(state);
  const { scenario } = worldOf(next);
  const active = new Set(scenario.barons.filter(b => strategicActorActive(next, b)).map(b => b.id));
  const ledger = next.strategicLedger ?? newStrategicLedger(next, active);
  if (ledger.year !== next.year || ledger.month !== next.month) throw new Error('Strategic review ledger date mismatch.');
  const review: StrategicReview = { ledger, active };
  const before = Object.values(ledger.accounts).reduce((sum, a) => sum + a.spent, 0);
  const news: RailNews[] = [];
  raid(next, scenario, news, undefined, review);
  defendLines(next, scenario, news, undefined, review);
  ledger.reviews += 1;
  next.strategicLedger = ledger;
  next.clock.strategy = 'weekly';
  next.news.push(...news);
  // Market prices really moved: process standing orders on the newly
  // available quotes. The normal railStep path books any resulting cash.
  if (Object.values(ledger.accounts).reduce((sum, a) => sum + a.spent, 0) > before) runOrders(next, next.news);
  return next;
}
