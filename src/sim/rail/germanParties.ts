import { isGermany, onEra } from './era';
import { CUSTOMS_UNION, GERMAN_LEGISLATURES, REICHSTAG } from './germanPolitics';
import { addParties, registerPartyRecord, type PartySpec } from './parties';

// Prussia's chamber. The names are what the members sat under, or were called:
// before the Progress Party of 1861 there were factions, not parties.
const GERMAN_PARTIES: Record<string, PartySpec> = {
  dGV: { name: 'The government', plural: 'Ministers', color: '#6b6f7d', rail: 0.15, aid: 0, reg: 0, corp: 0, tip: 'A sovereign, his ministers and their officials. There is no chamber here that can refuse them a railroad' },
  dKO: { name: 'Conservative', plural: 'Conservatives', color: '#2f3f5f', rail: 0.05, aid: 0, reg: 0.1, corp: 0, tip: 'Landowners, officials and officers, for the crown and against much that moves. Railroads carry their rye' },
  dAL: { name: 'Old Liberal', plural: 'Old Liberals', color: '#c9a227', rail: 0.45, aid: 0.3, reg: 0, corp: 0.2, tip: 'Rhenish bankers and moderate landowners, for a constitution, a budget and railroads' },
  dDE: { name: 'Democrat', plural: 'Democrats', color: '#b5473c', rail: 0, aid: 0, reg: 0.3, corp: 0.2, tip: 'The men of March 1848. They stayed at home when the vote was weighted by wealth' },
  dCA: { name: 'Catholic', plural: 'Catholic members', color: '#4f7a4f', rail: 0.15, aid: 0.1, reg: 0.1, corp: 0, tip: 'The Rhineland and Westphalia, for the Church\'s rights in a Protestant kingdom' },
  dPO: { name: 'Polish', plural: 'Polish members', color: '#a8557a', rail: 0.1, aid: 0.1, reg: 0, corp: 0, tip: 'Posen and West Prussia, for the nation that Prussia helped to divide' },
  dLZ: { name: 'Left Center', plural: 'Left Center men', color: '#d38b3a', rail: 0.3, aid: 0.2, reg: 0.1, corp: 0.2, tip: 'Liberals who will not vote the King\'s army budget without a say in it' },
  dFP: { name: 'Progress', plural: 'Progress men', color: '#c05a2b', rail: 0.3, aid: 0, reg: 0.2, corp: 0.3, tip: 'Germany\'s first modern party, for parliament, free trade and private enterprise, against Bismarck' },
  dNL: { name: 'National Liberal', plural: 'National Liberals', color: '#d9a514', rail: 0.4, aid: 0.3, reg: 0, corp: 0.4, tip: 'The liberals who made their peace with Bismarck after Königgrätz. Bankers, manufacturers and professors, for one Germany and one market' },
  dFK: { name: 'Free Conservative', plural: 'Free Conservatives', color: '#4a6fa5', rail: 0.35, aid: 0.2, reg: 0, corp: 0.2, tip: 'Silesian magnates and diplomats with coal under their estates, and Bismarck\'s own party if he has one' },
  dLR: { name: 'Imperial Liberal', plural: 'Imperial Liberals', color: '#c8b04a', rail: 0.3, aid: 0.2, reg: 0, corp: 0.3, tip: 'South German liberals who have come into the Empire and mean to keep something of their own' },
  dZE: { name: 'Center', plural: 'Center members', color: '#3f7d57', rail: 0.1, aid: 0.1, reg: 0.15, corp: 0, tip: 'The Catholic party, from Silesia to the Rhine, for the Church, the old states and the small man' },
  dLU: { name: 'Liberal Union', plural: 'Liberal Unionists', color: '#e0b84a', rail: 0.35, aid: 0.1, reg: 0.1, corp: 0.4, tip: 'Free traders who left the National Liberals in 1880, over the tariff, the railroads and Bismarck' },
  dFR: { name: 'Free-minded', plural: 'Free-minded members', color: '#b9502f', rail: 0.3, aid: 0, reg: 0.2, corp: 0.4, tip: 'Progress and the Liberal Union in one party since 1884, for free trade and private enterprise, and waiting for the Crown Prince' },
  dSD: { name: 'Socialist', plural: 'Socialists', color: '#a01f1f', rail: -0.2, aid: 0, reg: 0.5, corp: -0.3, tip: 'Bebel, Liebknecht and a handful of others, elected by working men who can vote for the Reichstag and not for much else' },
  dGU: { name: 'Hanoverian', plural: 'Hanoverians', color: '#8a7a4a', rail: 0, aid: 0, reg: 0.1, corp: 0, tip: 'Men who still drink the health of the blind King in Vienna' },
  dDA: { name: 'Danish', plural: 'Danish members', color: '#b0605a', rail: 0, aid: 0, reg: 0, corp: 0, tip: 'North Schleswig, which was promised a vote on where it belongs' },
  dEL: { name: 'Alsatian', plural: 'Alsatians', color: '#7d6aa8', rail: 0, aid: 0.1, reg: 0, corp: 0, tip: 'Members from Alsace and Lorraine, sent to Berlin mostly to protest that they are there' },
  dUN: { name: 'Unattached', plural: 'Unattached members', color: '#8c8c84', rail: 0.1, aid: 0.1, reg: 0.1, corp: 0, tip: 'Members who sit with nobody' },
};

