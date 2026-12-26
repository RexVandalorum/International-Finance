import { PLAYER } from './control';
import { calendarNow, calendarOf, historyOn, monthAt, type Opening } from './datedHistory';
import { isJapan } from './era';
import { hash } from './executives';
import { influence } from './lobbying';
import { HISTORIC_WIRES } from './scenarios/japaneseElectric';
import { crow } from './promoters';
import { CONGRESS, effectiveMood } from './politics';
import { noSteel } from './warControls';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The Railway Construction Law of June 1892 wrote thirty-three lines into the
// statute book, nine of them to be finished in twelve years with sixty million
// yen of bonds, and a council under a general of the staff to say in what
// order. A private company could still have one, if the Diet passed an act to
// let it, and the Hokuetsu had one so. This is the list, joined up into the
// lines the map can show. Without the Diet's leave a road may not build along
// one. With it the prefectures make no trouble and the state keeps off, for as
// long as the road is getting on with it.

export interface WantedLine {
  id: string;
  name: string;
  /** The towns along it, in order, with any branch of it after. */
  towns: readonly (readonly string[])[];
  /** One of the nine for the first twelve years, which the council gives up less gladly. */
  first?: boolean;
  tip: string;
}

const t = (...ids: string[]) => ids.map((id) => `jp-${id}`);

export const WANTED_LINES: readonly WantedLine[] = [
  { id: 'chuo', name: 'The Central Line', first: true, towns: [t('hachioji', 'kofu', 'suwa', 'matsumoto', 'nagano'), t('suwa', 'nakatsugawa', 'nagoya'), t('matsumoto', 'nakatsugawa')], tip: 'Tokyo to Nagoya behind the mountains, where no enemy ship can shell it' },
  { id: 'hokuriku', name: 'The Hokuriku Line', first: true, towns: [t('tsuruga', 'fukui', 'kanazawa', 'takaoka', 'toyama', 'naoetsu')], tip: 'Up the Japan Sea coast from Tsuruga to the rice of Toyama' },
  { id: 'ou', name: 'The Ou Line', first: true, towns: [t('fukushima', 'yonezawa', 'yamagata', 'shinjo', 'yokote', 'akita', 'odate', 'hirosaki', 'aomori')], tip: 'The back of the northeast, over three passes' },
  { id: 'hokuetsu', name: 'The Hokuetsu Line', first: true, towns: [t('naoetsu', 'nagaoka', 'niigata')], tip: 'Naoetsu to Niigata, past the oil wells' },
  { id: 'kure', name: 'The Kure Line', first: true, towns: [t('hiroshima', 'kure')], tip: 'Sixteen miles to the naval yard' },
  { id: 'sanin', name: 'The San-in Line', first: true, towns: [t('maizuru', 'fukuchiyama', 'toyooka', 'tottori', 'yonago', 'matsue', 'hamada', 'yamaguchi'), t('hamada', 'shimonoseki'), t('himeji', 'tottori'), t('okayama', 'tsuyama', 'yonago')], tip: 'The navy at Maizuru, and the forgotten side of the country beyond it' },
  { id: 'hisatsu', name: 'The Kagoshima Line', first: true, towns: [t('yatsushiro', 'sendai-satsuma', 'kagoshima'), t('yatsushiro', 'kokubu', 'kagoshima')], tip: 'The last of Kyushu, to the town half the generals come from' },
  { id: 'nippo', name: 'The East Kyushu Line', towns: [t('nakatsu', 'oita', 'nobeoka', 'miyazaki', 'kagoshima'), t('miyazaki', 'kokubu')], tip: 'Down the coast that nobody has got round to' },
  { id: 'shikoku', name: 'The Shikoku Lines', towns: [t('kotohira', 'niihama', 'matsuyama', 'uwajima'), t('takamatsu', 'tokushima'), t('waki', 'kochi'), t('kotohira', 'kochi')], tip: 'An island of short railroads that do not meet' },
  { id: 'kisei', name: 'The Kii Coast Line', towns: [t('wakayama', 'tanabe', 'tsu')], tip: 'Round the bottom of the Kii mountains, by a hundred tunnels' },
  { id: 'banetsu', name: 'The Ban-etsu Line', towns: [t('wakamatsu', 'niigata'), t('wakamatsu', 'nagaoka')], tip: 'From Aizu to the Japan Sea, down the gorge of the Agano' },
  { id: 'uetsu', name: 'The Uetsu Line', towns: [t('niigata', 'sakata', 'akita'), t('shinjo', 'sakata')], tip: 'Along the coast from Niigata to the rice harbor at Sakata' },
  { id: 'takayama', name: 'The Takayama Line', towns: [t('gifu', 'toyama')], tip: 'Over the roof of Honshu by the gorge of the Hida, with snow to the eaves' },
  { id: 'suigun', name: 'The Suigun Line', towns: [t('mito', 'koriyama')], tip: 'Up the Kuji from Mito to the silk of Koriyama' },
  { id: 'kamaishi', name: 'The Kamaishi Line', towns: [t('morioka', 'kamaishi')], tip: 'Down to the iron works on the coast, by a pass that needs a railroad to turn round inside a mountain' },
];

