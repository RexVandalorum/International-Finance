import { inNation, worldExchange } from './era';
import { priced } from './prices';
import { legalChance } from './difficulty';
import { darkCashTrait, darkNotorietyTrait, fadeTrait } from './traits';
import { notorietyFloor } from './backgrounds';
import type { Rng } from '../rng';
import { BOARD, controllerName, CROWN, PLAYER } from './control';
import { baronActive, competitors, relativeRate } from './rivals';
import { counselFactor } from './executives';
import { cover } from './complicity';
import { canManage, recordDeal, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { offence, statesOf, yourStates } from './legal';
import { coin } from './money';
import { illicitSince } from './illicit';
import { printIntoCorner } from './street';
import { noteHouseBought } from './politicians';

// The dark arts of the Gilded Age: watering stock, printing shares into a
// raid, cooking the books, buying legislators and judges, breaking strikes
// and wrecking a rival's trains. Each one raises your notoriety, and the
// barons use the same tools on you.

export type DarkArt =
  | { type: 'waterStock'; railroad: string }
  | { type: 'printShares'; railroad: string }
  | { type: 'cookBooks'; railroad: string }
  | { type: 'bribe'; project: string }
  | { type: 'injunction'; railroad: string }
  | { type: 'breakStrike'; railroad: string }
  | { type: 'sabotage'; railroad: string }
  | { type: 'breakCorner'; railroad: string }
  | { type: 'enjoinDividend'; railroad: string };

/** What each art costs you in cash and in reputation. */
export const DARK_ARTS = {
  waterStock: { cash: 0, notoriety: 10 },
  printShares: { cash: 0, notoriety: 12 },
  cookBooks: { cash: 10_000, notoriety: 6 },
  bribePass: { cash: 50_000, notoriety: 6 },
  bribeBlock: { cash: 75_000, notoriety: 8 },
  injunction: { cash: 40_000, notoriety: 10 },
  breakStrike: { cash: 30_000, notoriety: 12 },
  sabotage: { cash: 25_000, notoriety: 15 },
  breakCorner: { cash: 0, notoriety: 12 },
  enjoinDividend: { cash: 40_000, notoriety: 8 },
} as const;

/** Months a bought order keeps a rival road from paying its dividend, and how far the news knocks its shares. */
export const DIV_ENJOIN_MONTHS = 6;
export const DIV_ENJOIN_DROP = 0.1;

/** Watered shares you take, as a share of the stock, and what you pay for each. */
export const WATER_SHARE = 0.2;
// A tenth of par. Written out because this module loads before railGame's constants.
export const WATER_PRICE = 10;
/** Shares printed into the market, as a share of the stock. */
export const PRINT_SHARE = 0.25;
/** Cooked books overstate earnings by this much, for this many months. */
export const COOK_FACTOR = 1.4;
export const COOK_MONTHS = 6;
/** Monthly chance an accountant or a rival exposes cooked books. */
export const COOK_EXPOSURE = 0.05;
export const INJUNCTION_MONTHS = 6;

export function notorietyWord(n: number): string {
  if (n >= 70) return 'Infamous';
  if (n >= 50) return 'Notorious';
  if (n >= 25) return 'Talked about';
  return 'Respected';
}

/** Bond buyers want more from a notorious borrower. */
export function notorietyPremium(state: RailGameState): number {
  return state.notoriety >= 70 ? 0.02 : state.notoriety >= 40 ? 0.01 : 0;
}

/** What an art costs you in cash, after your traits. */
export function darkArtCash(state: RailGameState, k: keyof typeof DARK_ARTS): number {
  return priced(state, Math.round((DARK_ARTS[k].cash * darkCashTrait(state)) / 1000) * 1000);
}

/** Legislators shy away from a notorious name unless paid. */
export function charterOddsPenalty(state: RailGameState): number {
  return state.notoriety >= 50 ? 0.2 : 0;
}

/** Shareholders trust a notorious president less. */
export function loyaltyPenalty(state: RailGameState): number {
  return state.notoriety >= 50 ? 0.1 : 0;
}

/** Whose shares are barred from voting at a line's meeting by a court order. */
export function barred(c: CompanyState): string | undefined {
  return c.injunction && c.injunction.months > 0 ? c.injunction.against : undefined;
}

/** Who an injunction you buy would be aimed at: a raider on your line, or the management of one you're fighting for. */
export function injunctionTarget(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  if (!c || state.finished || c.receivership > 0) return null;
  if (c.controller === PLAYER) {
    const raider = Object.entries(c.stakes).filter(([k]) => k !== BOARD && k !== CROWN).sort((a, b) => b[1] - a[1])[0];
    return raider && raider[1] > 0 ? raider[0] : null;
  }
  if (c.challenge || (state.holdings[id] ?? 0) >= c.shares * 0.05) return c.controller;
  return null;
}

/** Why an art can't be used now, or null if it can. */
export function darkArtProblem(state: RailGameState, a: DarkArt): string | null {
  if (state.finished) return 'The game is over.';
  const costOf = (k: keyof typeof DARK_ARTS) => (state.cash < darkArtCash(state, k) ? `You need ${coin(darkArtCash(state, k))} in cash.` : null);
  switch (a.type) {
    case 'waterStock': {
      if (!canManage(state, a.railroad)) return 'You must run the line.';
      const c = state.companies[a.railroad]!;
      const cost = Math.round(c.shares * WATER_SHARE) * WATER_PRICE;
      return state.cash < cost ? `You need ${coin(cost)} to pay for the shares.` : null;
    }
    case 'printShares':
      return canManage(state, a.railroad) ? null : 'You must run the line.';
    case 'cookBooks': {
      if (!canManage(state, a.railroad)) return 'You must run the line.';
      if ((state.companies[a.railroad]!.cooked ?? 0) > 0) return 'The books are already cooked.';
      return costOf('cookBooks');
    }
    case 'bribe': {
      const p = state.projects.find((x) => x.id === a.project);
      if (!p || p.stage !== 'charter') return 'Only a charter before the legislature can be bought.';
      if (p.bribed) return 'The legislature has already been seen to.';
      return costOf((p.owner ?? PLAYER) === PLAYER ? 'bribePass' : 'bribeBlock');
    }
    case 'injunction': {
      if (!injunctionTarget(state, a.railroad)) return 'There is no one to enjoin.';
      const c = state.companies[a.railroad]!;
      if (c.injunction && c.injunction.months > 0 && c.injunction.against !== PLAYER) return 'An injunction already stands.';
      return costOf('injunction');
    }
    case 'breakStrike': {
      if (!canManage(state, a.railroad)) return 'You must run the line.';
      if (!(state.companies[a.railroad]!.strike ?? 0)) return 'There is no strike.';
      return costOf('breakStrike');
    }
    case 'breakCorner': {
      if (!canManage(state, a.railroad)) return 'You must run the line.';
      return state.railCorner?.railroad === a.railroad ? null : 'Nobody is cornering it.';
    }
    case 'enjoinDividend': {
      const c = state.companies[a.railroad];
      if (!c || c.controller === PLAYER) return 'Choose a rival line.';
      if (c.receivership > 0) return 'It is in the hands of a receiver already.';
      if (c.divEnjoined && c.divEnjoined.months > 0) return 'Its dividend is enjoined already.';
      if (!(c.dividend > 0)) return 'It pays no dividend to stop.';
      return costOf('enjoinDividend');
    }
    case 'sabotage': {
      const c = state.companies[a.railroad];
      if (!c || c.controller === PLAYER) return 'Choose a rival line.';
      if (!worldOf(state).network.railroads.get(a.railroad)!.segments.length) return 'It has no track to wreck.';
      return costOf('sabotage');
    }
  }
}

const c0Value = (state: RailGameState, id: string) => state.companies[id]!.price * state.companies[id]!.shares;
const name = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)!.short;

