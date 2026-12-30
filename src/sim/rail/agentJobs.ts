import { priced } from './prices';
import { ATTORNEYS, DETECTIVES, SWEEP_LEGAL, type AgentKind } from './agents';
import { notorietyFloor } from './backgrounds';
import { inNation, isGermany, onEra, isJapan } from './era';
import { coin } from './money';
import { baronActive } from './rivals';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { roll } from './street';

// Errands you pay an agent for on top of his wages. Each man does his
// standing work every month without being asked; a job is something more,
// paid for when you give it and done over the months it takes. One job a man
// at a time, and a man who leaves your service leaves his job undone.

/** A position in the Agents drawer that can be given a job. */
export type Post = AgentKind | 'guards';

export type JobId = 'sweep' | 'dig' | 'clean' | 'hasten' | 'shadow' | 'gold' | 'hunt';

export interface JobSpec {
  post: Post;
  label: string;
  /** For the tooltip: what he does, and what comes of it. */
  blurb: string;
  /** Its price in the United States; a fifth of it in the Railway Mania, and half in Germany. */
  cost: number;
  /** Months it runs. Nought is done at once. */
  months: number;
  target?: 'baron';
  icon: 'shield' | 'mask' | 'law' | 'bell' | 'chart' | 'bank' | 'unlock';
}

export { SWEEP_LEGAL };
/** What a rival's roads lose when his past comes out. */
export const DIG_PRICE = 0.04;
export const DIG_LOYALTY = 0.06;
export const DIG_MONTHS = 12;
/** Odds the digging is traced to you, against your detective's own odds of being found out. */
export const DIG_TRACED = 0.3;
export const DIG_NOTORIETY = 5;
/** How many months sooner your suits come to a verdict. */
export const HASTEN_MONTHS = 2;
/** The calm after the men who would shoot you are found: the odds they try, against the usual. */
export const HUNT_SHOT = 0.5;
export const HUNT_MONTHS = 12;

export const JOBS: Record<JobId, JobSpec> = {
  sweep: {
    post: 'detective', label: 'Sweep the offices', cost: 6_000, months: 6, icon: 'shield',
    blurb: `For six months he watches your clerks, your brokers' clerks and your servants. Your schemes come out ${Math.round((1 - SWEEP_LEGAL) * 100)}% less often on top of what he does already.`,
  },
  dig: {
    post: 'detective', label: "Dig into a rival's past", cost: 10_000, months: 3, target: 'baron', icon: 'mask',
    blurb: `Three months among his old partners and his discharged clerks. What he finds reaches the shareholders. His roads' shares mark down ${Math.round(DIG_PRICE * 100)}% and the public cools on his management for a year. He may be traced to you.`,
  },
  clean: {
    post: 'attorney', label: 'Settle old scores quietly', cost: 12_000, months: 4, icon: 'law',
    blurb: 'Four months of releases signed, witnesses paid off and old suits withdrawn. Your notoriety falls, more with a better man.',
  },
  hasten: {
    post: 'attorney', label: 'Press the courts', cost: 3_000, months: 0, icon: 'unlock',
    blurb: `Motions, briefs and a word with the clerk of the court. Each suit of yours comes to a verdict ${HASTEN_MONTHS} months sooner. The price is for each suit.`,
  },
  shadow: {
    post: 'wire', label: 'Shadow a baron', cost: 8_000, months: 6, target: 'baron', icon: 'chart',
    blurb: "For six months his men follow one baron's brokers. You hear of that baron's raids and corners the month before they start, and of shares he is quietly buying.",
  },
  gold: {
    post: 'wire', label: 'Watch the gold room', cost: 15_000, months: 6, icon: 'bank',
    blurb: 'For six months his men count the gold in and out of the Treasury and the banks. You hear of a panic the month before it breaks.',
  },
  hunt: {
    post: 'guards', label: 'Find who wants you dead', cost: 5_000, months: 2, icon: 'shield',
    blurb: `Two months asking in the saloons and the ward rooms. When the men are found and warned off, the odds of an attempt on you are halved for a year.`,
  },
};

