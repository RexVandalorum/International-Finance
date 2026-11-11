import { hash } from './executives';
import { baronActive } from './rivals';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// How you pass your evenings. Most months something of your private life gets
// into your diary: a rubber of whist with the Commodore, a weekend on Fisk's
// steamboat, a sermon, a horse race. It is for colour, though a night at the
// faro table costs a little and an evening well spent raises you a shade in
// society. Drawn from the seed and the date, so it disturbs no other chance.

/** Chance in a month that something worth writing down happens. */
export const DIARY_CHANCE = 0.6;

interface Entry {
  text: string;
  /** Months it can happen in; any when missing. */
  months?: number[];
  /** Needs this possession. */
  needs?: string;
  /** Needs a wife, or needs you to have none. */
  married?: boolean;
  cash?: number;
  standing?: number;
}

/** What each baron is like of an evening. `$` is his name as his friends say it. */
const WITH: Record<string, { call: string; entries: Entry[] }> = {
  vanderbilt: { call: 'the Commodore', entries: [
    { text: 'Spent an evening playing whist with $. He plays for five dollars a point and does not like to lose.', cash: -150 },
    { text: 'Raced your trotters against $ up Harlem Lane. He would not be passed.', needs: 'trotters', standing: 0.3 },
    { text: 'Called on $ at Washington Place. He received you in his stocking feet and talked of nothing but steam.' },
  ] },
  fisk: { call: 'James Fisk', entries: [
    { text: 'Spent a weekend carousing with $. You remember the champagne and the brass band, and not much after.', cash: -600, standing: -0.4 },
    { text: 'Sat in $\'s box at the Grand Opera House with Miss Mansfield and half the Erie board.', standing: -0.2 },
    { text: 'Went up the Sound on $\'s steamer Providence. He wore his admiral\'s uniform to supper.' },
  ] },
  drew: { call: 'Uncle Daniel Drew', entries: [
    { text: 'Sat through a camp meeting beside $, who wept at the hymns and asked afterward what you thought of Erie.' },
    { text: 'Took supper with $. He ate with his knife and told you, in confidence, exactly the wrong thing to buy.' },
  ] },
  gould: { call: 'Jay Gould', entries: [
    { text: 'Called on $ and was shown his orchids. He said almost nothing, and you left sure you had told him too much.' },
    { text: 'Dined with $ and his family. He drank water, went to his library at nine, and was at his desk before you were up.' },
  ] },
  garrett: { call: 'John W. Garrett', entries: [
    { text: 'Stayed at Montebello with $. Terrapin, Madeira, and a long account of what the Pennsylvania has done to Baltimore.', standing: 0.3 },
  ] },
  thomson: { call: 'J. Edgar Thomson', entries: [
    { text: 'Spent an hour with $ in Philadelphia. He answered three questions in as many words and went back to his profiles.' },
  ] },
  scott: { call: 'Colonel Tom Scott', entries: [
    { text: 'Dined with $, who knew every man in the room and what each of them wanted from Harrisburg.', standing: 0.2 },
  ] },
  richmond: { call: 'Dean Richmond', entries: [
    { text: 'Passed an evening with $ at Batavia. Nobody can read his handwriting, and nobody in Albany moves without it.' },
  ] },
  lockwood: { call: 'LeGrand Lockwood', entries: [
    { text: 'Was shown over $\'s new mansion at Norwalk: marble from Italy, gaslight in every room, and a mortgage to match.', standing: 0.2 },
  ] },
  forbes: { call: 'John Murray Forbes', entries: [
    { text: 'Sailed to Naushon with $. Plain living, a deer hunt, and the soundest talk on railroad bonds you have heard.', standing: 0.4 },
  ] },
  'wh-vanderbilt': { call: 'William H. Vanderbilt', entries: [
    { text: 'Watched $ drive Maud S. on the Fleetwood track. He cares more for the mare than for the Central.' },
  ] },
};

