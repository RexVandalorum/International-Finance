import type { RailGameState } from './railGame';

export interface PaperPosted {
  bonds: number;
  /** A year's interest on those bonds. */
  interest: number;
}
export interface ConstructionAccrual {
  year: number;
  month: number;
  days: number;
  /** Net treasury changes from daily building, including aid paid when a line opens. */
  roads: Record<string, number>;
  /** Bonds given to contractors so far this month. They bear interest from the month's end. */
  paper?: Record<string, PaperPosted>;
}

/** What a job under way keeps between one day's bill and the next. */
export interface DailyJob {
  cost: number;
  spent: number;
  /** Fraction of a dollar earned but not billed yet. */
  workCarry?: number;
  /** Dollars of new stock due to the contractors, short of a whole share. */
  stockCarry?: number;
}

/**
 * How a building stage bills its jobs: a whole month at once, one day of a
 * month of so many days, or nothing at the month's end when the days have
 * already been paid and only finished work is left to open.
 */
export type Billing = 'month' | 'close' | { days: number };
export const billingOf = (g: Pick<RailGameState, 'clock'>): Billing => (g.clock.construction === 'daily' ? 'close' : 'month');
/** Whether a job paid up on this billing may open now. Day by day, all but new track waits for the month's end. */
export const opensNow = (b: Billing): boolean => typeof b === 'string';

/** The bill due on a job that costs so much a month, in whole dollars, and the fraction left over. */
export function billDue(job: DailyJob, monthly: number, billing: Billing): { spend: number; carry: number } {
  const left = Math.max(0, job.cost - job.spent);
  if (billing === 'close') return { spend: 0, carry: job.workCarry ?? 0 };
  if (billing === 'month') return { spend: Math.min(left, monthly), carry: 0 };
  const due = (job.workCarry ?? 0) + monthly / billing.days;
  const spend = Math.min(left, Math.max(0, Math.floor(due + 1e-8)));
  return { spend, carry: job.spent + spend >= job.cost ? 0 : Math.min(Math.max(0, due - spend), 1 - Number.EPSILON) };
}

/** Building is paid by the day in every month the day scheduler has run from its first day. */
export function constructionEnabled(g: RailGameState): boolean {
  return g.clock.phase === 'open' && !g.finished && (g.clock.day === 1 || !!g.constructionAccrual);
}
export const postedConstruction = (g: Pick<RailGameState, 'constructionAccrual'>, id: string) =>
  g.constructionAccrual?.roads[id] ?? 0;
const NO_PAPER: PaperPosted = { bonds: 0, interest: 0 };
export const postedPaper = (g: Pick<RailGameState, 'constructionAccrual'>, id: string): PaperPosted =>
  g.constructionAccrual?.paper?.[id] ?? NO_PAPER;

/** On absorption all funds, and their monthly accounting basis, move together. */
export function mergeConstructionAccrual(g: RailGameState, buyer: string, target: string): void {
  const roads = g.constructionAccrual?.roads;
  if (roads && target in roads) {
    roads[buyer] = (roads[buyer] ?? 0) + roads[target]!;
    delete roads[target];
  }
  const paper = g.constructionAccrual?.paper;
  if (paper?.[target]) {
    const to = paper[buyer] ?? NO_PAPER;
    paper[buyer] = { bonds: to.bonds + paper[target]!.bonds, interest: to.interest + paper[target]!.interest };
    delete paper[target];
  }
}
