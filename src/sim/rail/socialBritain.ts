import type { Entry } from './social';

// Your evenings in the London of the Mania, and the barons of the British
// lines as their friends found them. `$` is his name as his friends say it.

export const BRITISH_WITH: Record<string, { call: string; entries: Entry[] }> = {
  hudson: { call: 'Mr. Hudson', entries: [
    { text: 'Dined with $ at Albert Gate. Forty at table, three dukes among them, and the host told them all what to buy.', standing: 0.4 },
    { text: 'Went to York for the races with $, who is Lord Mayor again and was cheered all the way from the station.', months: [8, 9] },
    { text: 'Drank port with $ until one. He asked what you held and told you, in confidence, what the Midland would pay next half.' },
    { text: 'Heard $ address his shareholders at York. He told them nothing at all, and they voted him a testimonial of sixteen thousand pounds.' },
  ] },
  glyn: { call: 'Mr. Glyn', entries: [
    { text: 'Called on $ at the bank in Lombard Street. He talked of treaties between the companies and not at all of money, which is how bankers talk of money.' },
    { text: 'Dined with $ and the Euston Square board. The talk was of the Grand Junction, in lowered voices.', standing: 0.3 },
  ] },
  moss: { call: 'Mr. Moss', entries: [
    { text: 'Dined with $ at Liverpool. The Liverpool party do not care for London men, and told you so with every course.' },
    { text: 'Spent an afternoon with $ on the Exchange flags at Liverpool, watching the cotton brokers. He counted every bale.' },
  ] },
  russell: { call: 'Mr. Russell', entries: [
    { text: 'Rode the footplate of a Great Western express with $ and Mr. Brunel at sixty miles an hour. You held your hat on with both hands.' },
    { text: 'Dined with $, who spoke for an hour on the seven-foot gauge and would hear nothing on the other side.' },
  ] },
  chaplin: { call: 'Mr. Chaplin', entries: [
    { text: 'Called on $ at the Swan with Two Necks, his old coaching yard. He keeps a dozen horses there still, for old times\' sake.' },
    { text: 'Dined with $, who told you the coaching trade died in a single year, and the canals will go the same way.' },
  ] },
  pease: { call: 'Mr. Pease', entries: [
    { text: 'Took tea with $ at Darlington. No wine, no cards, and the soundest talk on coal you have ever heard.', standing: 0.3 },
    { text: 'Sat through a Friends\' meeting beside $. Nobody spoke for an hour, and you left feeling you had been examined.' },
  ] },
  peto: { call: 'Mr. Peto', entries: [
    { text: 'Went over the works at the new Palace of Westminster with $. Three thousand men, and he knows the names of half of them.' },
    { text: 'Shown round Somerleyton by $, who has just bought it and means to rebuild it from the cellars up.' },
  ] },
  denison: { call: 'Mr. Denison', entries: [
    { text: 'Dined with $, who talked of nothing but a straight line from London to York and what he will do to Mr. Hudson when he has it.' },
  ] },
};

