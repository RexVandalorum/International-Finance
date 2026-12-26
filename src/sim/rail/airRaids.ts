import { PLAYER } from './control';
import { calendarNow, monthAt } from './datedHistory';
import { electricOf } from './electricRoads';
import { worksOf } from './industry';
import type { Network } from './network';
import { CONGRESS } from './politics';
import { ruinOf } from './reconstruction';
import { controlBook, controlOf, inControl } from './warControls';
import { trailing, worldOf, type RailGameState, type RailNews } from './railGame';

// The raids. From Saipan a B-29 could reach every city in Japan but those of
// the far north. They came for the engine works first, by day and from very
// high, and hit little. On the night of the ninth of March 1945 three hundred
// of them came low over the wooden wards of Tokyo with fire bombs, and a
// hundred thousand people were dead in the morning. By August there were
// sixty-six cities burned, and the two that were kept for something else.
//
// When Saipan falls the president of a railroad is asked what he will do with
// what time there is. What burns is on its dates. A road loses line and cars
// with the towns it serves (reconstruction.ts mends it, as well as it can), and
// the towns lose their people.

export type RaidAnswer = 'spread' | 'people' | 'run';
export const RAID_ANSWERS: readonly RaidAnswer[] = ['spread', 'people', 'run'];
export const RAID_ASKED = monthAt(1944, 7);
const OPEN_FOR = 2;

/** How much of each city burned, month by month in 1945. Kyoto was on the list, and an American who had been there on a visit took it off. */
export const RAIDS: Readonly<Record<number, Readonly<Record<string, number>>>> = {
  3: { 'jp-tokyo': 0.25, 'jp-nagoya': 0.25, 'jp-osaka': 0.25, 'jp-kobe': 0.3 },
  4: { 'jp-tokyo': 0.15, 'jp-yokohama': 0.1 },
  5: { 'jp-tokyo': 0.25, 'jp-nagoya': 0.3, 'jp-yokohama': 0.4, 'jp-tamagawa': 0.3 },
  6: { 'jp-osaka': 0.3, 'jp-kobe': 0.35, 'jp-kagoshima': 0.4, 'jp-hamamatsu': 0.5, 'jp-shizuoka': 0.5, 'jp-toyohashi': 0.4, 'jp-fukuoka': 0.25, 'jp-okayama': 0.5, 'jp-omuta': 0.3 },
  7: { 'jp-kure': 0.4, 'jp-kumamoto': 0.25, 'jp-shimonoseki': 0.3, 'jp-moji': 0.25, 'jp-takamatsu': 0.6, 'jp-tokushima': 0.6, 'jp-kochi': 0.45, 'jp-himeji': 0.5, 'jp-sendai': 0.25, 'jp-utsunomiya': 0.35, 'jp-gifu': 0.55, 'jp-kofu': 0.55, 'jp-wakayama': 0.5, 'jp-sakai': 0.4, 'jp-chiba': 0.4, 'jp-okazaki': 0.35, 'jp-ogaki': 0.4, 'jp-yokkaichi': 0.35, 'jp-tsu': 0.5, 'jp-fukui': 0.8, 'jp-matsuyama': 0.6, 'jp-uwajima': 0.4, 'jp-aomori': 0.6, 'jp-oita': 0.25 },
  8: { 'jp-toyama': 0.95, 'jp-mito': 0.6, 'jp-nagaoka': 0.6, 'jp-hachioji': 0.6, 'jp-maebashi': 0.4, 'jp-hiroshima': 0.9, 'jp-nagasaki': 0.4 },
};
const YEAR = 1945;
/** What part of a road's line and cars goes with the towns at each end of it, and what is saved by spreading them about. */
const WITH_TOWN = 0.5;
export const SPREAD_SAVES = 0.4;
/** Of the people of a burned city, those who do not come back before the end. */
const LEFT = 0.6;
/** Fires after the first find less to burn. */
const MOST = 0.9;
/** What it costs to dig sheds into hillsides, on a year's receipts, and to look after the men and their families, out of your pocket. */
const SPREAD_COST = 0.04;
const PEOPLE_COST = 0.04;
const PEOPLE_LEAST = 20_000;
const PEOPLE_MOST = 3_000_000;
/** Works in a burned city lose so much of what is in them. */
const WORKS_LOSE = 0.8;

const yours = (state: RailGameState) => Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && (worldOf(state).network.railroads.get(id)?.segments.length ?? 0) > 0);

