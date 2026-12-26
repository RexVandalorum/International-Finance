import type { Entry } from './social';
import { BRITISH_ALONE, BRITISH_WITH } from './socialBritain';

// Your evenings in the sixty years after the Mania. What the Mania's own
// evenings say of Hudson's age is kept to its years, and the clubs, the
// theaters and the men change with the reigns.

/** The last year each of the Mania's evenings could have happened in, for those that date. */
const LAST: [start: string, year: number][] = [
  ['Dined at the Reform', 1850], ['Lost three hundred pounds at Crockford', 0], ['Went down to Brighton', 1890], ['Took the waters at Harrogate', 1849], ['Saw Mr. Macready', 1851],
  ['Read the Times leader', 0], ['Read Mr. Thackeray', 0], ['Had your head read', 1860], ['Went down to Croydon', 0], ['Traveled third class', 1870], ['Found your name', 0],
  ['Heard Mademoiselle Lind', 1849], ['Your cousin, who sits on four', 0], ['A commissary officer', 1860], ['Dined with a member who remembers the Canton', 1860], ['Dined at the club', 1890],
  ['A man you ruined in forty-one', 1865], ['Stood godfather', 1900],
];
const lastYear = (text: string) => LAST.find(([start]) => text.startsWith(start))?.[1];

