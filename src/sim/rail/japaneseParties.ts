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
  jKA: { name: 'Progressive', plural: 'Progressives', color: '#3f7d57', rail: 0.3, aid: 0.1, reg: 0.1, corp: 0.25, tip: 'The Kaishinto of Okuma Shigenobu, for an English constitution. Merchants, editors and Keio men, and Mitsubishi pays for the lamps' },
  jTA: { name: 'Taiseikai', plural: 'Taiseikai members', color: '#2f3f5f', rail: 0.25, aid: 0.2, reg: 0, corp: 0.1, tip: 'Men who say they belong to no party and vote with the ministers' },
  jCH: { name: 'Central Club', plural: 'Central Club members', color: '#4a6fa5', rail: 0.3, aid: 0.2, reg: 0, corp: 0.1, tip: 'The government\'s friends since the election of 1892, which it did a good deal to help them win' },
  jKJ: { name: 'National Liberal', plural: 'National Liberals', color: '#d9a514', rail: 0.2, aid: 0.2, reg: 0.1, corp: 0.1, tip: 'Liberals who care more for the nation abroad than for the vote at home' },
  jIN: { name: 'Independent', plural: 'Independents', color: '#8c8c84', rail: 0.15, aid: 0.15, reg: 0.1, corp: 0, tip: 'Members who sit with nobody yet, and are being asked to dinner by everybody' },
};

const DIET_SEATS = '1830 jGV100; 1890.5 jJI130 jTA79 jIN45 jKA41 jKJ5; 1892.1 jCH95 jJI94 jIN73 jKA38';

onEra((id) => {
  if (!isJapan(id)) return;
  addParties(JAPANESE_PARTIES);
  registerPartyRecord(
    JAPAN,
    { ...Object.fromEntries(Object.entries(japan.states).map(([name, s]) => [name, s.parties])), [CABINET]: '1830 jGV100', [DIET]: DIET_SEATS },
    { ...Object.fromEntries(Object.keys(japan.states).map((k) => [k, 45])), Hokkaido: 9, [CABINET]: 11, [DIET]: 300 },
  );
});