/** Members taking their seats, by the chamber's own rough counts: 1847 is the United Diet, 1848 the National Assembly. */
const PRUSSIAN_CHAMBER = '1830 dGV100; 1847.25 dKO55 dAL45; 1848.35 dDE40 dAL32 dKO20 dCA8; 1849.1 dKO38 dAL22 dDE36 dPO4; 1849.6 dKO52 dAL38 dCA6 dPO4; 1852.85 dKO54 dAL22 dCA18 dPO6; 1855.75 dKO62 dAL16 dCA15 dPO7; 1858.9 dAL56 dKO17 dCA17 dPO5 dLZ5; 1861.95 dFP30 dAL26 dLZ15 dCA16 dKO5 dPO8; 1862.35 dFP38 dLZ28 dAL12 dCA9 dKO4 dPO9; 1863.8 dFP40 dLZ30 dAL3 dCA8 dKO11 dPO8; 1866.55 dKO136 dFP95 dLZ53 dAL32 dPO21 dCA15; 1867.85 dKO123 dNL97 dFK54 dFP45 dLZ32 dAL24 dPO16 dDA2 dUN39; 1870.85 dKO114 dNL111 dZE52 dFK50 dFP48 dPO19 dDA2 dUN36; 1873.85 dNL174 dZE88 dFP68 dFK35 dKO30 dPO18 dDA2 dUN17; 1876.8 dNL169 dZE89 dFP63 dKO41 dFK35 dPO15 dDA2 dUN19; 1879.8 dKO106 dNL103 dZE97 dFK57 dFP36 dPO19 dDA2 dUN13; 1880.7 dKO106 dNL86 dZE97 dFK57 dFP36 dPO19 dLU17 dDA2 dUN13; 1882.8 dKO116 dZE98 dNL69 dFK58 dFP37 dLU20 dPO18 dDA2 dUN15; 1884.2 dKO116 dZE98 dNL69 dFK58 dFR57 dPO18 dDA2 dUN15; 1885.88 dKO134 dZE100 dNL70 dFK62 dFR43 dPO15 dDA2 dUN7; 1888.88 dKO129 dZE99 dNL88 dFK64 dFR29 dPO15 dDA2 dUN7';

/** The Reichstag by seats: the North German one from 1867, whose members every grown man chose by secret ballot, and the Empire's from March 1871. */
const REICHSTAG_SEATS = '1830 dNL80 dKO72 dFK36 dFP32 dUN32 dAL15 dPO11 dCA8 dSD6 dGU4 dDA1; 1871.15 dNL117 dZE61 dKO57 dFP45 dFK37 dLR33 dPO13 dAL9 dGU7 dSD2 dDA1; 1874.05 dNL155 dZE91 dFP49 dFK33 dKO22 dEL15 dPO14 dSD9 dGU4 dUN4 dDA1; 1877.05 dNL128 dZE93 dKO40 dFK38 dFP35 dEL15 dPO14 dSD12 dGU4 dUN17 dDA1; 1878.55 dNL99 dZE94 dKO59 dFK57 dFP26 dEL15 dPO14 dGU10 dSD9 dUN13 dDA1; 1880.7 dZE94 dNL71 dKO59 dFK57 dLU28 dFP26 dEL15 dPO14 dGU10 dSD9 dUN13 dDA1; 1881.8 dZE100 dFP69 dKO50 dNL47 dLU46 dFK28 dPO18 dEL15 dSD12 dGU10 dDA2; 1884.2 dFR105 dZE100 dKO50 dNL47 dFK28 dPO18 dEL15 dSD12 dGU10 dDA2; 1884.8 dZE99 dKO78 dFR67 dNL51 dFK28 dSD24 dPO16 dEL15 dGU11 dUN7 dDA1; 1887.12 dNL99 dZE98 dKO80 dFK41 dFR32 dEL15 dPO13 dSD11 dGU4 dUN3 dDA1';

onEra((id) => {
  if (!isGermany(id)) return;
  addParties(GERMAN_PARTIES);
  registerPartyRecord(
    'germany-1844',
    { ...Object.fromEntries(Object.keys(GERMAN_LEGISLATURES).map((k) => [k, '1830 dGV100'])), Prussia: PRUSSIAN_CHAMBER, [REICHSTAG]: REICHSTAG_SEATS },
    { ...Object.fromEntries(Object.keys(GERMAN_LEGISLATURES).map((k) => [k, 9])), Prussia: 352, [CUSTOMS_UNION]: 25 },
  );
});
