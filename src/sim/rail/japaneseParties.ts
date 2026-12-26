import { JAPAN, isJapan, onEra } from './era';
import { CABINET, DIET } from './japanesePolitics';
import { addParties, registerPartyRecord, type PartySpec } from './parties';
import { japan } from './worldMaps/japan';

// The prefectural assemblies, elected by men with land from 1879, and the
// Diet of 1890. The parties are the ones the members founded, broke up and
// founded again.
const JAPANESE_PARTIES: Record<string, PartySpec> = {
  jGV: { name: 'The government', plural: 'governor\'s men', color: '#6b6f7d', rail: 0.15, aid: 0.1, reg: 0.1, corp: 0, tip: 'Officials sent from Tokyo, most of them from Satsuma and Choshu, and the members who vote as they are asked' },
  jLD: { name: 'Landowner', plural: 'Landowners', color: '#8a7a4a', rail: 0.15, aid: 0.2, reg: 0.1, corp: 0, tip: 'Men of the villages who belong to no party. They want a low land tax, and a station' },
  jJI: { name: 'Liberal', plural: 'Liberals', color: '#c05a2b', rail: 0.2, aid: 0.3, reg: 0.15, corp: 0, tip: 'The Jiyuto of Itagaki Taisuke, for the rights of the people and a lower land tax. The old samurai of Tosa and the farmers of the silk country' },
  jKA: { name: 'Progressive', plural: 'Progressives', color: '#3f7d57', rail: 0.3, aid: 0.1, reg: 0.1, corp: 0.25, tip: 'The Kaishinto of Okuma Shigenobu, which changes its name to Shimpoto and Kensei Honto and goes on wanting an English constitution. Merchants, editors and Keio men, and Mitsubishi pays for the lamps. From 1910 what is left of it is the Kokuminto of Inukai Tsuyoshi' },
  jTA: { name: 'Taiseikai', plural: 'Taiseikai members', color: '#2f3f5f', rail: 0.25, aid: 0.2, reg: 0, corp: 0.1, tip: 'Men who say they belong to no party and vote with the ministers' },
  jCH: { name: 'Central Club', plural: 'Central Club members', color: '#4a6fa5', rail: 0.3, aid: 0.2, reg: 0, corp: 0.1, tip: 'The government\'s friends in the Diet of 1892, whose election it did a good deal to help them win. The name was good enough to be used again in 1910' },
  jKJ: { name: 'National Liberal', plural: 'National Liberals', color: '#d9a514', rail: 0.2, aid: 0.2, reg: 0.1, corp: 0.1, tip: 'Liberals who care more for the nation abroad than for the vote at home' },
  jKK: { name: 'National Unionist', plural: 'National Unionists', color: '#4a6fa5', rail: 0.3, aid: 0.2, reg: 0, corp: 0.1, tip: 'The Kokumin Kyokai of Shinagawa Yajiro, and the Teikokuto after it. The government\'s friends, with a party flag' },
  jHL: { name: 'Hardliner', plural: 'Hardliners', color: '#7d2f3f', rail: 0.1, aid: 0.2, reg: 0.2, corp: 0, tip: 'Small parties that want a stronger tone with China, with Russia and with the ministers' },
  jKS: { name: 'Constitutional', plural: 'Constitutionalists', color: '#a5622e', rail: 0.25, aid: 0.2, reg: 0.15, corp: 0.1, tip: 'The Kenseito of 1898, Liberals and Progressives in one house, watching each other' },
  jSE: { name: 'Seiyukai', plural: 'Seiyukai members', color: '#c05a2b', rail: 0.25, aid: 0.5, reg: 0.1, corp: 0, tip: 'Marquis Ito\'s party, and then Prince Saionji\'s, made of the old Liberals, and at last Hara Takashi\'s. It has found that a branch line is worth more at the polls than a principle' },
  jSH: { name: 'Seiyu Honto', plural: 'Seiyu Honto members', color: '#d08f5a', rail: 0.25, aid: 0.4, reg: 0.1, corp: 0, tip: 'Half of the Seiyukai, which walked out in January 1924 over who should be asked to dine with Viscount Kiyoura. It says that it is the real one' },
  jMI: { name: 'Minseito', plural: 'Minseito members', color: '#33658a', rail: 0.3, aid: 0, reg: 0.2, corp: 0.2, tip: 'The Kenseikai since June 1927, when half of the Seiyu Honto came in. For the gold standard, thrift, and an end to branch lines that nobody rides on. Mitsubishi still pays for the lamps' },
  jPR: { name: 'Proletarian', plural: 'Proletarian members', color: '#a02020', rail: 0.05, aid: 0.2, reg: 0.45, corp: -0.2, tip: 'Men sent by tenant farmers and factory hands since every man has had the vote. From 1932 most of them are in the Social Masses Party. A policeman sits behind each speaker' },
  jSW: { name: 'Showakai', plural: 'Showakai members', color: '#7a5a86', rail: 0.2, aid: 0.3, reg: 0.25, corp: 0, tip: 'Men of the Seiyukai who would sooner be in the government of Admiral Okada than out of it with their friends' },
  jYO: { name: 'Assistance', plural: 'Assistance members', color: '#4b4b38', rail: 0.05, aid: 0, reg: 0.6, corp: -0.1, tip: 'The Imperial Rule Assistance men. Every party dissolved itself in the summer of 1940, and most of the members are in this. It is not a party. It votes for the budget' },
  jDO: { name: 'Kenseikai', plural: 'Kenseikai members', color: '#33658a', rail: 0.3, aid: 0.1, reg: 0.15, corp: 0.2, tip: 'Prince Katsura\'s Doshikai of 1913, and Viscount Kato\'s Kenseikai after it. Officials and townsmen, for good money, the wide gauge and a balanced budget. Mitsubishi pays for the lamps here too' },
  jIN: { name: 'Independent', plural: 'Independents', color: '#8c8c84', rail: 0.15, aid: 0.15, reg: 0.1, corp: 0, tip: 'Members who sit with nobody yet, and are being asked to dinner by everybody' },
};

