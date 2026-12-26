// What the companies agreed among themselves, and when: the rings and pools
// that shared out the traffic, and the running powers by which one company's
// trains went over another's rails. Dates follow the agreements as they were
// signed or as the trains began. Members are the companies of the map that
// had a part in each, and the way they divided the money is left to what each
// was carrying, for the real percentages ran to schedules of many pages.

type Month = readonly [year: number, month: number];

/** A treaty of history: who signed, for how long, and what was said of it. */
export interface DatedTreaty {
  key: string;
  name: string;
  at: Month;
  until: Month;
  members: readonly string[];
  /** The company it was made against, whose through traffic the members would not take. */
  shut?: string;
  text: string;
  endText?: string;
  /** Members that go to war with one another when it ends. */
  war?: readonly string[];
}

export const BRITISH_TREATIES: readonly DatedTreaty[] = [
  {
    key: 'euston', name: 'the Euston Square Confederacy', at: [1850, 6], until: [1857, 7], shut: 'great-northern',
    members: ['london-north-western', 'midland', 'lancashire-yorkshire', 'manchester-sheffield', 'edinburgh-glasgow'],
    text: 'The Great Northern will open to London this summer, and Captain Huish of the North Western has asked the Midland, the Lancashire and Yorkshire, the Sheffield and the Edinburgh and Glasgow to Euston Square. They will divide their traffic among themselves and give none of it to Mr. Denison. They have agreed not to say so.',
    endText: 'The Sheffield has walked out of Euston Square and gone over to the Great Northern. Captain Huish\'s letters to its manager are in the newspapers, and his confederacy is over.',
  },
  {
    key: 'octuple', name: 'the Octuple Agreement', at: [1851, 1], until: [1855, 12],
    members: ['london-north-western', 'great-northern', 'midland', 'york-newcastle-berwick', 'york-north-midland', 'north-british', 'lancaster-carlisle', 'caledonian'],
    text: 'Eight companies have agreed how to divide the traffic between London, Yorkshire and Scotland for five years. Mr. Gladstone will settle what each is to have. It is called the Octuple Agreement, and every one of the eight believes that it has been cheated.',
    endText: 'The Octuple Agreement has run out, and nobody could agree on another. The fares are coming down.',
    war: ['london-north-western', 'great-northern', 'midland'],
  },
  {
    key: 'scotch', name: 'the English and Scotch Agreement', at: [1856, 6], until: [1869, 2],
    members: ['great-northern', 'york-newcastle-berwick', 'north-british', 'london-north-western', 'lancaster-carlisle', 'caledonian'],
    text: 'For some months it has cost less to go to Edinburgh than to stay at home, and no company has had a dividend out of it. The managers on the two roads to Scotland have put every penny of that traffic into one purse, to be shared by a clerk.',
    endText: 'The English and Scotch Agreement is given up. For thirteen years the two roads to Scotland have shared a purse, and each side now thinks it would do better with its own.',
  },
  {
    key: 'award', name: 'Mr. Gladstone\'s Award', at: [1857, 8], until: [1870, 12],
    members: ['great-northern', 'london-north-western', 'midland', 'manchester-sheffield'],
    text: 'Mr. Gladstone has sat as arbitrator again, and has divided the traffic of London with Yorkshire, Sheffield and the towns between for the next fourteen years. The companies are bound by it. The Great Northern is the only one that smiled.',
    endText: 'Mr. Gladstone\'s Award has run its fourteen years. He has the country to manage now, and nobody has asked him for another.',
  },
  {
    key: 'portsmouth', name: 'the Portsmouth Agreement', at: [1859, 8], until: [1914, 8],
    members: ['south-western', 'london-brighton'],
    text: 'The battle of Havant is over. For eight months the South Western and the Brighton have pulled up one another\'s points and carried people to Portsmouth for less than the coal. They will put the Portsmouth money together from now on and divide it.',
  },
  {
    key: 'continental', name: 'the Continental Agreement', at: [1863, 9], until: [1898, 12],
    members: ['south-eastern', 'london-chatham'],
    text: 'The South Eastern and the Chatham each have a line to the Channel, and there is one Channel. They have agreed to divide what they take for Dover and Folkestone by a scale. The lawyers have read it, and expect to be busy.',
  },
  {
    key: 'north-west', name: 'the North Western and Midland Agreement', at: [1908, 7], until: [1914, 8],
    members: ['london-north-western', 'midland', 'lancashire-yorkshire'],
    text: 'The North Western and the Midland, which have disagreed since 1846, are to pool what they compete for, and the Lancashire and Yorkshire is coming in. No two trains need leave for the same town at the same minute again.',
  },
];