/** The month the law came into force. */
export const LAW_OF_1892 = monthAt(1892, 6);
/** What the Diet has let a road have, by line. */
export interface Leave { road: string; at: number }
export type Leaves = Record<string, Leave>;

/** Months a road has to begin, and to finish. */
export const BEGIN_MONTHS = 36;
export const FINISH_MONTHS = 96;
/** Months before the Diet will hear of the same line again. */
export const ASK_AGAIN = 12;
/** The state does not give up a line it is to open within so many months. */
const TOO_LATE = 18;

const pairs = (l: WantedLine) => l.towns.flatMap((row) => row.slice(1).map((b, i) => [row[i]!, b] as const));
const on = (l: WantedLine, a: string, b: string) => l.towns.some((row) => row.includes(a) && row.includes(b));

/** The line of the law that a stretch between two towns would be part of. */
export const wantedLine = (from: string, to: string): WantedLine | undefined => WANTED_LINES.find((l) => on(l, from, to));

export const lawInForce = (state: RailGameState) => isJapan(state.scenarioId) && historyOn(state) && calendarNow(state) >= LAW_OF_1892;
export const leaveFor = (state: RailGameState, line: string): Leave | undefined => state.japan?.leaves?.[line];

/** After the purchase the act leaves private men the traffic of one district, and nobody but you asks for more. An electric road keeps to its city. */
const DISTRICTS_ONLY = monthAt(1907, 10);
const DISTRICT_MILES = 26;
function beyondDistrict(state: RailGameState, railroad: string, from: string, to: string): boolean {
  if (calendarNow(state) < DISTRICTS_ONLY || state.companies[railroad]?.controller === PLAYER) return false;
  if (state.japan?.electric?.[railroad] || HISTORIC_WIRES[railroad] !== undefined) return true;
  const { cities } = worldOf(state).network;
  const [a, b] = [cities.get(from), cities.get(to)];
  return !!a && !!b && crow(a, b) > DISTRICT_MILES;
}

/** Why a road may not build between two towns, because the law keeps the line for the state, or null. */
export function keptForState(state: RailGameState, railroad: string, from: string, to: string): string | null {
  if (!lawInForce(state)) return null;
  const steel = noSteel(state);
  if (steel) return steel;
  const line = wantedLine(from, to);
  if (line ? leaveFor(state, line.id)?.road === railroad : !beyondDistrict(state, railroad, from, to)) return null;
  // What a company was chartered for before the law, or by its own act since, it may build.
  if (calendarOf(state.scenarioId)!.openings.some((o) => o[0] === railroad && ((o[1] === from && o[2] === to) || (o[1] === to && o[2] === from)))) return null;
  if (!line) return 'The act of 1906 leaves private companies the traffic of one district.';
  return `The law of 1892 keeps ${line.name.replace(/^The/, 'the')} for the state. Ask the Diet for it under Politics.`;
}

/** The state's openings still to come along a line. */
const toCome = (state: RailGameState, l: WantedLine): Opening[] => {
  const gone = new Set(state.japan?.opened ?? []);
  return calendarOf(state.scenarioId)!.openings.filter((o) => state.companies[o[0]]?.crown && on(l, o[1], o[2]) && !gone.has(`${o[0]}|${o[1]}|${o[2]}`));
};

/** Whether an opening of the state's waits, because a road has the Diet's leave for the line or has built it. */
export function heldBack(state: RailGameState, o: Opening): boolean {
  if (!state.companies[o[0]]?.crown) return false;
  const line = wantedLine(o[1], o[2]);
  if (!line) return false;
  if (state.japan?.leaves?.[line.id]) return true;
  // The state does not lay a second line beside one a company has built with leave.
  return !!worldOf(state).network.edges.get(o[1])?.some((e) => e.to === o[2] && !state.companies[e.railroad.id]?.crown);
}

export interface LineStanding {
  line: WantedLine;
  /** Stretches of it that have trains, and all of them. */
  open: number;
  of: number;
  /** The year the state means to open its next piece. */
  next?: number;
  leave?: Leave;
}

