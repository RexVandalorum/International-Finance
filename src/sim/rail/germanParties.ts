import { isGermany, onEra } from './era';
import { CUSTOMS_UNION, GERMAN_LEGISLATURES } from './germanPolitics';
import { addParties, registerPartyRecord, type PartySpec } from './parties';

// Prussia's chamber. The names are what the members sat under, or were called:
// before the Progress Party of 1861 there were factions, not parties.
const GERMAN_PARTIES: Record<string, PartySpec> = {
  dGV: { name: 'The government', plural: 'the government', color: '#6b6f7d', rail: 0.15, aid: 0, reg: 0, corp: 0, tip: 'A sovereign, his ministers and their officials. There is no chamber here that can refuse them a railroad' },
  dKO: { name: 'Conservative', plural: 'Conservatives', color: '#2f3f5f', rail: 0.05, aid: 0, reg: 0.1, corp: 0, tip: 'Landowners, officials and officers, for the crown and against much that moves. Railroads carry their rye' },
  dAL: { name: 'Old Liberal', plural: 'Old Liberals', color: '#c9a227', rail: 0.45, aid: 0.3, reg: 0, corp: 0.2, tip: 'Rhenish bankers and moderate landowners, for a constitution, a budget and railroads' },
  dDE: { name: 'Democrat', plural: 'Democrats', color: '#b5473c', rail: 0, aid: 0, reg: 0.3, corp: 0.2, tip: 'The men of March 1848. They stayed at home when the vote was weighted by wealth' },
  dCA: { name: 'Catholic', plural: 'the Catholic members', color: '#4f7a4f', rail: 0.15, aid: 0.1, reg: 0.1, corp: 0, tip: 'The Rhineland and Westphalia, for the Church\'s rights in a Protestant kingdom' },
  dPO: { name: 'Polish', plural: 'the Polish members', color: '#a8557a', rail: 0.1, aid: 0.1, reg: 0, corp: 0, tip: 'Posen and West Prussia, for the nation that Prussia helped to divide' },
  dLZ: { name: 'Left Center', plural: 'the Left Center', color: '#d38b3a', rail: 0.3, aid: 0.2, reg: 0.1, corp: 0.2, tip: 'Liberals who will not vote the King\'s army budget without a say in it' },
  dFP: { name: 'Progress', plural: 'the Progress Party', color: '#c05a2b', rail: 0.3, aid: 0, reg: 0.2, corp: 0.3, tip: 'Germany\'s first modern party, for parliament, free trade and private enterprise, against Bismarck' },
};

/** Members taking their seats, by the chamber's own rough counts: 1847 is the United Diet, 1848 the National Assembly. */
const PRUSSIAN_CHAMBER = '1830 dGV100; 1847.25 dKO55 dAL45; 1848.35 dDE40 dAL32 dKO20 dCA8; 1849.1 dKO38 dAL22 dDE36 dPO4; 1849.6 dKO52 dAL38 dCA6 dPO4; 1852.85 dKO54 dAL22 dCA18 dPO6; 1855.75 dKO62 dAL16 dCA15 dPO7; 1858.9 dAL56 dKO17 dCA17 dPO5 dLZ5; 1861.95 dFP30 dAL26 dLZ15 dCA16 dKO5 dPO8; 1862.35 dFP38 dLZ28 dAL12 dCA9 dKO4 dPO9; 1863.8 dFP40 dLZ30 dAL3 dCA8 dKO11 dPO8; 1866.5 dKO46 dFP24 dLZ18 dAL6 dPO6';

onEra((id) => {
  if (!isGermany(id)) return;
  addParties(GERMAN_PARTIES);
  registerPartyRecord(
    'germany-1844',
    { ...Object.fromEntries(Object.keys(GERMAN_LEGISLATURES).map((k) => [k, '1830 dGV100'])), Prussia: PRUSSIAN_CHAMBER },
    { ...Object.fromEntries(Object.keys(GERMAN_LEGISLATURES).map((k) => [k, 9])), Prussia: 352, [CUSTOMS_UNION]: 25 },
  );
});