/** Apply an art to a copy of the state already made by the caller. Returns false if refused. */
export function applyDarkArt(next: RailGameState, a: DarkArt, rng: Rng): boolean {
  if (darkArtProblem(next, a)) return false;
  const raise = (k: keyof typeof DARK_ARTS) => {
    next.cash -= darkArtCash(next, k);
    next.notoriety = Math.min(100, next.notoriety + DARK_ARTS[k].notoriety * darkNotorietyTrait(next));
  };
  switch (a.type) {
    case 'waterStock': {
      const c = next.companies[a.railroad]!;
      const n = Math.round(c.shares * WATER_SHARE);
      next.cash -= n * WATER_PRICE;
      c.treasury += n * WATER_PRICE;
      c.price = Math.max(2, Math.round(((c.price * c.shares) / (c.shares + n)) * 8) / 8);
      c.shares += n;
      next.holdings[a.railroad] = (next.holdings[a.railroad] ?? 0) + n;
      recordDeal(next, { side: 'buy', id: a.railroad, qty: n, amount: n * WATER_PRICE });
      raise('waterStock');
      if (rng.chance(legalChance(next, 0.5 * cover(next, a.railroad, 'stock')))) offence(next, rng, next.news, { states: statesOf(next, a.railroad), severity: 0.15, cause: 'watered stock', suit: { railroad: a.railroad, damages: c0Value(next, a.railroad) * 0.05 } });
      next.news.push({ pop: 'fraud', kind: 'scandal', text: `You vote yourself ${n.toLocaleString('en-US')} new ${name(next, a.railroad)} shares at ${coin(WATER_PRICE)} each, "for construction". The other holders are diluted and ${worldExchange(next.scenarioId) ?? inNation(next.scenarioId, 'Wall Street', 'the Exchange', 'the Exchange', 'the Exchange')} calls it watered stock.` });
      return true;
    }
    case 'printShares': {
      const c = next.companies[a.railroad]!;
      const n = Math.round(c.shares * PRINT_SHARE);
      const proceeds = n * c.price * 0.75;
      c.treasury += proceeds;
      c.price = Math.max(2, Math.round(c.price * (1 - (0.35 * n) / c.shares) * 8) / 8);
      c.shares += n;
      raise('printShares');
      if (rng.chance(legalChance(next, 0.5 * cover(next, a.railroad, 'stock')))) offence(next, rng, next.news, { states: statesOf(next, a.railroad), severity: 0.15, cause: 'printing shares', suit: { railroad: a.railroad, damages: c0Value(next, a.railroad) * 0.05 } });
      next.news.push({ pop: 'fraud', kind: 'scandal', text: `The ${name(next, a.railroad)} prints ${n.toLocaleString('en-US')} new shares through convertible bonds and dumps them on the market for ${coin(proceeds)}. Anyone buying for control now needs a quarter more stock.` });
      return true;
    }
    case 'cookBooks': {
      next.companies[a.railroad]!.cooked = COOK_MONTHS;
      raise('cookBooks');
      return true;
    }
    case 'bribe': {
      const p = next.projects.find((x) => x.id === a.project)!;
      const mine = (p.owner ?? PLAYER) === PLAYER;
      p.bribed = mine ? 'pass' : 'block';
      for (const st of p.states ?? []) noteHouseBought(next, st, mine ? 'To pass your charter' : 'To block a rival charter');
      raise(mine ? 'bribePass' : 'bribeBlock');
      return true;
    }
    case 'injunction': {
      const c = next.companies[a.railroad]!;
      const against = injunctionTarget(next, a.railroad)!;
      c.injunction = { against, months: INJUNCTION_MONTHS, byPlayer: true };
      if (next.raids[against]?.target === a.railroad) delete next.raids[against];
      raise('injunction');
      const who = controllerName(worldOf(next).scenario, against);
      next.news.push({ pop: 'injunction', kind: 'scandal', text: `A friendly judge enjoins ${who === 'its board' ? 'the sitting board' : who} from voting ${name(next, a.railroad)} shares or buying more for ${INJUNCTION_MONTHS} months.` });
      return true;
    }
    case 'breakStrike': {
      const c = next.companies[a.railroad]!;
      c.strike = 0;
      raise('breakStrike');
      const violent = rng.chance(0.35);
      if (violent) next.notoriety = Math.min(100, next.notoriety + 6);
      next.news.push({ pop: 'strikebreakers', kind: 'scandal', text: `${inNation(next.scenarioId, 'Pinkerton men', 'Hired constables', 'Hired watchmen', 'Hired watchmen')} and strikebreakers bring the trains back on your ${name(next, a.railroad)}.${violent ? ' There is shooting at the yards, and the papers print the names of the dead.' : ''}` });
      return true;
    }
    case 'breakCorner': {
      const c = next.companies[a.railroad]!;
      printIntoCorner(next, Math.round(c.shares * PRINT_SHARE), next.news);
      raise('breakCorner');
      if (rng.chance(legalChance(next, 0.5 * cover(next, a.railroad, 'stock')))) offence(next, rng, next.news, { states: statesOf(next, a.railroad), severity: 0.2, cause: 'printing shares into a corner', suit: { railroad: a.railroad, damages: c0Value(next, a.railroad) * 0.05 } });
      return true;
    }
    case 'enjoinDividend': {
      const c = next.companies[a.railroad]!;
      c.divEnjoined = { months: DIV_ENJOIN_MONTHS, fresh: true };
      raise('enjoinDividend');
      next.news.push({ pop: 'injunction', kind: 'scandal', railroad: a.railroad, text: `A friendly judge enjoins the ${name(next, a.railroad)} from paying its dividend, on a suit by a holder of a few shares in your pay. The Street will hear of it within the month.` });
      return true;
    }
    case 'sabotage': {
      const c = next.companies[a.railroad]!;
      c.condition = Math.max(0.2, c.condition - 0.12);
      c.treasury -= priced(next, 100_000);
      raise('sabotage');
      const exposed = rng.chance(legalChance(next, 0.25));
      next.news.push({ pop: 'sabotage', kind: 'scandal', text: `A bridge gives way under a freight on the ${name(next, a.railroad)}. Repairs will cost the company ${coin(priced(next, 100_000))}.${exposed ? ' One of your men talks in a saloon, and the papers have the story.' : ''}` });
      if (exposed) {
        next.notoriety = Math.min(100, next.notoriety + 20);
        next.cash -= priced(next, 100_000);
      }
      return true;
    }
  }
}