const AMERICAN_JOBS = { gold: { label: JOBS.gold.label, blurb: JOBS.gold.blurb }, hunt: { label: JOBS.hunt.label, blurb: JOBS.hunt.blurb } };
const GERMAN_JOBS: typeof AMERICAN_JOBS = {
  gold: { label: 'Watch the silver', blurb: 'For six months his men count the silver in and out of the Royal Bank and the Hamburg vaults. You hear of a panic the month before it breaks.' },
  hunt: { label: JOBS.hunt.label, blurb: 'Two months asking in the beer cellars and the barracks. When the men are found and warned off, the odds of an attempt on you are halved for a year.' },
};
const JAPANESE_JOBS: typeof AMERICAN_JOBS = {
  gold: { label: 'Watch the silver', blurb: 'For six months his men count the silver in and out of the Bank of Japan and the Yokohama Specie Bank. You hear of a panic the month before it breaks.' },
  hunt: { label: JOBS.hunt.label, blurb: 'Two months asking in the sake shops and the fencing halls. When the men are found and warned off, the odds of an attempt on you are halved for a year.' },
};
onEra((id) => {
  const told = isGermany(id) ? GERMAN_JOBS : isJapan(id) ? JAPANESE_JOBS : AMERICAN_JOBS;
  Object.assign(JOBS.gold, told.gold);
  Object.assign(JOBS.hunt, told.hunt);
});

export const JOB_ORDER = Object.keys(JOBS) as JobId[];
export const jobsFor = (post: Post): JobId[] => JOB_ORDER.filter((j) => JOBS[j].post === post);

export interface AgentJob {
  job: JobId;
  target?: string;
  /** Months still to run. */
  months: number;
}

/** What lasts after a job is done. */
export interface AgentAfter {
  /** Barons whose past is out, and the months it is remembered. */
  dirt?: Record<string, number>;
  /** Months of calm after the men who would shoot you are found. */
  calm?: number;
}

const suits = (state: RailGameState) => (state.claims ?? []).filter((c) => c.suit && c.suit.months > 1);

/** What a job costs just now. */
export function jobCost(state: RailGameState, job: JobId): number {
  const base = JOBS[job].cost * (job === 'hasten' ? Math.max(1, suits(state).length) : 1);
  return priced(state, Math.round(base * inNation(state.scenarioId, 1, 0.2, 0.5, 0.35)));
}

/** Whether the man for this post is in your pay. */
export function postFilled(state: RailGameState, post: Post): boolean {
  return post === 'guards' ? !!state.legal?.guards : !!state.agents?.[post];
}

/** The job a man is on, if any. */
export const jobOf = (state: Pick<RailGameState, 'agentJobs'>, post: Post): AgentJob | undefined =>
  state.agentJobs?.find((j) => JOBS[j.job]?.post === post);

/** Whether a running job of this kind is on. */
export const jobRunning = (state: Pick<RailGameState, 'agentJobs'>, job: JobId, target?: string): boolean =>
  !!state.agentJobs?.some((j) => j.job === job && (target === undefined || j.target === target));

/** Why this job cannot be given, or null. */
export function jobProblem(state: RailGameState, job: JobId, target?: string): string | null {
  if (state.finished) return 'The game is over.';
  const spec = JOBS[job];
  if (!spec) return 'No such job.';
  if (!postFilled(state, spec.post)) return spec.post === 'guards' ? 'Hire the bodyguards first.' : 'Hire a man for this first.';
  const on = jobOf(state, spec.post);
  if (on) return `He is busy (${JOBS[on.job].label.toLowerCase()}), with ${on.months} month${on.months === 1 ? '' : 's'} left.`;
  if (spec.target === 'baron') {
    const b = target ? worldOf(state).scenario.barons.find((x) => x.id === target) : undefined;
    if (!b || b.firm || b.id === state.playingAs || !baronActive(state, b)) return 'Name the rival.';
    if (job === 'dig' && (state.agentAfter?.dirt?.[b.id] ?? 0) > 0) return 'His past is out already.';
  }
  if (job === 'hasten' && !suits(state).length) return 'No suit of yours is waiting on a verdict.';
  if (job === 'clean' && state.notoriety <= notorietyFloor(state)) return 'Your name is as clean as it will get.';
  if (job === 'hunt' && (state.agentAfter?.calm ?? 0) > 0) return 'The men are warned off already.';
  const cost = jobCost(state, job);
  if (state.cash < cost) return `It takes ${coin(cost)}.`;
  return null;
}

const baronName = (state: RailGameState, id?: string) => worldOf(state).scenario.barons.find((b) => b.id === id)?.name ?? 'the baron';

