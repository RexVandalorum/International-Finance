import { BOARD, CROWN, PLAYER } from './control';
import { isBeyond } from './edgeTowns';
import { grudge, overWhat, SORE, whoName } from './grudges';
import { objectivesOf } from './objectives';
import { trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { wantsOf } from './rivalMind';
import { baronActive, competitors } from './rivals';
import { roll } from './street';
import type { Baron } from './types';

// When one man has too much of the country's railroads, or has made enemies
// of several others, they make common cause against him. It is the same for
// you as for a baron. While it lasts its members leave each other's roads
// alone, buy into his together, vote their shares as one, and are quicker to
// cut rates against him. It breaks up when he has been cut down to size, or
// when they fall out.

export interface League {
  /** Who it is against: you, or a baron. */
  against: string;
  members: string[];
  /** The month it was made, counted from the year nought. */
  since: number;
}

/** The share of all the railroads' takings at which one man is too strong for the rest, if he is well ahead of the next. */
export const TOO_STRONG = 0.25;
export const AHEAD = 1.5;
/** The share at which men who have been hurt by him will combine even so. */
export const STRONG = 0.15;
/** A chance a month that they come to terms. */
const FORMS = 0.05;
/** Below this part of what brought it on, it has done its work. */
const CUT_DOWN = 0.8;
export const LEAGUE_MONTHS = 60;
/** Months before the same man has another raised against him. */
const REST = 24;
const MOST = 4;
/** On a map with fewer working roads than this somebody is bound to have a great part of them, and nobody takes fright at it. */
const ROADS_BEFORE = 10;
/** What a common enemy adds to a move against him. */
export const COMMON_CAUSE = 0.3;

const monthOf = (state: RailGameState) => state.year * 12 + state.month - 1;

/** Each man's share of what all the railroads on the map take in a year. The state's own roads count in the whole, and to nobody. */
export function powers(state: RailGameState): Record<string, number> {
  const out: Record<string, number> = {};
  let all = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (isBeyond(id)) continue;
    const gross = Math.max(0, trailing(c.results).gross);
    all += gross;
    if (c.controller !== BOARD && c.controller !== CROWN) out[c.controller] = (out[c.controller] ?? 0) + gross;
  }
  for (const k of Object.keys(out)) out[k]! /= Math.max(1, all);
  return out;
}

export const leagueOf = (state: Pick<RailGameState, 'league'>, id: string): League | undefined => (state.league?.members.includes(id) ? state.league : undefined);
/** Whether two men are in it together. */
export const together = (state: Pick<RailGameState, 'league'>, a: string, b: string): boolean => a !== b && !!leagueOf(state, a) && !!leagueOf(state, b);
/** Whether a man is sworn against another. */
export const against = (state: Pick<RailGameState, 'league'>, a: string, who: string): boolean => leagueOf(state, a)?.against === who;

/** The votes a man's friends bring to a meeting of a road their common enemy runs. */
export function friendsVotes(state: RailGameState, road: string, who: string, enjoined?: string | null): number {
  const c = state.companies[road]!;
  return against(state, who, c.controller) ? state.league!.members.filter((m) => m !== who && m !== enjoined).reduce((s, m) => s + (c.stakes[m] ?? 0), 0) : 0;
}