/** Cooked books come out: the shares crash and the law takes notice. Mutates the state. */
export function booksOut(state: RailGameState, id: string, rng: Rng, news: RailNews[]): void {
  const c = state.companies[id]!;
  c.cooked = 0;
  c.price = Math.max(2, Math.round(c.price * 0.6 * 8) / 8);
  state.notoriety = Math.min(100, state.notoriety + 20);
  offence(state, rng, news, { states: statesOf(state, id), severity: 0.5, cause: 'cooking the books', suit: { railroad: id, damages: c.price * c.shares * 0.1 } });
}

/** The judge you bought is named: the order is set aside and the law takes notice. Mutates the state. */
export function judgeOut(state: RailGameState, id: string, rng: Rng, news: RailNews[]): void {
  const c = state.companies[id]!;
  delete c.injunction;
  state.notoriety = Math.min(100, state.notoriety + 8);
  news.push({ pop: 'injunction', kind: 'scandal', text: `The injunction over the ${name(state, id)} is set aside, and the judge who granted it is asked to explain himself.` });
  offence(state, rng, news, { states: statesOf(state, id), severity: 0.2, cause: 'buying a judge' });
}

/** Monthly consequences: cooked books found out, court orders lapsing, investigations. Mutates the state. */
/** The charges a legislature's committee on your dealings puts to you: your name, the books you cooked, the orders you bought, the year's illicit takings. */
export function dealingsReasons(state: RailGameState): string[] {
  const { network } = worldOf(state);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const mine = Object.entries(state.companies);
  const cooked = mine.filter(([, c]) => c.controller === PLAYER && c.cooked).map(([id]) => short(id));
  const orders = mine.filter(([, c]) => c.injunction?.byPlayer && c.injunction.months > 0).map(([id]) => short(id));
  const from = state.month === 12 ? { year: state.year, month: 1 } : { year: state.year - 1, month: state.month + 1 };
  return [
    `${notorietyWord(state.notoriety)} name (${Math.round(state.notoriety)})`,
    ...(cooked.length ? [`Cooked books on the ${cooked.join(', the ')}`] : []),
    ...(orders.length ? [`Bought injunctions against the ${orders.join(', the ')}`] : []),
    ...illicitSince(state, from).map((l) => `${l.label}, ${coin(l.amount)}`),
  ];
}

