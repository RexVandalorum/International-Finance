import { isBeyond } from './edgeTowns';
import { hash, type Executive } from './executives';
import type { Network } from './network';
import type { CompanyState, RailGameState } from './railGame';
import { FREIGHT_LABEL } from './traffic';
import type { Freight } from './types';

// What a road's general superintendent says when grain, coal or iron was turned
// away last month (bulkFreight.ts keeps why, and where it went). He runs the
// trains, so it is his account. An able man names every cause, the tons, where
// the freight went and what would win it back. A middling one gives the main
// causes in round figures. A poor one gives one reason in general words, and
// now and then the wrong one. His figures are out by more the less able he is.

/** Skill at and over which he gives the full account, and under which he only guesses. */
export const ABLE = 0.7;
export const POOR = 0.45;
/** Least share of what was turned away that the full account names. */
const NAMED = 0.05;

export interface TurnedWord {
  /** Who says it: the superintendent's name, or undefined when the post is empty. */
  by?: string;
  /** You hold the post yourself. */
  self?: boolean;
  /** How able he is at it, 0 to 1, after his traits. */
  skill: number;
  /** His main reason, one sentence, for the Desk. */
  main?: string;
  lines: string[];
}

type Cause = { kind: 'full' | 'out' | 'bridge' | 'flood'; road: string; a?: string; b?: string; tons: number };

/** A cause key from bulkFreight.ts, read back. */
function readCause(key: string, tons: number): Cause | undefined {
  const at = key.indexOf(':');
  const kind = key.slice(0, at) as Cause['kind'];
  const rest = key.slice(at + 1);
  if (kind === 'out') return { kind, road: rest, tons };
  if (kind !== 'full' && kind !== 'bridge' && kind !== 'flood') return undefined;
  const [road, pair] = rest.split('|');
  const [a, b] = (pair ?? '').split('~');
  return road ? { kind, road, a, b, tons } : undefined;
}

/** A stretch's two towns in the order its road runs them. */
function orient(x: Cause, network: Network): Cause {
  if (!x.a || !x.b) return x;
  const seg = network.railroads.get(x.road)?.segments.find((s) => (s.from === x.b && s.to === x.a) || (s.to === x.a && s.junction?.on.includes(x.b!)));
  return seg ? { ...x, a: x.b, b: x.a } : x;
}

/** How able he is at this account: the grain trade and a stickler's timetable help. */
export function wordSkill(e: Executive | undefined, good: Freight): number {
  if (!e) return 0;
  const traits = e.traits ?? [];
  return Math.min(1, e.skill + (good === 'grain' && traits.includes('grainTrade') ? 0.15 : 0) + (traits.includes('stickler') ? 0.05 : 0));
}

/** A figure as he gives it: out by up to half at the worst, and rounded the coarser the less able he is. */
function said(tons: number, skill: number, salt: string): number {
  const off = (1 - skill) ** 2 * 1.2 * (2 * hash(salt) - 1);
  const t = Math.max(0, tons * (1 + off));
  const step = skill >= ABLE ? (t >= 2000 ? 100 : 10) : t >= 5000 ? 1000 : 100;
  return Math.max(step, Math.round(t / step) * step);
}
const tonsText = (t: number) => `${t.toLocaleString('en-US')} tons`;

