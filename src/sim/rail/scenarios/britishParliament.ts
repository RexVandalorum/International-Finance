// The House of Commons at each general election from 1847, by the usual
// counts, and the members for each country as shares of the whole. The
// Liberal Unionists sit as themselves from 1886, beside the Conservatives.

const UL = 'UL';

export const INTEREST_PARLIAMENT: Record<string, string> = {
  Parliament: '1832 W441 T175 RP42; 1841.5 T367 W271 RP20; 1847.6 T236 PL89 W295 RP36; 1852.5 T290 PL40 W284 RP40; 1857.3 L377 T264 RP13; 1859.35 L356 T298; 1865.5 L369 T289; 1868.9 L387 T271; '
    + `1874.1 T350 L242 RP60; 1880.3 L352 T237 RP63; 1885.95 L319 T247 RP86 X18; 1886.5 T316 L192 RP85 ${UL}77; 1892.5 T268 L272 RP81 ${UL}46 LB3; 1895.6 T340 L177 RP82 ${UL}71; 1900.8 T335 L184 RP82 ${UL}67 LB2; `
    + `1906.1 L397 T131 RP83 ${UL}25 LB30 X4; 1910.1 L274 T240 RP82 ${UL}32 LB40 X2; 1910.95 L272 T235 RP84 ${UL}36 LB42 X1`,
  England: '1832 W65 T30 RP5; 1841.5 T59 W41; 1847.6 T38 PL14 W48; 1852.5 T47 PL6 W47; 1857.3 L55 T45; 1859.35 L52 T48; 1865.5 L53 T47; 1868.9 L54 T46; 1874.1 T62 L38; 1880.3 L56 T44; 1885.95 L53 T47; '
    + `1886.5 T61 L27 ${UL}12; 1892.5 T51 L42 ${UL}6 LB1; 1895.6 T64 L25 ${UL}11; 1900.8 T63 L27 ${UL}10; 1906.1 L67 T24 ${UL}3 LB6; 1910.1 T46 ${UL}5 L41 LB8; 1910.95 T45 ${UL}6 L41 LB8`,
  Wales: `1832 W60 T40; 1841.5 T62 W38; 1847.6 T60 W40; 1857.3 L53 T47; 1868.9 L70 T30; 1874.1 L60 T40; 1880.3 L87 T13; 1886.5 L80 T17 ${UL}3; 1892.5 L91 T9; 1895.6 L74 T26; 1900.8 L82 T15 LB3; 1906.1 L94 LB6; 1910.1 L79 LB15 T6`,
  Scotland: `1832 W80 T20; 1841.5 W58 T42; 1847.6 W63 T37; 1857.3 L74 T26; 1868.9 L88 T12; 1874.1 L68 T32; 1880.3 L88 T12; 1886.5 L60 T17 ${UL}23; 1892.5 L70 T14 ${UL}16; 1895.6 L54 T26 ${UL}20; 1900.8 L48 T29 ${UL}23; 1906.1 L82 T10 ${UL}5 LB3; 1910.1 L82 T10 ${UL}5 LB3`,
};

/** What was said of each general election the day after. */
export const ELECTION_NOTES: Record<string, string> = {
  '1852-7': 'Lord Derby asked the country whether it wanted dear bread again, and it has not given him a clear answer. Peel\'s old followers hold the balance and enjoy it.',
  '1857-4': 'Lord Palmerston went to the country over a war in China. Mr. Cobden and Mr. Bright, who were against it, have lost their seats.',
  '1859-5': 'Lord Derby has gained some seats and not enough of them. The Whigs, the Radicals and the last Peelites are to meet at Willis\'s Rooms and call themselves one party.',
  '1865-7': 'Lord Palmerston has won again, at eighty. More railway directors have been returned than ever before, and few of them spent the winter without a bill.',
  '1868-11': 'The working householder has voted for the first time, and has voted for Mr. Gladstone. Mr. Disraeli went to the Queen without waiting for Parliament to meet.',
  '1874-2': 'Mr. Gladstone dissolved without telling his friends, and Mr. Disraeli has a majority. Men voted in secret this time, behind a curtain, and it was so quiet that many thought it had been put off.',
  '1880-4': 'Mr. Gladstone made his speeches from railway carriages all the way to Midlothian, and has come back with a majority of his own. Lord Beaconsfield is resting.',
  '1885-12': 'Farm laborers have the vote. Mr. Parnell has eighty-six members, which is exactly the difference between the two parties, and both have begun to think well of him.',
  '1886-7': 'Mr. Gladstone\'s bill for Ireland has broken his party in two. Lord Hartington and Mr. Chamberlain take the Liberal Unionists across to sit beside Lord Salisbury.',
  '1892-7': 'Mr. Gladstone is in for the fourth time, at eighty-two, with a majority that is all Irish. A miner named Keir Hardie comes to the House for West Ham in a cloth cap.',
  '1895-8': 'The Liberals are swept away. Lord Salisbury and the Liberal Unionists have a majority of a hundred and fifty-two, and mean to do very little with it.',
  '1900-10': 'The Khaki election. Lord Salisbury has kept his majority on the strength of the news from Pretoria. Two members of a new Labor committee are in, and nobody has asked them anything.',
  '1906-2': 'Nothing like it has been seen since 1832. The Liberals have a majority over everybody, Mr. Balfour has lost his own seat, and there are thirty Labor men in the House. A good many railway directors are at home.',
  '1910-2': 'The Lords threw out Mr. Lloyd George\'s budget, and the country has returned the two parties equal. Mr. Asquith goes on, with the Irish and the Labor men to keep him there.',
  '1910-12': 'The second election in a year has changed almost nothing, at a great deal of expense.',
};

/**
 * Railway directors in the Commons. The counts are Geoffrey Alderman's: 86 in
 * 1847, between 106 and 132 to 1879, 78 to 108 in the eighties, 65 to 79 in
 * the nineties and 34 to 50 after 1900. The years between are drawn straight.
 */
export const DIRECTORS_SITTING: readonly (readonly [year: number, members: number])[] = [
  [1847, 86], [1857, 100], [1865, 125], [1868, 118], [1874, 132], [1880, 108], [1886, 88], [1892, 76], [1895, 74], [1900, 50], [1906, 38], [1914, 34],
];

/** Men who stand for the companies and against them. */
export const MEMBER_NAMES = [
  'Sir Harcourt Lyle', 'Mr. Josiah Tench', 'Colonel Wyndham Prior', 'Mr. Ambrose Kettle', 'Sir Digby Marchmont', 'Mr. Enoch Arkle', 'Mr. Thomas Garside', 'Captain Aubrey Thorne',
  'Mr. Septimus Hale', 'Sir Matthew Orrell', 'Mr. William Crabtree', 'Mr. Lionel Fazakerley', 'Sir Roderick Blane', 'Mr. Evan Prosser', 'Mr. James Outhwaite', 'The Hon. Percy Vane',
  'Mr. Abel Hornsby', 'Mr. Robert Kinloch', 'Sir Walter Tresham', 'Mr. Giles Pomfret',
];