export const raidOpen = (state: RailGameState): boolean => controlOf(state)?.raid !== undefined && !state.finished;
const spreadCost = (state: RailGameState, id: string) => Math.round(trailing(state.companies[id]!.results).gross * SPREAD_COST);
export function raidCost(state: RailGameState, answer: RaidAnswer): number {
  if (answer === 'run') return 0;
  if (answer === 'people') return Math.round(Math.max(PEOPLE_LEAST, Math.min(PEOPLE_MOST, state.cash * PEOPLE_COST)) / 1000) * 1000;
  return yours(state).reduce((n, id) => n + spreadCost(state, id), 0);
}

export function raidProblem(state: RailGameState, answer: RaidAnswer): string | null {
  if (!raidOpen(state)) return 'There is no more time.';
  if (!RAID_ANSWERS.includes(answer)) return 'There is nothing to do.';
  if (!yours(state).length) return 'You run no railroad.';
  return answer === 'people' && state.cash < raidCost(state, answer) ? 'You do not have the cash.' : null;
}

/** Say what is to be done before they come. The caller checks raidProblem. Mutates the state. */
export function answerRaids(state: RailGameState, answer: RaidAnswer, news: RailNews[]): void {
  const b = controlBook(state);
  const cost = raidCost(state, answer);
  delete b.raid;
  b.ready = answer;
  const roads = yours(state);
  if (answer === 'spread') {
    for (const id of roads) state.companies[id]!.treasury -= spreadCost(state, id);
    news.push({ kind: 'building', text: 'The cars of your roads sleep out along the line now, one here and two there, under straw mats and pine branches. The transformers are in a tunnel. So are the ledgers. It takes two hours in the morning to find enough of a train to begin with.' });
  } else if (answer === 'people') {
    state.cash -= cost;
    for (const id of roads) state.companies[id]!.morale = Math.min(1, (state.companies[id]!.morale ?? 0.5) + 0.15);
    state.notoriety = Math.max(0, state.notoriety - 8);
    if (state.personal) state.personal.base = Math.min(100, (state.personal.base ?? 0) + 4);
    news.push({ kind: 'building', text: 'There are deep shelters at each of your stations, with a roof of old rails, where other companies have a trench. The families of your men are in farmhouses and temples up the line, and there is a car every Saturday to take their fathers to them. The girls who drive have been told that when the siren goes they are to leave the car and run.' });
  } else {
    const diet = state.legislatures?.[CONGRESS];
    if (diet) diet.mood = Math.min(1, diet.mood + 0.05);
    news.push({ kind: 'building', text: 'Your trains run to the timetable, and the men have been told that the army relies on them. There is a bucket of sand and a bucket of water at the end of each platform. The army is satisfied with it.' });
  }
}

/** What part of a road's line a month of raids would leave down. */
export function raidHarm(network: Network, id: string, burned: Readonly<Record<string, number>>): number {
  const segments = network.railroads.get(id)?.segments ?? [];
  const miles = segments.reduce((n, s) => n + s.miles, 0);
  if (!miles) return 0;
  return (WITH_TOWN * segments.reduce((n, s) => n + (s.miles * ((burned[s.from] ?? 0) + (burned[s.to] ?? 0))) / 2, 0)) / miles;
}

function strike(state: RailGameState, burned: Readonly<Record<string, number>>): string {
  const { network } = worldOf(state);
  const mine: string[] = [];
  const spread = controlOf(state)?.ready === 'spread';
  for (const [id, c] of Object.entries(state.companies)) {
    const harm = raidHarm(network, id, burned) * (spread && c.controller === PLAYER ? 1 - SPREAD_SAVES : 1);
    if (harm > 0.004) {
      (state.ruin ??= {})[id] = Math.min(MOST, Math.round((ruinOf(state, id) + harm) * 1000) / 1000);
      c.condition = Math.max(0.15, c.condition - harm * 0.4);
      if (!c.crown) c.price = Math.max(1, Math.round(c.price * (1 - harm * 0.4) * 8) / 8);
      if (c.controller === PLAYER) mine.push(`${Math.round(harm * 100)}% of the ${network.railroads.get(id)!.short}`);
    }
    // What stood in the town stands there no longer.
    const e = electricOf(state, id);
    if (e?.sites) for (const s of e.sites) if ((burned[s.city] ?? 0) >= 0.25 && !s.building) s.building = 60;
  }
  const index = state.cityGrowth?.index;
  if (index) for (const [city, part] of Object.entries(burned)) if (network.cities.has(city)) index[city] = (index[city] ?? 1) * (1 - part * LEFT);
  let works = 0;
  for (const w of worksOf(state)) {
    const part = burned[w.city] ?? 0;
    if (!part) continue;
    w.invested = Math.round(w.invested * (1 - part * WORKS_LOSE));
    works += 1;
  }
  return `${mine.length ? ` You have ${mine.join(' and ')} down.` : ''}${works ? ` There is fire in ${works > 1 ? `${works} works` : 'a works'} of yours.` : ''}`;
}

