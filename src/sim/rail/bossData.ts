import type { RailGameState } from './railGame';

// The bosses. A city machine delivers its members' votes, its wards on
// election day and its judges, for a price by the month. Each man has his
// own nature: some are greedy, some are feared, some sell to the highest
// bidder, and some go to prison, taking their friends' names with them, as
// Tweed did in 1871.

export type BossTrait = 'grasping' | 'genial' | 'feared' | 'careful' | 'reckless' | 'loyal' | 'fickle';

export const BOSS_TRAITS: Record<BossTrait, { label: string; tip: string }> = {
  grasping: { label: 'Grasping', tip: 'Costs half as much again' },
  genial: { label: 'Genial', tip: 'Warms the legislature half as fast again' },
  feared: { label: 'Feared', tip: 'Pushes bills half as hard again' },
  careful: { label: 'Careful', tip: 'Half as likely to fall' },
  reckless: { label: 'Reckless', tip: 'Twice as likely to fall, and take you with him' },
  loyal: { label: 'Loyal', tip: 'Rarely sells out to a rival' },
  fickle: { label: 'Fickle', tip: 'Sells out to a rival twice as readily' },
};

export interface BossSpec {
  name: string;
  /** His machine, in a word or two. */
  machine: string;
  /** The legislature he delivers. */
  body: string;
  from: number;
  to: number;
  /** The year the law caught up with him, if it did. */
  fall?: number;
  traits: BossTrait[];
  /** His price a month, before his nature. */
  price: number;
  /** How far his machine reaches, 0.5 to 1.5. */
  reach: number;
  blurb: string;
}