const DIET_SEATS = '1830 jGV100; 1890.5 jJI130 jTA79 jIN45 jKA41 jKJ5; 1892.1 jCH95 jJI94 jIN73 jKA38; 1894.15 jJI120 jKA60 jHL51 jKK35 jIN34; 1894.65 jJI107 jIN64 jKA49 jHL48 jKK32; 1898.15 jJI105 jKA103 jIN63 jKK29; 1898.6 jKS244 jIN35 jKK21; 1898.9 jKA131 jKS113 jIN35 jKK21; 1900.7 jSE152 jKA67 jIN60 jKK21; 1902.6 jSE191 jKA95 jIN60 jKK17 jHL13; 1903.15 jSE175 jKA85 jIN99 jKK17; 1904.15 jSE133 jKA90 jIN112 jHL25 jKK19; 1908.3 jSE187 jKA70 jIN93 jKK29; 1910.25 jSE204 jKA92 jCH50 jIN33; 1912.3 jSE209 jKA95 jCH31 jIN46; 1915.15 jDO153 jSE108 jIN60 jHL33 jKA27; 1917.25 jSE165 jDO121 jIN60 jKA35; 1920.3 jSE278 jDO110 jIN47 jKA29; 1924.35 jDO151 jSH116 jSE105 jIN62 jKA30; 1925.4 jDO165 jSE139 jSH87 jIN73; 1927.45 jMI219 jSE190 jIN55; 1928.1 jSE217 jMI216 jIN25 jPR8; 1930.1 jMI273 jSE174 jIN14 jPR5; 1932.15 jSE301 jMI146 jIN14 jPR5; 1936.15 jMI205 jSE174 jIN47 jPR22 jSW20; 1937.33 jMI179 jSE175 jIN57 jPR37 jSW19; 1940.75 jYO435 jIN31; 1942.33 jYO381 jIN85';

onEra((id) => {
  if (!isJapan(id)) return;
  addParties(JAPANESE_PARTIES);
  registerPartyRecord(
    JAPAN,
    { ...Object.fromEntries(Object.entries(japan.states).map(([name, s]) => [name, s.parties])), [CABINET]: '1830 jGV100', [DIET]: DIET_SEATS },
    { ...Object.fromEntries(Object.keys(japan.states).map((k) => [k, 45])), Hokkaido: 9, [CABINET]: 11, [DIET]: 300 },
  );
});
