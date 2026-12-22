import { strategicReviewDue } from './strategicTrades';
import { accrueOperatingDay } from './localAccrual';
import { dateAt, datedNews } from './chronology';
import { historyDue, strikeReviewDue } from './events';
import { daysIn } from './calendar';
import { weekOf } from './exchange';
import { accrueConstructionDay, railStep, takeRefusal, type RailAction, type RailGameState } from './railGame';

 /** Stamp new desk transactions and scheduled events on their effective day.
 * Existing notices (including older saves' historical delivery days) stay intact. */
function stamp(g: RailGameState): RailGameState {
  if (g.news.every(n => n.day)) return g;
  const at = dateAt(g);
  const fresh = datedNews(g.news.filter(n => !n.day), at, at, `command:${g.clock.sequence}`);
  let i = 0;
  return { ...g, news: g.news.map(n => n.day ? n : fresh[i++]!) };
}

/** All external commands enter here, even while paused. A caller cannot
 * manufacture an exchange tick or skip the current month. */
export function command(state: RailGameState, action: RailAction): RailGameState {
  if (action.type === 'endTurn' || action.type === 'exchangeWeek' || action.type === 'datedEvents' || action.type === 'strategicReview') return state;
  const next = railStep(state, action);
  return next === state ? state : stamp(next);
}

export function closesMonth(state: RailGameState): boolean {
  return state.clock.day === daysIn(state.year, state.month);
}

/** One committed day. Finish the old interval, then open the new date and
 * execute that date's market event before any new player action. The final
 * interval closes the month in the original stage order. Every road
 * earns its local receipts and pays its builders for the elapsed day before the next day's events or commands.
 * No wall clock, UI, or worker-specific randomness. */
export function nextDay(state: RailGameState): RailGameState {
  if (state.finished || state.clock.phase !== 'open') return state;
  if (closesMonth(state)) return railStep(state, { type: 'endTurn' });
  const day = state.clock.day + 1;
  const { state: accrued, news } = accrueConstructionDay(accrueOperatingDay(state));
  let next: RailGameState = {
    ...accrued,
    clock: { ...accrued.clock, day, sequence: state.clock.sequence + 1, events: 'dated' },
  };
  if (news.length) next.news = [...next.news, ...datedNews(news, dateAt(state), dateAt(next), `construction:${state.clock.sequence}`)];
  const week = weekOf(day);
  // An old save can start on any completed week. Never repeat it.
  if (week > (next.exchange?.week ?? 0)) {
    const traded = railStep(next, { type: 'exchangeWeek', week });
    if (traded === next) throw new Error('The scheduled exchange event could not be committed.');
    next = stamp(traded);
  }
  if (historyDue(next) || strikeReviewDue(next)) {
    const committed = railStep(next, { type: 'datedEvents' });
    if (committed === next) throw new Error('The scheduled dated event could not be committed.');
    next = stamp(committed);
  }
  if (strategicReviewDue(next)) {
    const reviewed = railStep(next, { type: 'strategicReview' });
    if (reviewed === next) throw new Error('The scheduled strategic review could not be committed.');
    next = stamp(reviewed);
  }
  return next;
}

type Result = (next: RailGameState) => void;
type Failure = (error: unknown) => void;
export type SettlementPhase = 'background' | 'local';
export interface SettlementActivity { phase: SettlementPhase; queued: number }
/** Transport feedback only. The generation guard also prevents an obsolete
 * transport from starting expensive fallback work or importing its routes. */
export interface DayExecutionContext {
  isCurrent: () => boolean;
  progress: (phase: SettlementPhase) => void;
}
export type DayExecutor = (state: RailGameState, done: Result, failed: Failure, context: DayExecutionContext) => void;

/** One authoritative session, shared by immediate and asynchronous commits.
 * Only complete snapshots are published. Revalidate FIFO commands on the
 * newly opened date. Replacing a game invalidates all old callbacks. */
export class SimulationSession {
  private generation = 0;
  private flight: number | null = null;
  private queue: RailAction[] = [];
  private settlementPhase: SettlementPhase | null = null;

  constructor(
    public state: RailGameState,
    private readonly publish: Result,
    private readonly applied: (before: RailGameState, after: RailGameState, action: RailAction) => void = () => {},
    /** A move not made: `why` when the books turned it away, nothing when a queued order no longer held good. */
    private readonly refused: (action: RailAction, why?: string) => void = () => {},
    private readonly failure: Failure = () => {},
    private readonly activity: (activity: SettlementActivity | null) => void = () => {},
  ) {}

  get busy(): boolean { return this.flight !== null; }
  get queuedCount(): number { return this.queue.length; }
  private reportActivity() {
    this.activity(this.settlementPhase ? { phase: this.settlementPhase, queued: this.queue.length } : null);
  }
  private endActivity() {
    if (this.settlementPhase === null) return;
    this.settlementPhase = null;
    this.reportActivity();
  }

  submit(action: RailAction): void {
    if (this.busy) {
      this.queue.push(structuredClone(action));
      if (this.settlementPhase) this.reportActivity();
      return;
    }
    const before = this.state;
    takeRefusal();
    const next = command(before, action);
    const why = takeRefusal();
    if (next === before && why) this.refused(action, why);
    if (next !== before) {
      this.state = next;
      this.applied(before, next, action);
      this.publish(next);
    }
  }

  tick(execute: DayExecutor): void {
    if (this.busy || this.state.finished) return;
    const id = ++this.generation;
    this.flight = id;
    const before = this.state;
    if (closesMonth(before)) {
      this.settlementPhase = 'background';
      this.reportActivity();
    }
    const context: DayExecutionContext = {
      isCurrent: () => this.flight === id,
      progress: phase => {
        if (this.flight !== id || !this.settlementPhase || this.settlementPhase === phase) return;
        this.settlementPhase = phase;
        this.reportActivity();
      },
    };
    const finish = (next: RailGameState) => {
      if (this.flight !== id) return;
      this.flight = null;
      this.state = next;
      const queue = this.queue;
      this.queue = [];
      for (const action of queue) {
        const prev = this.state;
        const after = command(prev, action);
        this.state = after;
        if (after !== prev) this.applied(prev, after, action);
        else this.refused(action);
      }
      this.publish(this.state);
      this.endActivity();
    };
    const failed = (error: unknown) => {
      if (this.flight !== id) return;
      this.flight = null;
      this.failure(error);
      // Keep accepted submissions, applying them to the still-committed date.
      // A retry of the day therefore starts from that date's latest state.
      const queue = this.queue;
      this.queue = [];
      for (const action of queue) {
        const prev = this.state;
        const after = command(prev, action);
        if (after === prev) { this.refused(action); continue; }
        this.state = after;
        this.applied(prev, after, action);
        this.publish(after);
      }
      this.endActivity();
    };
    try { execute(before, finish, failed, context); } catch (error) { failed(error); }
  }

  /** Loading/new game is an intentional branch: never replay old commands. */
  replace(state: RailGameState): number {
    const discarded = this.queue.length;
    this.generation++;
    this.flight = null;
    this.queue = [];
    this.endActivity();
    this.state = state;
    this.publish(state);
    return discarded;
  }
}