const ALONE: Entry[] = [
  { text: 'Dined at Delmonico\'s with three bank presidents. The canvasback was excellent and the gossip was better.', cash: -120, standing: 0.2 },
  { text: 'Lost four hundred dollars at John Morrissey\'s faro bank and told no one.', cash: -400 },
  { text: 'Won six hundred dollars on a trotter at the Union Course.', cash: 600 },
  { text: 'Took the waters at Saratoga and sat on the piazza of the United States Hotel, where half of Wall Street does its business in August.', months: [7, 8], cash: -500, standing: 0.4 },
  { text: 'Spent a fortnight at Long Branch. Sea bathing in the morning, and stock tips at the hotel bar all afternoon.', months: [7, 8], cash: -300 },
  { text: 'Went sleighing in the Central Park. The whole town was out, and three runaways.', months: [12, 1, 2] },
  { text: 'Made forty New Year\'s calls in an afternoon and drank punch at every one.', months: [1], standing: 0.3 },
  { text: 'Sat for your portrait. The painter has made you look honest.', cash: -800, standing: 0.3 },
  { text: 'Heard Mr. Beecher preach at Plymouth Church. He was against avarice. The pew rent is four hundred a year.', standing: 0.2 },
  { text: 'Saw Edwin Booth play Hamlet at the Winter Garden.' },
  { text: 'Read the Herald\'s account of your character over breakfast and threw it in the fire.' },
  { text: 'Had your head read by a phrenologist, who found the organ of acquisitiveness very large.', cash: -10 },
  { text: 'Spent a week in bed with a quinsy. The doctor prescribed brandy and no telegrams.' },
  { text: 'Went up in the new elevator at the Equitable Building and came down by the stairs.', months: [5, 6, 9, 10] },
  { text: 'Stood godfather to a partner\'s son and gave the child a hundred shares, which is how these things are done.', cash: -1000, standing: 0.3 },
  { text: 'Cruised to Newport in the yacht and anchored off the Ocean House for the regatta.', needs: 'yacht', months: [6, 7, 8], standing: 0.5 },
  { text: 'Took the private car to Chicago with a cook, a stenographer and two directors, and did a month\'s business on the way.', needs: 'railcar' },
  { text: 'Gave a ball for four hundred. The florist\'s bill alone would build a mile of track.', needs: 'mansion', months: [12, 1, 2], cash: -3000, standing: 0.8 },
  { text: 'Heard Faust from your own box at the Academy of Music, and was seen there, which is the point of a box.', needs: 'opera', months: [10, 11, 12, 1, 2, 3], standing: 0.3 },
  { text: 'Bought a Meissonier from a Paris dealer who swears there are only two like it.', needs: 'art', cash: -2000, standing: 0.3 },
  { text: 'Your wife gave a dinner for twenty-four. You were told who sat beside you and what not to say to her.', married: true, standing: 0.3 },
  { text: 'Took the family to church, and then to drive in the Park, in that order, as your wife requires.', married: true },
  { text: 'Dined at the club, played billiards until two, and was let in by the night porter.', married: false, cash: -60 },
];

const fits = (e: Entry, state: RailGameState) =>
  (!e.months || e.months.includes(state.month))
  && (!e.needs || !!state.personal?.owned[e.needs as keyof NonNullable<RailGameState['personal']>['owned']])
  && (e.married === undefined || e.married === !!state.personal?.spouse);

/** The month's entry in your diary, if there is one. Mutates the state. */
export function socialMonth(state: RailGameState, news: RailNews[]): void {
  const p = state.personal;
  if (!p || state.finished) return;
  const luck = (what: string) => hash(`${state.seed}|diary|${state.year}|${state.month}|${what}`);
  if (luck('any') >= DIARY_CHANCE) return;
  const { scenario } = worldOf(state);
  // Nothing you have written down in the last two years comes round again.
  const lately = new Set(state.archive.slice(0, 24).flatMap((a) => a.items).filter((n) => n.kind === 'personal').map((n) => n.text));
  const fresh = (e: Entry) => fits(e, state) && !lately.has(e.text);
  const pool: Entry[] = [];
  // A third of the time it is an evening with one of the other barons.
  if (luck('who') < 0.34) {
    const others = scenario.barons.filter((b) => baronActive(state, b) && WITH[b.id]);
    const b = others[Math.floor(luck('baron') * others.length)];
    if (b) pool.push(...WITH[b.id]!.entries.map((e) => ({ ...e, text: e.text.replaceAll('$', WITH[b.id]!.call) })).filter(fresh));
  }
  if (!pool.length) pool.push(...ALONE.filter(fresh));
  const e = pool[Math.floor(luck('which') * pool.length)];
  if (!e) return;
  if (e.cash) state.cash += e.cash < 0 ? -Math.min(-e.cash, Math.max(0, state.cash)) : e.cash;
  if (e.standing) p.standing = Math.max(0, Math.min(100, p.standing + e.standing));
  news.push({ kind: 'personal', text: e.text });
}