export const BOSSES: Record<string, BossSpec> = {
  tweed: { name: 'William M. Tweed', machine: 'Tammany Hall', body: 'New York', from: 1858, to: 1871, fall: 1871, traits: ['grasping', 'genial'], price: 6_000, reach: 1.4, blurb: 'Grand Sachem of Tammany. The Ring owns the city, the judges and half the Albany legislature, and bills the county for every chair.' },
  kelly: { name: 'John Kelly', machine: 'Tammany Hall', body: 'New York', from: 1872, to: 1886, traits: ['careful', 'feared'], price: 4_000, reach: 1.1, blurb: '"Honest John", who rebuilt Tammany after Tweed. He keeps clean books and long memories.' },
  conkling: { name: 'Roscoe Conkling', machine: 'the Custom House', body: 'New York', from: 1867, to: 1881, traits: ['loyal', 'feared'], price: 3_500, reach: 1, blurb: 'The Republican lord of New York, who fills the Custom House with his men and the legislature with their friends.' },
  cameron: { name: 'Simon Cameron', machine: 'the Cameron machine', body: 'Pennsylvania', from: 1845, to: 1877, traits: ['careful', 'grasping'], price: 3_500, reach: 1.2, blurb: '"An honest politician is one who, when he is bought, stays bought." He has run Harrisburg for thirty years.' },
  mcmanes: { name: 'James McManes', machine: 'the Gas Ring', body: 'Pennsylvania', from: 1865, to: 1881, traits: ['grasping', 'careful'], price: 2_500, reach: 0.8, blurb: 'Boss of the Philadelphia Gas Trust, whose five thousand employees vote as they are told.' },
  rasin: { name: 'Isaac Freeman Rasin', machine: 'the Baltimore organization', body: 'Maryland', from: 1870, to: 1907, traits: ['careful', 'loyal'], price: 1_500, reach: 1, blurb: 'A quiet man in a back room on Fayette Street who decides who sits in Annapolis.' },
  mclean: { name: 'Washington McLean', machine: 'the Enquirer', body: 'Ohio', from: 1855, to: 1880, traits: ['genial', 'fickle'], price: 2_000, reach: 0.9, blurb: 'Owner of the Cincinnati Enquirer and kingmaker of the Ohio Democrats. He gives the best dinners in Columbus and changes sides between courses.' },
  bright: { name: 'Jesse D. Bright', machine: 'the Bright faction', body: 'Indiana', from: 1840, to: 1862, traits: ['grasping', 'feared'], price: 1_500, reach: 1.1, blurb: 'Boss of the Indiana Democrats and a senator who does not hide his interest in the business before him.' },
  morton: { name: 'Oliver P. Morton', machine: 'the Morton machine', body: 'Indiana', from: 1861, to: 1877, traits: ['feared', 'loyal'], price: 2_000, reach: 1.1, blurb: 'The war governor who ran Indiana without a legislature when he had to, and now runs it with one.' },
  chandler: { name: 'Zachariah Chandler', machine: 'the Detroit machine', body: 'Michigan', from: 1857, to: 1879, traits: ['grasping', 'feared'], price: 1_800, reach: 1, blurb: 'A dry-goods millionaire who owns the Michigan Republicans and votes in the Senate as he pleases.' },
  wentworth: { name: 'John Wentworth', machine: '"Long John"', body: 'Illinois', from: 1850, to: 1866, traits: ['genial', 'loyal'], price: 1_500, reach: 0.9, blurb: 'Six foot six, mayor of Chicago twice and its newspaperman; Springfield listens to him.' },
  mcdonald: { name: 'Mike McDonald', machine: 'the Store', body: 'Illinois', from: 1873, to: 1890, traits: ['reckless', 'genial'], price: 2_000, reach: 1, blurb: 'Gambler and saloon-keeper who runs the Chicago Democrats from the back of his Clark Street store.' },
  blair: { name: 'Frank Blair', machine: 'the Blair family', body: 'Missouri', from: 1857, to: 1875, traits: ['feared', 'fickle'], price: 1_500, reach: 1, blurb: 'General, congressman and senator, of the family that has run Missouri since Jackson.' },
  keyes: { name: 'Elisha Keyes', machine: 'the Madison Regency', body: 'Wisconsin', from: 1860, to: 1885, traits: ['careful', 'loyal'], price: 1_200, reach: 0.9, blurb: 'Postmaster of Madison and boss of the Regency, which names Wisconsin\'s officers and senators.' },
  pomeroy: { name: 'Samuel Pomeroy', machine: 'the Pomeroy men', body: 'Kansas', from: 1861, to: 1873, fall: 1873, traits: ['grasping', 'reckless'], price: 1_200, reach: 1.1, blurb: '"Old Subsidy." The Kansas senator who will vote for any railroad grant, and buys his own seat.' },
  buckley: { name: 'Christopher Buckley', machine: 'the Buckley machine', body: 'California', from: 1875, to: 1891, traits: ['feared', 'careful'], price: 3_000, reach: 1.1, blurb: 'The "Blind Boss" of San Francisco, who knows every man in the room by his step.' },
  coppock: { name: 'Mr. James Coppock', machine: 'the Reform Club', body: 'Parliament', from: 1835, to: 1857, traits: ['careful', 'loyal'], price: 400, reach: 1, blurb: 'Election agent of the Whigs and Radicals, who knows the price of every freeman in every borough.' },
  bonham: { name: 'Mr. Francis Bonham', machine: 'the Carlton Club', body: 'Parliament', from: 1832, to: 1847, traits: ['genial', 'fickle'], price: 450, reach: 1, blurb: 'Peel\'s election manager at the Carlton, who can find a seat for any gentleman with the money.' },
};

export const BOSS_ORDER = Object.keys(BOSSES);

/** What he adds to your candidate's odds in his state's close races. */
export const BOSS_RACE = 0.15;

export const isMine = (state: Pick<RailGameState, 'bosses'>, id: string) => !!state.bosses?.mine[id];

/** Bosses of yours who deliver this legislature. */
export function bossesIn(state: Pick<RailGameState, 'bosses'>, body: string): string[] {
  return Object.keys(state.bosses?.mine ?? {}).filter((id) => BOSSES[id]?.body === body);
}

/** What your bosses add to the odds of your man in a close race there. */
export function bossRaceLift(state: Pick<RailGameState, 'bosses'>, body: string): number {
  return bossesIn(state, body).length ? BOSS_RACE : 0;
}