export const INTEREST_ALONE: Entry[] = [
  ...BRITISH_ALONE.filter((e) => lastYear(e.text) !== 0).map((e) => ({ ...e, ...(lastYear(e.text) ? { to: lastYear(e.text)! } : {}) })),
  { text: 'Was sworn in as a special constable, with half the Stock Exchange, to keep the Chartists out of the City. They stayed at Kennington, and it rained.', from: 1848, to: 1848, months: [4], standing: 0.2 },
  { text: 'Went to the Great Exhibition on a shilling day. Your excursion trains had brought most of the crowd, and it was looking at the locomotives.', from: 1851, to: 1851, months: [6, 7, 8, 9] },
  { text: 'Watched the Duke of Wellington\'s funeral from a window in the Strand that cost you ten guineas.', from: 1852, to: 1852, months: [11], cash: -10 },
  { text: 'Heard Mr. Dickens read the trial from Pickwick at St. Martin\'s Hall. He did all the voices, and you laughed until it hurt.', from: 1858, to: 1870, cash: -2 },
  { text: 'Did not see Westminster this week for the smell of the river. The committees sat behind curtains soaked in lime.', from: 1858, to: 1858, months: [6, 7] },
  { text: 'Read Mr. Darwin\'s book as far as the pigeons. The Bishop at the next table had read it all and was very red.', from: 1859, to: 1861 },
  { text: 'Read The Woman in White at a sitting, and went back to the bookstall at Euston for anything else by the same man.', from: 1860, to: 1865 },
  { text: 'Read Mr. Trollope\'s new novel, about a financier with a railway in Mexico. Everyone at the club knows who it is, and names a different man.', from: 1875, to: 1876 },
  { text: 'Went to Bayreuth prices at Drury Lane to hear Wagner, and slept through the second giant.', from: 1882, to: 1910, cash: -20 },
  { text: 'Laughed at H.M.S. Pinafore at the Opera Comique. The song about the office boy who polished the handle was sung at you for a week.', from: 1878, to: 1880, standing: 0.1 },
  { text: 'Saw Mr. Irving at the Lyceum. He took four minutes to cross the stage and it was the best four minutes in London.', from: 1874, to: 1902, cash: -3 },
  { text: 'Saw the Savoy Theatre lit by electric lamps, twelve hundred of them. The manager broke one on the stage to show that it would not burn.', from: 1881, to: 1882 },
  { text: 'Had the telephone put in at the office. It rang twice, and both times it was the telephone company.', from: 1880, to: 1886, cash: -20 },
  { text: 'Read about the detective in the Strand Magazine all the way to Exeter. He looks up his trains in Bradshaw, and they are always right.', from: 1891, to: 1905 },
  { text: 'Stood in the Mall for the Diamond Jubilee. The Queen is very small and the noise was very large.', from: 1897, to: 1897, months: [6], standing: 0.2 },
  { text: 'Went down on the electric railway to the Bank with your eyes shut. It is quick, and smells of hot brass.', from: 1900, to: 1910 },
  { text: 'Was driven to Brighton in a motor. It broke down at Crawley, and you went on by train.', from: 1897, to: 1908, cash: -5 },
  { text: 'Saw a Frenchman\'s aeroplane in Selfridge\'s, which had flown to Dover. The wings are of cloth. Your traffic manager asked what it could carry.', from: 1909, to: 1909, months: [7, 8] },
  { text: 'Saw Peter Pan with a box full of children, and clapped when told to.', from: 1904, to: 1914, months: [12, 1] },
  { text: 'Your chauffeur has asked for a day off to look at the aeroplanes at Hendon. So have half your clerks.', from: 1911, to: 1914, months: [5, 6, 7, 8] },
  { text: 'Read in the club that the Titanic had gone down. The smoking room was silent until lunch.', from: 1912, to: 1912, months: [4] },
  { text: 'Lost a hundred guineas at whist at the Portland and told no one.', to: 1895, cash: -105 },
  { text: 'Lost a hundred guineas at bridge to a duchess who counted it twice.', from: 1896, cash: -105, standing: 0.2 },
  { text: 'Ate at the Savoy, where the cook is a Frenchman and people one knows dine in public.', from: 1890, cash: -15, standing: 0.2 },
  { text: 'Walked by the Serpentine on Sunday morning and were bowed to by two peers and a receiver.', standing: 0.2 },
  { text: 'Went up Snowdon with a guide and a flask. It was raining at the top.', months: [6, 7, 8, 9] },
  { text: 'Shot grouse in Perthshire with a party of directors, every one of whom had come by the other company\'s line.', from: 1864, months: [8, 9, 10], cash: -200, standing: 0.4 },
  { text: 'Spent an hour at Crewe watching a rail rolled, drilled and stacked before it had stopped smoking.', from: 1864 },
  { text: 'Your partner in Lombard Street gave you sherry and the names of three houses that will not see midsummer.', background: 'financier' },
  { text: 'Sat in the bank parlor while a country gentleman explained why his railway could not fail. You have the drawer he put his bill in.', background: 'financier' },
  { text: 'A shareholder at Leeds stood up to ask whether you had ever been north of Watford. The meeting enjoyed it more than you did.', background: 'financier' },
  { text: 'Dined at the Mansion House. Turtle, three kinds, and a speech about confidence.', background: 'financier', standing: 0.3 },
  { text: 'Walked the works with your old ganger. He can tell clay from blue clay by the sound of the pick.', background: 'contractor' },
  { text: 'Stood the men beef and beer when the headings met under the hill. They met within an inch, and nobody will tell you which side was out.', background: 'contractor', cash: -60 },
  { text: 'The ironmaster who gives you credit came to dinner, and left a list of prices beside his plate.', background: 'contractor' },
  { text: 'A director you built for in forty-six still says you robbed him. He said it to your face at the Midland Hotel, and then asked you to tender.', background: 'contractor', to: 1870 },
  { text: 'Went over the mill with your brother. He asked how the railway was, in the voice he uses for asking after an invalid.', background: 'promoter' },
  { text: 'Took the chair at the Mechanics\' Institute, and gave a lantern and a set of Mr. Macaulay\'s History to the reading room.', background: 'promoter', cash: -40, standing: 0.4 },
  { text: 'The town band met your train. The town clerk made a speech, and forty farmers told you where the station ought to have been.', background: 'promoter', standing: 0.2 },
  { text: 'Went up to London about the bill, and were asked by a member what county Bradford is in.', background: 'promoter' },
];

const keep = (id: string, n: number[]) => ({ call: BRITISH_WITH[id]!.call, entries: BRITISH_WITH[id]!.entries.filter((_, i) => n.includes(i)) });

