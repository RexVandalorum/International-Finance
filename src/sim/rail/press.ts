import { priced } from './prices';
import { pressTerms } from './agents';
import { puffOpinion } from './opinion';
import type { Rng } from '../rng';
import { notorietyFloor } from './backgrounds';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { coolAll } from './backlash';

// A newspaper man on your payroll. For a fee he writes you up as a public
// benefactor, writes a rival down as a scoundrel, booms the country along a
// road until the settlers and shippers come, or whispers that a road cannot
// meet its coupons until its shares break. One story a month. Any of them may
// be traced to the man who paid for it, and that story the other papers print
// for nothing.

export type Story = 'puff' | 'smear' | 'boom' | 'bear';

export const STORIES: Record<Story, { label: string; blurb: string; cost: number; target: 'none' | 'baron' | 'road'; exposure: number }> = {
  puff: { label: 'A flattering profile of you', blurb: 'Your charities, your church and your fair dealing, over three columns. Society thinks better of you and the papers forget a little.', cost: 15_000, target: 'none', exposure: 0.1 },
  smear: { label: 'A campaign against a rival', blurb: 'His stock watering and his bought judges, week after week for a year. The public cools on his management at the meetings of his roads, and their shares mark down.', cost: 25_000, target: 'baron', exposure: 0.2 },
  boom: { label: 'Boom the country along a road', blurb: 'Letters from settlers on land that grows forty bushels to the acre. Traffic on the road runs heavier for most of a year and its shares mark up. When the settlers see the land, the shares give some of it back.', cost: 30_000, target: 'road', exposure: 0.2 },
  bear: { label: 'Rumors that a road is short of money', blurb: 'A paragraph that its paper is being refused at the banks. The shares break at once and take months to recover.', cost: 25_000, target: 'road', exposure: 0.25 },
};

export const STORY_IDS = Object.keys(STORIES) as Story[];

export const PUFF_STANDING = 4;
export const PUFF_NOTORIETY = 3;
/** What it takes off the anger of every state. */
export const PUFF_COOL = 0.04;
export const SMEAR_MONTHS = 12;
/** What a campaign takes off the public's loyalty to a baron's management. */
export const SMEAR_LOYALTY = 0.08;
export const SMEAR_PRICE = 0.03;
export const BOOM_MONTHS = 8;
/** The most a boom adds to a road's traffic, falling away month by month. */
export const BOOM_LIFT = 0.1;
export const BOOM_PRICE = 0.04;
export const BEAR_PRICE = 0.12;
/** What being found out adds to your notoriety. */
export const EXPOSED_NOTORIETY: Record<Story, number> = { puff: 4, smear: 10, boom: 8, bear: 10 };
export const EXPOSED_STANDING = 3;

export interface Press {
  /** The month your man last ran a story. */
  last?: { year: number; month: number };
  /** Roads being boomed, and the months left. */
  booms?: { railroad: string; months: number }[];
  /** Barons under a campaign, and the months left. */
  smears?: Record<string, number>;
}

const cut = (price: number, by: number) => Math.max(2, Math.round(price * (1 - by) * 8) / 8);

/** What a story costs with the man you have. */
export function storyCost(state: Pick<RailGameState, 'agents' | 'priceDrift'>, story: Story): number {
  return priced(state, Math.round(STORIES[story].cost * (pressTerms(state)?.cost ?? 1)));
}

export function storyProblem(state: RailGameState, story: Story, target?: string): string | null {
  if (state.finished) return 'The game is over.';
  const s = STORIES[story];
  if (!s) return 'No such story.';
  const last = state.press?.last;
  if (last && last.year === state.year && last.month === state.month) return 'Your man has run his story for this month.';
  const terms = pressTerms(state);
  if (!terms) return 'You have no newspaper man. Hire one under Agents.';
  const cost = storyCost(state, story);
  if (state.cash < cost) return `He wants ${coin(cost)} for it.`;
  const { scenario } = worldOf(state);
  if (s.target === 'baron') {
    if (!target || target === state.playingAs || !scenario.barons.some((b) => b.id === target && !b.firm)) return 'Name the rival.';
    if ((state.press?.smears?.[target] ?? 0) > 0) return 'The campaign against him is still running.';
  }
  if (s.target === 'road') {
    const c = target ? state.companies[target] : undefined;
    if (!c) return 'Name the road.';
    if (c.receivership > 0) return 'The road is in the hands of a receiver, and nobody would believe it.';
    if (story === 'boom' && state.press?.booms?.some((b) => b.railroad === target)) return 'The country along that road is being boomed already.';
  }
  return null;
}