/** The lines of the law as they stand. */
export function lineStandings(state: RailGameState): LineStanding[] {
  if (!lawInForce(state)) return [];
  const { network } = worldOf(state);
  return WANTED_LINES.map((line) => {
    // The first row is the line. The rest are other ways it might go.
    const row = line.towns[0]!;
    const open = row.slice(1).filter((b, i) => network.edges.get(row[i]!)?.some((e) => e.to === b)).length;
    const next = toCome(state, line).sort((a, b) => a[4] * 12 + a[5] - (b[4] * 12 + b[5]))[0];
    const leave = leaveFor(state, line.id);
    return { line, open, of: row.length - 1, ...(next && !leave ? { next: next[4] + (state.sandbox?.shift ?? 0) } : {}), ...(leave ? { leave } : {}) };
  });
}

/** Odds the Diet lets a road of yours have a line. */
export function leaveOdds(state: RailGameState, id: string): number {
  const line = WANTED_LINES.find((l) => l.id === id);
  const odds = 0.45 + effectiveMood(state, CONGRESS) * 0.4 + Math.min(0.2, influence(state, CONGRESS) * 0.15) - (line?.first ? 0.1 : 0) - state.notoriety / 250;
  return Math.max(0.05, Math.min(0.92, odds));
}

/** Why a road of yours cannot ask for a line now, or null. */
export function leaveProblem(state: RailGameState, railroad: string, id: string): string | null {
  const line = WANTED_LINES.find((l) => l.id === id);
  if (!line || !lawInForce(state)) return 'There is nothing to ask for.';
  if (state.finished) return 'The game is over.';
  if (state.companies[railroad]?.controller !== PLAYER) return 'You need a road of your own to ask for it.';
  const had = leaveFor(state, id);
  if (had) return `The ${worldOf(state).network.railroads.get(had.road)?.short ?? 'other company'} has it.`;
  const { network } = worldOf(state);
  if (pairs(line).every(([a, b]) => network.edges.get(a)?.some((e) => e.to === b))) return 'It is built.';
  const now = calendarNow(state);
  const soon = toCome(state, line).some((o) => monthAt(o[4], o[5]) - now <= TOO_LATE);
  if (soon) return 'The state\'s own gangs are at work on it. Ask when they have opened the next piece.';
  const asked = state.japan?.asked?.[id];
  if (asked !== undefined && now - asked < ASK_AGAIN) return `The Diet has said no. Ask again in ${ASK_AGAIN - (now - asked)} months.`;
  return null;
}

/** Bring in a bill for a line. The caller checks leaveProblem. Mutates the state. */
export function askLeave(state: RailGameState, railroad: string, id: string, news: RailNews[]): void {
  const g = state.japan!;
  const line = WANTED_LINES.find((l) => l.id === id)!;
  const short = worldOf(state).network.railroads.get(railroad)!.short;
  const the = line.name.replace(/^The/, 'the');
  const now = calendarNow(state);
  if (hash(`${state.seed}|leave|${id}|${now}`) < leaveOdds(state, id)) {
    (g.leaves ??= {})[id] = { road: railroad, at: now };
    news.push({ kind: 'politics', railroad, text: `The Diet passes an act to let the ${short} have ${the}. The state's engineers roll up their plans, and the general in the chair of the Railway Council asks to be told when the first sleeper is down. You have three years to begin.` });
    return;
  }
  (g.asked ??= {})[id] = now;
  news.push({ kind: 'politics', railroad, text: `The Diet will not let the ${short} have ${the}. Forty members had promised their voters that the state would build it, and three of them had said where the stations would be.` });
}

/** Leave that has not been used lapses, and the state takes the line up again. Mutates the state. */
export function leavesMonth(state: RailGameState, news: RailNews[]): void {
  const leaves = state.japan?.leaves;
  if (!leaves) return;
  const { network } = worldOf(state);
  const now = calendarNow(state);
  for (const [id, l] of Object.entries(leaves)) {
    const line = WANTED_LINES.find((x) => x.id === id);
    const rr = network.railroads.get(l.road);
    const begun = !!line && (rr?.segments.some((s) => on(line, s.from, s.to)) || state.projects.some((p) => p.railroad === l.road && !p.upgrade && on(line, p.from, p.to)));
    const crown = state.companies[l.road]?.crown;
    if (line && rr && !crown && now - l.at < (begun ? FINISH_MONTHS : BEGIN_MONTHS)) continue;
    delete leaves[id];
    if (line && rr && !crown && state.companies[l.road]?.controller === PLAYER) {
      news.push({ kind: 'politics', railroad: l.road, text: `The ${rr.short}'s leave for ${line.name.replace(/^The/, 'the')} has run out. What it has built it keeps, and the state will see to the rest.` });
    }
  }
}