export const BRITISH_ALONE: Entry[] = [
  { text: 'Dined at the Reform with three directors and a parliamentary agent. M. Soyer sent up the cutlets himself, and the agent sent up his bill.', cash: -30, standing: 0.2 },
  { text: 'Lost three hundred pounds at Crockford\'s and told no one.', cash: -300 },
  { text: 'Won two hundred pounds on the Derby.', months: [5, 6], cash: 200 },
  { text: 'Went down to Brighton by the express on a Saturday and found half the Stock Exchange on the Chain Pier.', months: [6, 7, 8, 9] },
  { text: 'Took the waters at Harrogate and sat in the Pump Room with a Yorkshire director who told you everything Mr. Hudson had told him.', months: [8, 9], cash: -150, standing: 0.3 },
  { text: 'Went to Ascot for the Gold Cup and was seen in the right enclosure.', months: [6], cash: -100, standing: 0.4 },
  { text: 'Skated on the Serpentine. The whole town was out, and a duke went through the ice.', months: [12, 1, 2] },
  { text: 'Sat for your portrait to a Royal Academician. He has made you look like a country gentleman.', cash: -300, standing: 0.3 },
  { text: 'Heard the Bishop of London preach against speculation. The congregation looked at its boots.', standing: 0.2 },
  { text: 'Saw Mr. Macready play Macbeth at the Haymarket.' },
  { text: 'Read the Times leader on the railway mania over breakfast and threw it in the fire.' },
  { text: 'Read Mr. Thackeray in Punch, where Jeames the footman has made thirty thousand pounds in scrip and means to marry a lady.' },
  { text: 'Had your head read by a phrenologist, who found the organ of acquisitiveness very large.', cash: -1 },
  { text: 'Spent a week in bed with the influenza. The doctor prescribed port and no letters from the City.' },
  { text: 'Went down to Croydon to see the atmospheric railway. The engines pump, the pipe hisses, and the rats eat the leather flaps.', months: [5, 6, 7, 8, 9] },
  { text: 'Traveled third class on a Parliamentary train to see what it was like. It was like a cattle truck with a roof.' },
  { text: 'Found your name on the provisional committee of a line to somewhere in Wales. You did not put it there, but the scrip came all the same.', cash: 100 },
  { text: 'Stood godfather to a director\'s son and gave the child fifty shares, which is how these things are done.', cash: -500, standing: 0.3 },
  { text: 'Cruised to Cowes in the yacht for the Squadron\'s regatta, and dined aboard with a peer who wants a seat on your board.', needs: 'yacht', months: [7, 8], standing: 0.5 },
  { text: 'Took your saloon carriage north with a cook, a secretary and two directors, and did a month\'s business on the way.', needs: 'railcar' },
  { text: 'Gave a ball in the Season for four hundred. The Duke came, stayed twenty minutes, and the Morning Post has it.', needs: 'mansion', months: [5, 6, 7], cash: -1000, standing: 0.8 },
  { text: 'Heard Mademoiselle Lind from your own box at Her Majesty\'s, and were seen there, which is the point of a box.', needs: 'opera', months: [4, 5, 6, 7], standing: 0.3 },
  { text: 'Bought a Claude from a dealer in Bond Street who swears it came from a Roman prince.', needs: 'art', cash: -800, standing: 0.3 },
  { text: 'Hunted with the Quorn, and were in at the death.', needs: 'trotters', months: [11, 12, 1, 2], standing: 0.3 },
  { text: 'Your wife gave a dinner for twenty-four in the Season. You were told who sat beside you and what not to say to her.', married: true, months: [4, 5, 6, 7], standing: 0.3 },
  { text: 'Took the family to church, and then to walk in the Park, in that order, as your wife requires.', married: true },
  { text: 'Dined at the club, played whist until two, and walked home under the gas lamps.', married: false, cash: -15 },
  { text: 'Took tea with your mother, who asked after your health, your prospects, and what exactly scrip is.', background: 'heir' },
  { text: 'Your cousin, who sits on four provisional committees and understands none of them, gave you his views on the broad gauge over luncheon.', background: 'heir' },
  { text: 'Spent a morning with the family solicitor over the settlement. He has served three generations and approves of none of them.', background: 'heir' },
  { text: 'Spent August at the old place in Northamptonshire, where nobody mentions trade.', background: 'heir', months: [8], standing: 0.4 },
  { text: 'Dined with the four backers at the Athenaeum. Each took you aside afterward to ask what the others had said.', background: 'consortium', backed: true },
  { text: 'One of the backers called at the office unannounced and asked to see the books. You showed him the tidy ones.', background: 'consortium', backed: true },
  { text: 'Wrote the quarterly letter to the syndicate. Four pages, of which the last line is the only one they will read.', background: 'consortium', backed: true },
  { text: 'Called on your old employer in Lothbury. He still has your stool, and a new boy on it.', background: 'clerk' },
  { text: 'The banker who first trusted you stood you a chop at Simpson\'s and told you what Lombard Street is saying.', background: 'clerk', standing: 0.2 },
  { text: 'Passed your old rival from the counting-house in Cornhill. He is still at a hundred a year, and looked at your coat.', background: 'clerk' },
  { text: 'Went over a line\'s goods accounts page by page on a Sunday, for pleasure, and found the leak before supper.', background: 'clerk' },
  { text: 'Wrote the fortnightly letter to Paris by the Boulogne packet. They want sound debentures, and news of anything that is not.', background: 'foreign', backed: true },
  { text: 'Dined with the London partner of the Paris house. He admires English railways and would not lend one of them a franc unsecured.', background: 'foreign', backed: true },
  { text: 'A director from Paris is over to see the property. You showed him the best forty miles from a first-class carriage.', background: 'foreign', backed: true, cash: -150 },
  { text: 'A commissary officer you knew in China called at the office. He wanted nothing, he said, and stayed an hour.', background: 'profiteer' },
  { text: 'Dined with a member who remembers the Canton contracts fondly, having had a share in them.', background: 'profiteer', cash: -50 },
  { text: 'Punch has drawn you again, as a vulture in a top hat perched on a commissariat waggon.', background: 'profiteer' },
  { text: 'Spent an evening in the alley behind the Stock Exchange for old times\' sake. The noise is the same, and the faces are new.', background: 'speculator' },
  { text: 'A man you ruined in forty-one cut you dead in Cornhill. His broker bowed.', background: 'speculator' },
  { text: 'Your broker stood you a dozen oysters at Pimm\'s and told you who is short of what.', background: 'speculator' },
];
