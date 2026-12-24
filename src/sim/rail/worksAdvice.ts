import { accidentOdds, improveCost, planContext, planWorks, worksOf, type PlanContext, type Works } from './industry';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { corpAccidentFactor, corpClaimFactor } from './corpOfficers';
import { improvementsFor, isOut, midLabel, type Improvement } from './worksPlant';

// What better plant would do for a works' books, and the general manager's
// letters about it. The working is the works' own month, spring and fall, at
// the usual prices, with the new plant and without it.

/** Years within which an improvement must pay for itself for a manager to ask for it. */
export const WORTH_ASKING = 9;
/** What an accident costs at ordinary odds, as a share of what the works cost. */
const ACCIDENT_COST = 0.032;

export interface ImprovementChoice {
  item: Improvement;
  cost: number;
  /** What it adds to a year's earnings, at the usual prices. */
  gain: number;
  /** Years until it has paid for itself, or null if it never does. */
  years: number | null;
}

/** A works at full work, bought and sold in the open market, for a fair comparison. */
function atWork(w: Works): Works {
  return { ...w, id: 0, building: 0, strike: 0, output: w.output === 'shut' ? 'full' : w.output, bonds: undefined };
}

/** A year of a works at the usual prices, accidents and all. */
function yearOf(ctx: PlanContext, w: Works): number {
  const books = [3, 9].reduce((s, month) => s + planWorks({ ...ctx, month }, w).net * 6, 0);
  return books - 12 * accidentOdds(w) * corpAccidentFactor(w) * ACCIDENT_COST * corpClaimFactor(w) * w.invested;
}

/** The usual prices, with no strike or short crop in them. */
export function usualContext(state: RailGameState): PlanContext {
  const now = planContext(state, worldOf(state));
  return now.usualGoods ? { ...now, goods: now.usualGoods, rails: 1 } : now;
}

/** What an improvement would cost and bring in at this works. */
export function weigh(state: RailGameState, w: Works, item: Improvement, ctx = usualContext(state)): ImprovementChoice {
  const cost = improveCost(state, worldOf(state).network, w, item);
  const before = atWork(w);
  const after: Works = { ...before, plant: [...(w.plant ?? []), item.id], invested: w.invested + cost, yield: w.yield * (item.yield ?? 1) };
  const gain = Math.round(yearOf(ctx, after) - yearOf(ctx, before));
  return { item, cost, gain, years: gain > 0 ? cost / gain : null };
}

/** The improvements a works could have now and has not, the one that pays soonest first. */
export function choicesFor(state: RailGameState, w: Works): ImprovementChoice[] {
  const open = improvementsFor(w.kind, state.scenarioId).filter((i) => !w.plant?.includes(i.id) && w.fitting?.item !== i.id && isOut(i, state.year, state.month));
  if (!open.length) return [];
  const ctx = usualContext(state);
  return open.map((i) => weigh(state, w, i, ctx)).sort((a, b) => (a.years ?? Infinity) - (b.years ?? Infinity));
}

/** The one the general manager would have you buy first, if there is a manager and it pays soon enough. */
export function managerPick(w: Works, choices: ImprovementChoice[]): ImprovementChoice | null {
  const best = choices[0];
  return w.officers?.manager && best && best.years !== null && best.years <= WORTH_ASKING ? best : null;
}

export const yearsWord = (years: number) => (years < 1.5 ? 'about a year' : `about ${Math.round(years)} years`);

/** New plant comes on the market: a word in the trade papers for each kind of works you run with no manager to tell you of it. */
function tradePapers(state: RailGameState, news: RailNews[]): void {
  const kinds = new Set(worksOf(state).filter((w) => !w.officers?.manager).map((w) => w.kind));
  for (const kind of kinds) {
    for (const i of improvementsFor(kind, state.scenarioId)) {
      if (i.from[0] !== state.year || i.from[1] !== state.month) continue;
      const label = midLabel(i);
      news.push({ kind: 'advice', tab: 'industry', text: `The trade papers are full of ${label} for ${TRADE[kind] ?? 'works like yours'}. ${i.blurb}` });
    }
  }
}

const TRADE: Partial<Record<Works['kind'], string>> = {
  colliery: 'the collieries', furnace: 'the iron furnaces', sawmill: 'the sawmills', oilwells: 'the oil wells', saltworks: 'the salt works', quarry: 'the quarries',
  stockfarm: 'the stock farms', farm: 'the grain farms', flourmill: 'the flour mills', packing: 'the packing houses', rollingmill: 'the rolling mills', refinery: 'the refineries',
  textile: 'the cotton mills', distillery: 'the distilleries', wharves: 'the wharves',
};

/** The managers go over their plant twice a year, and each writes once for each improvement worth the money, the one that pays soonest first. Mutates the state. */
export function managersMonth(state: RailGameState, news: RailNews[]): void {
  tradePapers(state, news);
  if (state.month !== 1 && state.month !== 7) return;
  for (const w of worksOf(state)) {
    const manager = w.officers?.manager;
    if (!manager || w.building > 0 || w.fitting || w.expanding || w.strike) continue;
    const unasked = improvementsFor(w.kind, state.scenarioId).some((i) => !w.plant?.includes(i.id) && !w.asked?.includes(i.id) && isOut(i, state.year, state.month));
    if (!unasked) continue;
    const pick = managerPick(w, choicesFor(state, w).filter((c) => !w.asked?.includes(c.item.id)));
    if (!pick) continue;
    (w.asked ??= []).push(pick.item.id);
    news.push({ kind: 'advice', tab: 'industry', text: `${manager.name}, general manager of ${w.name}, asks for ${midLabel(pick.item)}, at ${coin(pick.cost)}. ${pick.item.blurb} It should pay for itself in ${yearsWord(pick.years!)}.` });
  }
}