export function reckoning(state: RailGameState, rng: Rng, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.cooked && c.cooked > 0) {
      if (rng.chance(legalChance(state, COOK_EXPOSURE * cover(state, id, 'books')))) {
        news.push({ pop: 'fraud', kind: 'scandal', text: `An auditor finds that the ${name(state, id)}'s reported earnings were invented. The shares crash and your name is in every paper.` });
        booksOut(state, id, rng, news);
      } else {
        c.cooked -= 1;
      }
    }
    if (c.divEnjoined && c.divEnjoined.months > 0) {
      if (c.divEnjoined.fresh) {
        c.divEnjoined.fresh = false;
        c.price = Math.max(2, Math.round(c.price * (1 - DIV_ENJOIN_DROP) * 8) / 8);
        news.push({ kind: 'market', railroad: id, text: `The ${name(state, id)}'s dividend is stopped by a court order, and its shares fall ${Math.round(DIV_ENJOIN_DROP * 100)}%.` });
      }
      c.divEnjoined.months -= 1;
      if (c.divEnjoined.months > 0 && rng.chance(0.1 * cover(state, id, 'judge'))) {
        c.divEnjoined.months = 0;
        state.notoriety = Math.min(100, state.notoriety + 4);
        news.push({ pop: 'injunction', kind: 'scandal', railroad: id, text: `A higher court sets aside the order against the ${name(state, id)}'s dividend, and asks who paid for the suit.` });
      }
      if (c.divEnjoined.months <= 0) delete c.divEnjoined;
    }
    if (c.injunction && c.injunction.months > 0) {
      c.injunction.months -= 1;
      // A rival's judge can dissolve your order, and yours theirs.
      const rivalJudge = c.injunction.byPlayer ? c.injunction.against !== BOARD : true;
      if (c.injunction.months > 0 && rivalJudge && rng.chance(0.12 * (c.injunction.byPlayer ? cover(state, id, 'judge') : 1))) {
        c.injunction.months = 0;
        news.push({ ...(c.injunction.byPlayer || c.injunction.against === PLAYER ? { pop: 'injunction' as const } : {}), kind: 'scandal', text: `Another judge dissolves the injunction over the ${name(state, id)}. Its shares vote freely again.` });
      }
      if (c.injunction.months === 0) delete c.injunction;
    }
  }
  state.notoriety = Math.max(Math.min(state.notoriety, notorietyFloor(state)), state.notoriety - 0.5 * fadeTrait(state));
  if (state.notoriety > 60 && rng.chance((state.notoriety - 60) / 300)) {
    const fine = Math.round(Math.max(50_000, state.cash * 0.1) * counselFactor(state));
    const reasons = dealingsReasons(state);
    state.cash -= fine;
    state.notoriety = Math.max(0, state.notoriety - 25);
    for (const c of Object.values(state.companies)) if (c.controller === PLAYER && c.cooked) c.cooked = 0;
    news.push({ pop: 'inquiry', reasons, kind: 'scandal', text: `A committee of the legislature investigates your dealings. Your lawyers keep you out of prison, but the settlement costs ${coin(fine)}.` });
    offence(state, rng, news, { states: yourStates(state), severity: 0.25, cause: 'your dealings' });
  }
}