/** Men's names in a row. */
export function namesOf(state: RailGameState, ids: string[]): string {
  const n = ids.map((id) => whoName(state, id));
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`;
}

/** Whether a man would join against another: he has been hurt by him, wants what he has, or loses traffic to him. */
function willing(state: RailGameState, b: Baron, who: string): number {
  if (b.id === who || !b.aims || b.firm || !baronActive(state, b)) return 0;
  const his = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === who);
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === b.id);
  if (!mine.length) return 0;
  const wants = wantsOf(state, b);
  const wanted = Math.max(0, ...his.map((id) => wants.get(id)?.value ?? 0));
  const fights = Math.max(0, ...mine.flatMap((id) => competitors(state, id).filter((k) => his.includes(k.id)).map((k) => k.weight)));
  const quiet = objectivesOf(state, b).some((o) => o.kind === 'dividends') ? 0.1 : 0;
  return grudge(state, b, who) + 0.4 * wanted + 0.4 * fights - quiet;
}

/** The barons' month of making and breaking common cause. Mutates the state. */
export function leagueMonth(state: RailGameState, news: RailNews[]): void {
  const { scenario } = worldOf(state);
  const power = powers(state);
  const manOf = (id: string) => scenario.barons.find((b) => b.id === id);
  const l = state.league;
  if (l) {
    const had = l.members.length;
    // An heir takes his father's place in it, on either side.
    const hasRoad = (id: string) => Object.values(state.companies).some((c) => c.controller === id);
    const heir = (id: string) => { const b = manOf(id); return b?.heir && (!baronActive(state, b) || (!hasRoad(id) && hasRoad(b.heir))) ? b.heir : id; };
    l.members = [...new Set(l.members.map(heir))].filter((id) => { const b = manOf(id); return !!b && baronActive(state, b) && hasRoad(id); });
    l.against = heir(l.against);
    const out = l.members.find((a) => l.members.some((z) => z !== a && grudge(state, manOf(a)!, z) >= SORE && grudge(state, manOf(a)!, z) > grudge(state, manOf(a)!, l.against)));
    const end = l.members.includes(l.against) || !(power[l.against]! > 0) ? 'There is nobody left to act against.'
      : l.members.length < 2 ? (had > 1 ? 'There are not enough of them left.' : 'Nobody else is left in it.')
        : out ? `${whoName(state, out)} has fallen out with the others.`
          : power[l.against]! < STRONG * CUT_DOWN ? `${l.against === PLAYER ? 'You are' : `${whoName(state, l.against)} is`} no longer strong enough to frighten anybody.`
            : monthOf(state) - l.since >= LEAGUE_MONTHS ? 'After five years they have had enough of each other\'s company.' : '';
    if (end) {
      delete state.league;
      state.leagueRest = { who: l.against, until: monthOf(state) + REST };
      news.push({ kind: 'rivals', barons: l.members, text: `The understanding between the barons against ${whoName(state, l.against)} is at an end. ${end}` });
    }
    return;
  }
  const many = Object.entries(state.companies).filter(([id, c]) => !isBeyond(id) && trailing(c.results).gross > 0).length >= ROADS_BEFORE;
  const order = Object.entries(power).sort((a, b) => b[1] - a[1]);
  for (const [who, share] of order.slice(0, 2)) {
    if (share < STRONG || (state.leagueRest?.who === who && state.leagueRest.until > monthOf(state))) continue;
    const next = Math.max(0, ...order.filter(([k]) => k !== who).map(([, s]) => s));
    const tooStrong = many && share >= TOO_STRONG && share >= next * AHEAD;
    const men = scenario.barons.map((b) => ({ b, will: willing(state, b, who), sore: grudge(state, b, who) })).filter((x) => (tooStrong ? x.will >= 0.2 : x.sore >= SORE))
      .sort((x, y) => y.will - x.will);
    // Friends who cannot stand each other do not sit down together.
    const members: Baron[] = [];
    for (const { b } of men) if (members.length < MOST && members.every((m) => grudge(state, m, b.id) < SORE && grudge(state, b, m.id) < SORE)) members.push(b);
    if (members.length < 2 || roll(state, `league-${who}`) >= FORMS * (1 + men[0]!.sore)) continue;
    const ids = members.map((b) => b.id);
    state.league = { against: who, members: ids, since: monthOf(state) };
    // They stop buying into each other's roads.
    for (const id of ids) if (ids.includes(state.companies[state.raids[id]?.target ?? '']?.controller ?? '')) delete state.raids[id];
    const you = who === PLAYER;
    news.push({ kind: 'rivals', barons: ids, text: `${namesOf(state, ids)} agree to act together against ${whoName(state, who)}. ${tooStrong ? `${you ? 'Your' : 'His'} roads take ${Math.round(share * 100)}% of all the money the railroads earn, and they do not mean to be next.` : `Each of them has a score to settle, ${members.map((b) => `${b.name.split(' ').at(-1)} for ${overWhat(state, b, who)}`).slice(0, 2).join(' and ')}.`}` });
    return;
  }
}