/** The superintendent's account of why the road turned away a good last month, or undefined when it turned none away. */
export function turnedWord(state: RailGameState, network: Network, road: string, good: Freight): TurnedWord | undefined {
  const c: CompanyState | undefined = state.companies[road];
  const turned = c?.bulk?.[good]?.[2] ?? 0;
  if (!c || turned < 1) return undefined;
  const e = c.execs?.superintendent;
  if (!e) return { skill: 0, lines: ['No general superintendent to ask. The division clerks know only that it was turned away.'] };
  const skill = wordSkill(e, good);
  const salt = `${road}:${good}:${state.year}:${state.month}`;
  const goodName = FREIGHT_LABEL[good].toLowerCase();
  const city = (id?: string) => (id ? network.cities.get(id)?.name ?? id : '');
  const short = (id: string) => network.railroads.get(id)?.short ?? (isBeyond(id) ? 'lines beyond the map' : id);
  /** A road as he names it, "the Fort Wayne" or "lines beyond the map". */
  const the = (id: string) => (network.railroads.has(id) && !isBeyond(id) ? `the ${short(id)}` : short(id));
  const ours = (id: string) => id === road;
  const t = c.turned?.[good];
  const causes = Object.entries(t?.why ?? {}).flatMap(([k, v]) => readCause(k, v) ?? []).map((x) => orient(x, network)).sort((x, y) => y.tons - x.tons);
  const whole = causes.reduce((s, x) => s + x.tons, 0) || turned;
  const where = (x: Cause) => `between ${city(x.a)} and ${city(x.b)}`;
  /** One cause in his words, plain or with the place. */
  const named = (x: Cause): string => {
    if (x.kind === 'full') return ours(x.road) ? `the ${city(x.a)} to ${city(x.b)} division had no room` : `${the(x.road)} had no room ${where(x)}`;
    if (x.kind === 'out') return ours(x.road) ? (c.strike ? 'our men were out' : 'the riots stopped our trains') : `${the(x.road)} could not run ${isBeyond(x.road) ? 'their' : 'its'} trains`;
    if (x.kind === 'bridge') return ours(x.road) ? `our bridge ${where(x)} is down` : `a bridge ${where(x)} on ${the(x.road)} is down`;
    return `high water stood over the track ${where(x)}`;
  };
  const plain: Record<Cause['kind'], string> = { full: 'we had no room for it', out: 'the trains could not run', bridge: 'a bridge is down', flood: 'the water was up' };
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const top = causes[0];

  if (skill < POOR || !top) {
    // One reason in general words, and now and then the wrong one.
    const wrong = !top || hash(salt + 'w') < 0.75 - skill;
    const excuses = top?.kind === 'full' ? ['the weather was against us', 'the shippers would not meet our rates'] : ['we were short of cars', 'the shippers would not meet our rates', 'the connecting roads kept our cars'];
    const reason = wrong ? excuses[Math.floor(hash(salt + 'e') * excuses.length)]! : plain[top!.kind];
    const much = turned > 5000 ? 'a great deal' : turned > 1000 ? 'a good deal' : 'some';
    return { by: e.name, self: e.self, skill, main: `${reason}.`, lines: [`${cap(reason)}. We turned away ${much} of ${goodName}.`] };
  }

  const lines: string[] = [];
  const went = Object.entries(t?.went ?? {}).sort((a, b) => b[1] - a[1]);
  const wentWord = (k: string) => (k === 'boats' ? 'went by boat' : k === 'waited' ? 'waits for room' : k === `by:${road}` ? 'went round another way on our own line' : `went by ${the(k.slice(3))}`);

  if (skill < ABLE) {
    const pct = (x: number) => `about ${Math.max(10, Math.round(((x * (1 + (1 - skill) * 0.4 * (2 * hash(salt + x) - 1))) / whole) * 10) * 10)}%`;
    lines.push(`We turned away about ${tonsText(said(turned, skill, salt))} of ${goodName}. ${cap(named(top))}.`);
    const next = causes[1];
    if (next && next.tons / whole >= 0.2) lines.push(`Of the rest, ${named(next)}, ${pct(next.tons)} of it.`);
    if (went[0]) lines.push(`${went[0][1] > turned / 2 ? 'Most' : 'Much'} of it ${wentWord(went[0][0])}.`);
    return { by: e.name, self: e.self, skill, main: `${named(top)}.`, lines };
  }

  lines.push(`We turned away ${tonsText(said(turned, skill, salt))} of ${goodName}.`);
  const counted = causes.filter((x, i) => i === 0 || x.tons / whole >= NAMED);
  for (const [i, x] of counted.entries()) lines.push(counted.length === 1 ? `${cap(named(x))}.` : `${cap(named(x))}, ${tonsText(said((x.tons / whole) * turned, skill, salt + i))}.`);
  const placed = went.filter(([, v]) => v / turned >= NAMED).slice(0, 3).map(([k, v]) => `${tonsText(said(v, skill, salt + k))} ${wentWord(k)}`);
  if (placed.length) lines.push(`${cap(placed.join(', '))}.`);
  const fix = remedy(top, ours(top.road), network, road, city, the);
  if (fix) lines.push(fix);
  return { by: e.name, self: e.self, skill, main: `${named(top)}.`, lines };
}

/** What the able man would do about the main cause. */
function remedy(x: Cause, own: boolean, network: Network, road: string, city: (id?: string) => string, the: (id: string) => string): string | undefined {
  if (x.kind === 'full') {
    if (!own) return isBeyond(x.road) ? 'Only more room beyond the map would take it.' : `Running powers over ${the(x.road)}, or a line of our own, would free us of them.`;
    const seg = network.railroads.get(road)?.segments.find((s) => (s.from === x.a && s.to === x.b) || (s.from === x.b && s.to === x.a) || (s.to === x.b && s.junction?.on.includes(x.a!)) || (s.to === x.a && s.junction?.on.includes(x.b!)));
    return seg?.double ? `Heavier engines and steel rails would let the ${city(x.a)} division carry more.` : `A second track from ${city(x.a)} to ${city(x.b)} would take it.`;
  }
  if (x.kind === 'out') return own ? 'Settling with the men would bring it back.' : `There is nothing to do but wait on ${the(x.road)}.`;
  if (x.kind === 'bridge') return own ? 'The traffic will come back when the bridge is rebuilt.' : undefined;
  return 'The traffic will come back when the water falls.';
}