/** Pay for a job and set him to it. Mutates the state; the caller checks jobProblem first. */
export function giveJob(state: RailGameState, job: JobId, target: string | undefined, news: RailNews[]): void {
  const spec = JOBS[job];
  state.cash -= jobCost(state, job);
  if (spec.months === 0) {
    finish(state, { job, months: 0, ...(target ? { target } : {}) }, news);
    return;
  }
  (state.agentJobs ??= []).push({ job, months: spec.months, ...(target ? { target } : {}) });
  news.push({ kind: 'personal', text: `You set your man to work (${spec.label.toLowerCase()}${spec.target === 'baron' ? ` , ${baronName(state, target)}` : ''}).` });
}

function finish(state: RailGameState, j: AgentJob, news: RailNews[]): void {
  if (j.job === 'dig') {
    const b = j.target!;
    const name = baronName(state, b);
    (((state.agentAfter ??= {}).dirt ??= {})[b] = DIG_MONTHS);
    for (const c of Object.values(state.companies)) if (c.controller === b) c.price = Math.max(2, Math.round(c.price * (1 - DIG_PRICE) * 8) / 8);
    news.push({ from: JOBS[j.job].post, kind: 'rivals', text: `Your detective's findings on ${name} reach the shareholders, from a partner ruined to a judge on his payroll. His roads' shares mark down.` });
    const id = state.agents?.detective;
    const odds = DIG_TRACED * (id ? DETECTIVES[id].legal : 1);
    if (roll(state, `dig-${b}`) < odds) {
      state.notoriety = Math.min(100, state.notoriety + DIG_NOTORIETY);
      news.push({ from: JOBS[j.job].post, pop: 'exposed', kind: 'scandal', text: `${name}'s lawyers trace the stories to a detective in your pay. The papers enjoy it.` });
    }
  } else if (j.job === 'clean') {
    const id = state.agents?.attorney;
    const by = Math.round(4 + 8 * (id ? ATTORNEYS[id].power : 0.4));
    state.notoriety = Math.max(notorietyFloor(state), state.notoriety - by);
    news.push({ from: JOBS[j.job].post, kind: 'personal', text: 'Your attorney has the old releases signed and the old suits withdrawn. Your name is a little cleaner.' });
  } else if (j.job === 'hasten') {
    for (const c of suits(state)) c.suit!.months = Math.max(1, c.suit!.months - HASTEN_MONTHS);
    news.push({ from: JOBS[j.job].post, kind: 'personal', text: 'Your attorney presses the courts. Your suits will be heard sooner.' });
  } else if (j.job === 'hunt') {
    (state.agentAfter ??= {}).calm = HUNT_MONTHS;
    news.push({ from: JOBS[j.job].post, kind: 'personal', text: 'Your guards find the men who meant you harm and warn them off.' });
  } else {
    news.push({ from: JOBS[j.job].post, kind: 'personal', text: `Your man is done (${JOBS[j.job].label.toLowerCase()}).` });
  }
}

/** Jobs run on and lasting effects wear off. Mutates the state. */
export function agentJobsMonth(state: RailGameState, news: RailNews[]): void {
  const after = state.agentAfter;
  if (after?.dirt) {
    for (const [b, m] of Object.entries(after.dirt)) {
      if (m <= 1) delete after.dirt[b];
      else after.dirt[b] = m - 1;
    }
  }
  if (after?.calm) after.calm = Math.max(0, after.calm - 1);
  if (!state.agentJobs?.length) return;
  const left: AgentJob[] = [];
  for (const j of state.agentJobs) {
    const spec = JOBS[j.job];
    if (!spec) continue;
    if (!postFilled(state, spec.post)) {
      news.push({ kind: 'personal', from: spec.post, text: `With your man gone, nobody is left to ${spec.label.toLowerCase()}. The job is dropped.` });
      continue;
    }
    j.months -= 1;
    if (j.months > 0) left.push(j);
    else finish(state, j, news);
  }
  state.agentJobs = left;
}

/** What a rival's exposed past takes off the public's loyalty to his management. */
export function dirtPenalty(state: Pick<RailGameState, 'agentAfter'>, controller: string): number {
  return (state.agentAfter?.dirt?.[controller] ?? 0) > 0 ? DIG_LOYALTY : 0;
}

/** Against the usual odds that an enemy shoots you. */
export function huntFactor(state: Pick<RailGameState, 'agentAfter'>): number {
  return (state.agentAfter?.calm ?? 0) > 0 ? HUNT_SHOT : 1;
}