/** The barons use the same tricks against you. Mutates the state. */
export function rivalTricks(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { scenario, network } = worldOf(state);
  const aggression = (who: string) => scenario.barons.find((b) => b.id === who && baronActive(state, b))?.aims?.aggression ?? 0;

  for (const [id, c] of Object.entries(state.companies)) {
    const a = aggression(c.controller);
    if (!a) continue;
    // A judge in the baron's pay bars your shares from his meeting.
    if (c.challenge && !c.injunction && rng.chance(a * 0.08)) {
      c.injunction = { against: PLAYER, months: 3 };
      news.push({ pop: 'injunction', kind: 'scandal', text: `${controllerName(scenario, c.controller).replace(/^./, (m) => m.toUpperCase())} gets a judge to enjoin your ${name(state, id)} shares from voting. Buy your own judge, or wait it out.` });
    }
    // Printing shares into your buying, once a year.
    const mine = state.holdings[id] ?? 0;
    if (mine > c.shares * 0.2 && a >= 0.5 && (c.printedYear ?? 0) < state.year && rng.chance(a * 0.06)) {
      const n = Math.round(c.shares * 0.2);
      c.treasury += n * c.price * 0.75;
      c.price = Math.max(2, Math.round(c.price * 0.93 * 8) / 8);
      c.shares += n;
      c.printedYear = state.year;
      news.push({ pop: 'diluted', kind: 'scandal', text: `${controllerName(scenario, c.controller).replace(/^./, (m) => m.toUpperCase())} prints ${n.toLocaleString('en-US')} new ${name(state, id)} shares to dilute your stake.` });
    }
    // Wrecking crews on a line that undercuts the baron's.
    for (const k of competitors(state, id)) {
      const kc = state.companies[k.id]!;
      if (kc.controller !== PLAYER || relativeRate(state, k.id) >= relativeRate(state, id) * 0.93) continue;
      if (!network.railroads.get(k.id)!.segments.length || !rng.chance(a * 0.008)) continue;
      kc.condition = Math.max(0.2, kc.condition - 0.1);
      kc.treasury -= 80_000;
      news.push({ pop: 'sabotage', kind: 'scandal', text: `A bridge burns on your ${name(state, k.id)}. Nothing can be proved, but the papers point at ${controllerName(scenario, c.controller)}'s men.` });
    }
  }

  // Bought legislators: barons block your charters in their territory.
  for (const p of state.projects) {
    if ((p.owner ?? PLAYER) !== PLAYER || p.stage !== 'charter' || p.monthsLeft !== 1 || p.contested !== undefined) continue;
    const foe = Object.entries(state.companies)
      .filter(([, c]) => aggression(c.controller) > 0)
      .find(([rid]) => network.railroads.get(rid)!.segments.some((s) => [s.from, s.to].includes(p.from) || [s.from, s.to].includes(p.to)));
    p.contested = false;
    if (!foe || !rng.chance(aggression(foe[1].controller) * 0.35)) continue;
    p.contested = true;
    news.push({ pop: 'bribery', kind: 'scandal', text: `${controllerName(scenario, foe[1].controller).replace(/^./, (m) => m.toUpperCase())}'s lobbyists are working the legislature against your charter from ${network.cities.get(p.from)!.name} to ${network.cities.get(p.to)!.name}.` });
  }
}