const TEXT: Readonly<Record<number, string>> = {
  3: 'It was a little after midnight on the tenth of March, with a hard wind from the northwest. Three hundred airplanes came in low over the east side of Tokyo and drew a ring of fire round it, and then filled in the ring. People went to the canals and the canals boiled. They went to the bridges and the fire went over the bridges. In two and a half hours a hundred thousand people died, more than at any other time in any war. It was the same wards as in 1923. Two nights later it was Nagoya, then Osaka, then Kobe. The first trains ran at dawn. They were full, and nobody in them spoke.',
  4: 'Tokyo was burned again on the thirteenth and the fifteenth of April, on the north side and along the bay to Kawasaki. American troops are on Okinawa. The state has told the railroads to keep a list of what engines are left.',
  5: 'Nagoya castle is gone, with its golden dolphins. On the twenty-fifth of May five hundred airplanes finished the west side of Tokyo, and half of the city is ash. On the twenty-ninth they came to Yokohama in the middle of the morning, and eight thousand are dead there. The Americans have taken Tokyo off their list, because there is nothing left in it to burn.',
  6: 'Osaka and Kobe have been burned to the end, and now it is the turn of the towns. Hamamatsu, Shizuoka, Okayama, Fukuoka and Kagoshima have gone in one night each. At Osaka on the first the people in the trains could not see their hands at ten in the morning. The drivers went on by counting the poles.',
  7: 'They drop leaflets first now, with the names of twelve towns on them, and come to four. The police collect the leaflets. Twenty more towns are gone this month, from Aomori to Uwajima. The army\'s own fighters fly up and down the lines by day and shoot at anything with smoke coming out of it.',
  8: 'Toyama was burned on the first of August, all but a few houses in every hundred, and Hachioji and Mito the same night. On the fifth fighters found a train at the mouth of the Yunohana tunnel and killed more than fifty of the people in it. At a quarter past eight on the morning of the sixth, at Hiroshima, there was one airplane and one bomb. On the ninth there was another at Nagasaki. The dead of the two are put at more than two hundred thousand by the end of the year. At Hiroshima the streetcars were driven by schoolgirls. Three days after, some who could stand had one running again, from Koi to Nishi-Tenma, and did not ask for fares.',
};

/** The raids, by the month. Mutates the state. */
export function raidsMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !inControl(state)) return;
  const now = calendarNow(state);
  if (now === RAID_ASKED && !g.done.includes('raids-asked')) {
    g.done.push('raids-asked');
    if (yours(state).length) {
      controlBook(state).raid = now + OPEN_FOR;
      news.push({ pop: 'raidWarning', kind: 'building', text: 'The Americans have Saipan, and their airplanes will reach Tokyo from it before the winter. Your managers are standing in front of your desk with their caps in their hands. There is money and labor for one thing. The cars can be spread about the country and the machines dug into the hills. Or there can be proper shelters, and somewhere to send the men\'s families. Or the trains can go on running, as the army would like, and the rest be left to the guns.' });
    }
  }
  const b = controlOf(state);
  if (b?.raid !== undefined && now >= b.raid) {
    if (yours(state).length) answerRaids(state, 'run', news);
    delete b.raid;
  }
  if (Math.floor(now / 12) !== YEAR) return;
  const month = (now % 12) + 1;
  const burned = RAIDS[month];
  if (!burned || g.done.includes(`raid-${month}`)) return;
  g.done.push(`raid-${month}`);
  const down = strike(state, burned);
  const kind = b?.ready === 'people' && down && month === 3 ? ' The shelters at your stations were full, and held.' : '';
  news.push({ ...(month === 3 || month === 8 ? { pop: 'raid' as const } : {}), kind: 'event', text: `${TEXT[month]}${down}${kind}` });
}