export const INTEREST_WITH: Record<string, { call: string; entries: Entry[] }> = {
  hudson: { call: 'Mr. Hudson', entries: [
    ...keep('hudson', [0, 2]).entries,
    { text: 'Drove with $ from Albert Gate. Twice he pulled down the blind, and did not say who it was he had seen.' },
  ] },
  russell: keep('russell', [0, 1]),
  chaplin: keep('chaplin', [0, 1]),
  pease: keep('pease', [0, 1]),
  peto: { call: 'Mr. Peto', entries: [
    ...keep('peto', [0, 1]).entries.map((e) => ({ ...e, to: 1852 })),
    { text: 'Shown round Somerleyton by $. There is a hall like a cathedral, a maze, and a village with a green that he built for his people.', from: 1852, to: 1863 },
    { text: 'Heard from $ about the railway he laid from Balaclava to the guns in seven weeks, at cost. The Queen has made him a baronet for it.', from: 1855, to: 1862 },
  ] },
  denison: { call: 'Mr. Denison', entries: [
    { text: 'Dined with $, who talked of nothing but a straight line from London to York, and what he will do to the North Western when he has it.', to: 1853 },
    { text: 'Was shouted at by $ across a dinner table for an hour about the Euston Square Confederacy. He is a very good hater.', from: 1850 },
  ] },
  ellis: { call: 'Mr. Ellis', entries: [
    { text: 'Walked over his farm at Beaumont Leys with $. He knows the price of everything in the field, and the cost of it too.' },
    { text: 'Took tea with $, who said that he had read Mr. Hudson\'s accounts twice, as one reads a tale of wonder.', to: 1852 },
  ] },
  allport: { call: 'Mr. Allport', entries: [
    { text: 'Rode to Carlisle over the fells with $. He got down at every viaduct, and has names for all of them.', from: 1876 },
    { text: 'Dined with $, who had a map between the soup and the fish and three new lines on it before the cheese.' },
  ] },
  huish: { call: 'Captain Huish', entries: [
    { text: 'Called on $ at Euston. He received you standing, consulted a list, and appeared surprised to find you on it.' },
    { text: 'Dined with $. He has drafted an agreement for the sharing of the salt.' },
  ] },
  moon: { call: 'Mr. Moon', entries: [
    { text: 'Called on $ at Euston at nine. He had been there since seven, and asked whether you were unwell.' },
    { text: 'Was told by $ that no train need go faster than forty miles an hour, and that the passenger who says otherwise is in debt.' },
  ] },
  gooch: { call: 'Mr. Gooch', entries: [
    { text: 'Stood on the footplate of the Lord of the Isles with $ at the regulator. Seventy-eight miles an hour down Wootton Bassett bank, and he looked at his watch.', to: 1880 },
    { text: 'Heard $ tell how they found the lost Atlantic cable at the bottom of the sea, two miles down, with a hook.', from: 1866 },
    { text: 'Dined with $, who has sat in the House for years and has never once, he says, been so foolish as to speak.', from: 1870 },
  ] },
  watkin: { call: 'Sir Edward Watkin', entries: [
    { text: 'Went down the shaft of the Channel Tunnel at Shakespeare Cliff with $. There was champagne a mile out under the sea, and electric light to drink it by.', from: 1881, to: 1882 },
    { text: 'Looked at the stump of the tower $ is building at Wembley, which is to be taller than Mr. Eiffel\'s. It has reached the first stage and leans a little.', from: 1893, to: 1901 },
    { text: 'Dined with $. By the coffee he had proposed three amalgamations, two of them with you.' },
  ] },
  forbes: { call: 'Mr. Forbes', entries: [
    { text: 'Was shown his pictures by $, who has four thousand of them and a railway that cannot pay its debentures.', from: 1870 },
    { text: 'Heard $ take a meeting of angry shareholders and send it home laughing, with no dividend.' },
  ] },
  yerkes: { call: 'Mr. Yerkes', entries: [
    { text: 'Drove with $ to Hampstead Heath. He looked at the view of London for a minute and asked where the station was to be.' },
    { text: 'Dined with $ at the Savoy. He told you that the secret of his trade was to buy up old junk, fix it up a little, and unload it on somebody else.' },
  ] },
  speyer: { call: 'Sir Edgar', entries: [
    { text: 'Heard a new piece by Dr. Strauss in the drawing room of $, conducted by Dr. Strauss.' },
    { text: 'Called on $ in Lothbury, who has had a letter from Captain Scott, and four hundred from people who hold Mr. Yerkes\'s notes.', to: 1910 },
  ] },
  laing: { call: 'Mr. Laing', entries: [
    { text: 'Went over the Crystal Palace at Sydenham with $. The Brighton will carry the whole of London to it at a shilling a head.', from: 1854, to: 1870 },
    { text: 'Dined with $, who talked of Zoroaster and the age of the earth, and then of debentures.' },
  ] },
  brassey: { call: 'Mr. Brassey', entries: [
    { text: 'Called on $. A viaduct of his fell down last week, and he rebuilt it at his own cost before the letter came.' },
    { text: 'Traveled with $ and his cashbox. He has works in five countries, a hundred thousand men, and no secretary.' },
  ] },
};