/** Pay for a story and see what it does. Mutates the state; the caller checks storyProblem first. */
export function runStory(state: RailGameState, story: Story, target: string | undefined, rng: Rng, news: RailNews[]): void {
  const { network, scenario } = worldOf(state);
  const s = STORIES[story];
  const press = (state.press ??= {});
  press.last = { year: state.year, month: state.month };
  state.cash -= storyCost(state, story);
  const p = state.personal;
  let who = '';
  if (story === 'puff') {
    if (p) p.standing = Math.min(100, p.standing + PUFF_STANDING);
    state.notoriety = Math.max(notorietyFloor(state), state.notoriety - PUFF_NOTORIETY);
    puffOpinion(state);
    coolAll(state, PUFF_COOL);
    news.push({ kind: 'personal', text: 'The Tribune gives three columns to your charities and your plain dealing. It is read aloud in the best drawing rooms.' });
  } else if (story === 'smear') {
    const baron = scenario.barons.find((b) => b.id === target)!;
    who = baron.name;
    (press.smears ??= {})[baron.id] = SMEAR_MONTHS;
    for (const c of Object.values(state.companies)) if (c.controller === baron.id) c.price = cut(c.price, SMEAR_PRICE);
    news.push({ kind: 'rivals', text: `The Tribune opens a series on ${baron.name}, on watered stock, bought judges and dividends paid out of capital. His roads' shares mark down and their shareholders begin to ask questions.` });
  } else if (story === 'boom') {
    const rr = network.railroads.get(target!)!;
    who = `the ${rr.short}`;
    (press.booms ??= []).push({ railroad: rr.id, months: BOOM_MONTHS });
    const c = state.companies[rr.id]!;
    c.price = Math.max(2, Math.round(c.price * (1 + BOOM_PRICE) * 8) / 8);
    news.push({ kind: 'market', railroad: rr.id, text: `Letters in the Tribune tell of forty bushels to the acre along the ${rr.short} and land to be had for the asking. Settlers and shippers take the road, and its shares mark up.` });
  } else {
    const rr = network.railroads.get(target!)!;
    who = `the ${rr.short}`;
    const c = state.companies[rr.id]!;
    c.price = cut(c.price, BEAR_PRICE);
    news.push({ kind: 'market', railroad: rr.id, text: `A paragraph in the Tribune says the paper of the ${rr.short} was refused at two banks this week. The shares break to ${coin(c.price, 2)} before the company can deny it.` });
  }
  if (rng.chance(Math.min(0.95, s.exposure * (pressTerms(state)?.exposure ?? 1)))) {
    state.notoriety = Math.min(100, state.notoriety + EXPOSED_NOTORIETY[story]);
    if (p) p.standing = Math.max(0, p.standing - EXPOSED_STANDING);
    news.push({
      pop: 'exposed', kind: 'scandal',
      text: story === 'puff'
        ? 'The Herald prints the receipt. Your flattering profile in the Tribune was bought and paid for. The clubs are amused.'
        : `The Herald traces the Tribune's stories about ${who} to a writer in your pay, and prints his receipts.`,
    });
  }
}

/** What a boom adds to a road's traffic this month. */
export function pressBoost(state: RailGameState, railroad: string): number {
  const b = state.press?.booms?.find((x) => x.railroad === railroad);
  return b ? 1 + (BOOM_LIFT * b.months) / BOOM_MONTHS : 1;
}

/** What a campaign takes off the public's loyalty to a road's management. */
export function smearPenalty(state: RailGameState, controller: string): number {
  return (state.press?.smears?.[controller] ?? 0) > 0 ? SMEAR_LOYALTY : 0;
}

/** Booms run down and campaigns run out. Mutates the state. */
export function pressMonth(state: RailGameState, news: RailNews[]): void {
  const press = state.press;
  if (!press) return;
  const { network } = worldOf(state);
  for (const b of press.booms ?? []) {
    b.months -= 1;
    const c = state.companies[b.railroad];
    const rr = network.railroads.get(b.railroad);
    if (b.months <= 0 && c && rr) {
      c.price = cut(c.price, BOOM_PRICE / 2);
      news.push({ kind: 'market', railroad: rr.id, text: `The settlers along the ${rr.short} write home that the land is not what the papers said. The boom is over, and the shares give back some of their rise.` });
    }
  }
  press.booms = (press.booms ?? []).filter((b) => b.months > 0 && state.companies[b.railroad]);
  for (const id of Object.keys(press.smears ?? {})) {
    press.smears![id]! -= 1;
    if (press.smears![id]! <= 0) delete press.smears![id];
  }
}