/** Running powers of history: whose trains, over whose rails, between which towns. */
export interface DatedPower {
  road: string;
  over: string;
  from: string;
  to: string;
  at: Month;
  until?: Month;
  /** The part of the takings over those rails that goes to the owner. */
  toll: number;
  /** And at least this much a year. The Midland paid £20,000, when the companies' earnings were about an eighth of what they are in the game. */
  least?: number;
  text?: string;
}

export const BRITISH_POWERS: readonly DatedPower[] = [
  { road: 'great-northern', over: 'york-north-midland', from: 'doncaster', to: 'york', at: [1850, 9], toll: 0.55, text: 'Great Northern trains run to York over the York and North Midland. It was to have had a line of its own, and has saved itself a million by borrowing one.' },
  { road: 'birkenhead-lancashire', over: 'london-north-western', from: 'warrington', to: 'manchester', at: [1851, 1], toll: 0.6 },
  { road: 'great-northern', over: 'manchester-sheffield', from: 'lincoln', to: 'manchester', at: [1857, 8], toll: 0.5, text: 'The Great Northern and the Sheffield are friends, and are to be so for fifty years. King\'s Cross to Manchester takes five hours and twenty minutes, by the longer road and in the shorter time.' },
  { road: 'midland', over: 'great-northern', from: 'hitchin', to: 'london', at: [1858, 2], until: [1868, 7], toll: 0.5, least: 160_000, text: 'The Midland is in London. Its trains run over the Great Northern from Hitchin to King\'s Cross, for half of what they earn and a round sum besides. They are to wait whenever a Great Northern train wants the line.' },
  { road: 'york-newcastle-berwick', over: 'north-british', from: 'berwick', to: 'edinburgh', at: [1862, 7], toll: 0.5, text: 'The North British wanted to reach Newcastle, and has had to pay for it. The North Eastern may run its own engines through from Berwick to Edinburgh.' },
  { road: 'london-north-western', over: 'shrewsbury-hereford', from: 'shrewsbury', to: 'hereford', at: [1862, 7], toll: 0.5 },
  { road: 'north-british', over: 'caledonian', from: 'montrose', to: 'aberdeen', at: [1881, 5], toll: 0.5, text: 'The North British has a line to Kinnaber now, and running powers over the Caledonian from there to Aberdeen. There is one signalman at the junction, and it is a Caledonian box.' },
  { road: 'eastern-counties', over: 'great-northern', from: 'lincoln', to: 'doncaster', at: [1882, 8], toll: 0.45, text: 'After thirty years of asking, the Great Eastern has a way to the Yorkshire coal. It will share the Great Northern\'s line through Lincoln to Doncaster.' },
];

/**
 * When the companies that stood out of the Clearing House came in. The Great
 * Western and the lines south of London had not joined by 1850. The years are
 * approximate. Everyone else is in it from the start, or from its first January.
 */
export const CLEARING_LATE: Readonly<Record<string, number>> = {
  'south-eastern': 1853, 'great-western': 1857, 'south-wales': 1857, 'bristol-exeter': 1858, 'south-devon': 1859, cornwall: 1859, 'west-cornwall': 1859, 'north-devon': 1863,
  'south-western': 1860, 'london-brighton': 1861, 'london-chatham': 1862, 'taff-vale': 1858, 'highland': 1865, 'great-north-scotland': 1862,
};
