import { ageNow, hash, presidentTrait, temperText, yearsNow, type Executive, type Post } from './executives';
import { eraOf, inNation } from './era';
import type { OfficerTraitId } from './officerTraits';

// Two to four short lines on a man: where he comes from, and what he is likely
// to do in the post. They take the place of the old one-line sketch. The first
// line is his background; the rest are his conduct, from his temper (on a
// railroad) and from his nature and his age.

/** The kind of company the post is in: a railroad, a works, or a shipping line. */
export type OfficeKind = 'road' | 'works' | 'line';

/** Where a man came from, when one of his traits says so. */
const ORIGIN: Partial<Record<OfficerTraitId, () => string>> = {
  westPoint: () => 'West Point, then the army engineers',
  riseFromRodman: () => 'Started as a rodman on the survey gangs',
  upFromTheRanks: () => 'Came up from the footplate',
  grainTrade: () => 'Was a grain merchant',
  statehouse: () => inNation(eraOf(), 'Sat in the legislature', 'Sat in the Commons', 'Was a government councilor', 'Sat in the prefectural assembly'),
  wallStreet: () => inNation(eraOf(), 'Was a broker on Wall Street', 'Was a broker in the City', 'Was a broker on the Berlin Exchange', 'Was a broker in Kabutocho'),
  bookkeeper: () => 'Has kept books all his life',
  militaryRailroads: () => 'Ran the military railroads in the war',
  greenhorn: () => 'Fresh from college',
  oldHand: () => 'Has seen every panic since he started',
};

/** Backgrounds that only make sense on a railroad. */
const RAIL_ONLY: OfficerTraitId[] = ['westPoint', 'riseFromRodman', 'upFromTheRanks', 'militaryRailroads'];

/** Where a man came from otherwise, by post and kind of company. */
const ORIGINS: Record<OfficeKind, Record<Post, string[]>> = {
  road: {
    president: ['Was a lawyer before he was a railroad man', 'Made his money in dry goods', 'Came up through the freight office', 'Was a banker in a river town'],
    superintendent: ['Came up as a station agent', 'Was a division master on another road', 'Ran a stage line before the railroad came'],
    engineer: ['Learned his trade on the canals', 'Built bridges for another road', 'Trained in the machine shops'],
    treasurer: ['Clerked in a countinghouse', 'Was cashier of a country bank', 'Kept the books of a cotton mill'],
    counsel: ['Read law in a country office', 'Clerked for a judge', 'Defended railroads in the circuit courts'],
  },
  works: {
    president: ['Sold iron and coal on commission', 'Made his money in hardware', 'Was a banker in a mill town'],
    superintendent: ['Ran a mill for another owner', 'Came up as a foreman', 'Was a mine captain'],
    engineer: ['Trained in the machine shops'],
    treasurer: ['Clerked in a countinghouse', 'Kept the books of a cotton mill'],
    counsel: ['Read law in a country office', 'Fought accident claims for the mills'],
  },
  line: {
    president: ['Was a shipping agent on the wharves', 'Made his money in the coasting trade', 'Was a commission merchant'],
    superintendent: ['Was a steamboat captain', 'Came up as a mate', 'Ran a repair yard'],
    engineer: ['Trained in the machine shops'],
    treasurer: ['Clerked for a shipping house', 'Was cashier of a port bank'],
    counsel: ['Practiced admiralty law', 'Fought collision claims for the underwriters'],
  },
};

/** What a man is likely to do, from his nature or his age. */
const LIKELY: Partial<Record<OfficerTraitId, string>> = {
  carefulOfLife: 'Will spend to keep men alive',
  hiresPinkertons: 'Will set detectives among the men',
  stickler: 'Will run everything to the minute',
  honest: 'Will not take a dollar, nor cover for those who do',
  lightFingered: 'Likely to help himself from the till',
  bottle: 'Will slip a little every year',
  ambitious: 'Will grow into the job, and chafe at being overruled',
  loyal: 'Will take being overruled, and keep your secrets',
  thinSkinned: 'Will quit at the first overrule',
  silverTongue: 'Will talk the towns round',
  churchman: 'Will keep his hands clean, and the towns trust him',
  closeFisted: 'Will pinch every penny, and the men will feel it',
  setInWays: 'Will keep things as they are',
  bulldog: 'Will fight every claim',
  failing: 'Will slip a little every year',
  hasHisPrice: 'Will keep quiet if he is cut in',
};

/** What a man is good for, by post, when nothing else is said of him. */
const SKILL_LINE: Record<OfficeKind, Record<Post, string>> = {
  road: { president: 'should win traffic', superintendent: 'should run the trains cheaply', engineer: 'should build and keep the track well', treasurer: 'should borrow cheaply', counsel: 'should win in court' },
  works: { president: 'should sell the output well', superintendent: 'should run the works cheaply', engineer: 'should keep the plant up', treasurer: 'should borrow cheaply', counsel: 'should settle claims cheaply' },
  line: { president: 'should fill the boats', superintendent: 'should run the boats cheaply', engineer: 'should keep the boats up', treasurer: 'should borrow cheaply', counsel: 'should settle claims cheaply' },
};

const skillWord = (s: number) => (s >= 0.8 ? 'First rate' : s >= 0.6 ? 'Able' : s >= 0.45 ? 'Middling' : 'Green');
const stop = (s: string) => s.replace(/\.$/, '');

/**
 * Two to four lines on a man: his background, then what he is likely to do in
 * the post. A hired man's age and years are as they stand this year.
 */
export function officerBullets(e: Executive, kind: OfficeKind = 'road', year?: number): string[] {
  const traits = e.traits ?? [];
  const age = year !== undefined ? ageNow(e, year) : e.age;
  const years = year !== undefined ? yearsNow(e, year) : e.years;
  const exp = traits.filter((t) => kind === 'road' || !RAIL_ONLY.includes(t)).map((t) => ORIGIN[t]).find(Boolean);
  const pool = ORIGINS[kind][e.post];
  const from = exp ? exp() : pool[Math.floor(hash(`${e.name}|origin`) * pool.length)]!;
  const span = years === undefined ? '' : years <= 1 ? ', new to the business' : `, ${years} years in it`;
  const out = [`${age ? `${age}. ` : ''}${from}${span}`];
  if (kind === 'road') {
    const t = stop(temperText(e.post, e.temper));
    if (t) out.push(t);
    if (e.post === 'president' && e.trait) out.push(stop(presidentTrait(e).text));
  }
  for (const t of traits) {
    const line = LIKELY[t];
    if (line && !out.includes(line) && out.length < 4) out.push(line);
  }
  if (out.length < 2) out.push(`${skillWord(e.skill)}, so he ${SKILL_LINE[kind][e.post]}`);
  return out.slice(0, 4);
}

