import { JAPANESE_FORTUNES } from './japaneseWords';
import { notYetArrived } from './arrival';
import { southGoals } from './morgan';
import { germanGoals } from './theSale';
import { japanGoals } from './japanPurchase';
import { warExploits, warGoals } from './japanEnds';
import { gatewayGoals } from './trunks';
import { MOBILIZED, yearbookLine } from './privateAge';
import { germanNow } from './germany';
import { controlledBy, PLAYER } from './control';
import { calendarNow } from './datedHistory';
import { isBritain, inNation, isGermany, isInterest, isJapan } from './era';
import { interestGoals, STATE_CONTROL, willLine } from './lastYears';
import { BILL_ORDER, BILLS, passed } from './federal';
import { routeMiles } from './network';
import { giftOf, giftsOf, isGift, ownedItem, paintingsOf, type ItemId } from './personal';
import { railNetWorth, worldOf, type RailGameState, type RailNews } from './railGame';
import { baronActive } from './rivals';
import { coin } from './money';
import { baronShortEquity } from './baronPurse';
import { baronBondsWorth } from './wrecking';
import { baronFirmsWorth } from './firmMarket';
import { raceSummary } from './race';

// When the scenario's last month is out, the papers sum up your career and
// set it against the other barons'. You may play on if you like.

export interface Standing {
  id: string;
  name: string;
  worth: number;
  miles: number;
  roads: number;
  player: boolean;
  /** Left the game before the end: dead, retired or ruined. */
  gone?: boolean;
}

/** A baron's fortune: ready money, and his shares and railroad bonds at the market, with what he holds in industry and in ships. */
export function baronWorth(state: RailGameState, baronId: string): number {
  let worth = (state.baronCash[baronId] ?? 0) + baronBondsWorth(state, baronId) + baronFirmsWorth(state, baronId) + baronShortEquity(state, baronId) - (state.baronPurse?.[baronId]?.loan ?? 0);
  for (const c of Object.values(state.companies)) worth += (c.stakes?.[baronId] ?? 0) * c.price;
  return Math.round(worth);
}

/** Everyone in the game, richest first. */
export function standings(state: RailGameState): Standing[] {
  const { network, scenario } = worldOf(state);
  const miles = (who: string) => controlledBy(state, who).reduce((s, id) => s + routeMiles(network.railroads.get(id)!), 0);
  const out: Standing[] = [
    { id: PLAYER, name: state.player?.name ?? 'You', worth: Math.round(railNetWorth(state)), miles: miles(PLAYER), roads: controlledBy(state, PLAYER).length, player: true },
  ];
  for (const b of scenario.barons) {
    if (b.id === state.playingAs || b.firm) continue;
    if (notYetArrived(b, state.year, state.month)) continue;
    out.push({ id: b.id, name: b.name, worth: baronWorth(state, b.id), miles: miles(b.id), roads: controlledBy(state, b.id).length, player: false, ...(baronActive(state, b) ? {} : { gone: true }) });
  }
  return out.sort((a, b) => b.worth - a.worth);
}

const FORTUNES: [string, number, string][] = [
  ['million', 1_000_000, 'You are worth a million dollars. The Herald calls you a millionaire, a word still new enough to print in italics.'],
  ['ten-million', 10_000_000, 'Your fortune passes ten millions. Only a handful of men in the country can say as much, and the papers begin to count your money for you.'],
  ['fifty-million', 50_000_000, 'Fifty millions. The papers set your fortune beside the Astors\' and the Vanderbilts\', and preachers take it for a text.'],
];

const BRITISH_FORTUNES: [string, number, string][] = [
  ['plum', 100_000, 'You are worth a plum, as the City says, a hundred thousand pounds. Your tailor extends your credit without being asked.'],
  ['million', 1_000_000, 'Your fortune passes a million pounds. The Morning Post calls you a millionaire, a word the French made and the English do not quite like.'],
  ['five-million', 5_000_000, 'Five millions. The papers set your fortune beside the Rothschilds\' and the Barings\', and the Bishop of London takes it for a text.'],
];

/** Sums in thalers: a million marks is a third of a million of them. */
const GERMAN_FORTUNES: [string, number, string][] = [
  ['million', 333_334, 'You are worth a million marks. The Exchange lifts its hats to you, and a privy councilor asks you to dinner.'],
  ['ten-million', 3_333_334, 'Your fortune passes ten million marks. Only a handful of bankers and princes can say as much, and there is talk of a title.'],
  ['fifty-million', 16_666_667, 'Fifty million marks. The papers set your fortune beside the Rothschilds\' and the Elector of Hesse\'s, and preachers take it for a text.'],
];

/** Fortunes passed and the top of the table reached, each once. Mutates the state and the news. */
export function milestoneNews(state: RailGameState, news: RailNews[]): void {
  if (state.finished) return;
  const done = (state.milestones ??= []);
  const start = state.worthHistory[0] ?? 0;
  const worth = railNetWorth(state);
  for (const [key, at, text] of inNation(state.scenarioId, FORTUNES, BRITISH_FORTUNES, GERMAN_FORTUNES, JAPANESE_FORTUNES)) {
    if (worth < at || start >= at || done.includes(key)) continue;
    done.push(key);
    news.push({ pop: 'fortune', kind: 'personal', text });
  }
  if (!done.includes('richest') && state.worthHistory.length > 1) {
    const top = standings(state).find((s) => !s.gone);
    if (top?.player) {
      done.push('richest');
      news.push({ pop: 'richest', kind: 'personal', text: isJapan(state.scenarioId) ? 'A Tokyo printer sells a broadsheet of the great fortunes, set out like the ranking of the wrestlers, with your name in the largest letters on the east side. You are the richest railroad man in Japan.' : isGermany(state.scenarioId) ? 'A Leipzig yearbook prints a list of the great railroad fortunes, with your name at the head of it. You are the richest railroad man in Germany.' : isBritain(state.scenarioId) ? 'The Illustrated London News prints a list of the great railway fortunes, with your name at the head of it. You are the richest railway man in England.' : 'The Tribune\'s list of the great fortunes puts your name at the head of it. You are the richest railroad man in America.' });
    }
  }
}

/** Your place among the barons, from 1. */
export function playerRank(state: RailGameState): number {
  return standings(state).findIndex((s) => s.player) + 1;
}

/** The lines of your career, for the summing up. */
export function exploits(state: RailGameState): { label: string; value: string }[] {
  const { network, scenario } = worldOf(state);
  const money = (n: number) => `${coin(n)}`;
  const start = state.worthHistory[0] ?? scenario.startingCash;
  const now = railNetWorth(state);
  const peak = Math.max(now, ...state.worthHistory);
  const mine = controlledBy(state, PLAYER);
  const miles = mine.reduce((s, id) => s + routeMiles(network.railroads.get(id)!), 0);
  const invested = mine.reduce((s, id) => s + (state.companies[id]?.invested ?? 0), 0);
  const p = state.personal;
  const owned = p ? [...(Object.keys(p.owned) as ItemId[]).filter((id) => !isGift(id) && id !== 'art').map((id) => ownedItem(p, id).label), ...giftsOf(p).map((g) => giftOf(g)?.v.name ?? ''), ...paintingsOf(p).map((pt) => `${pt.artist}'s ${pt.title}`)].filter(Boolean) : [];
  const laws = BILL_ORDER.filter((id) => passed(state, id));
  const out: { label: string; value: string }[] = [
    { label: 'Fortune', value: `${money(now)}, from ${money(start)}${now >= start ? ` (${(now / Math.max(1, start)).toFixed(1)} times over)` : ''}` },
    { label: 'At its height', value: money(peak) },
    { label: 'Railroads you control', value: mine.length ? `${mine.map((id) => network.railroads.get(id)?.short ?? id).join(', ')}, ${miles.toLocaleString('en-US')} miles` : 'None' },
    { label: 'Spent on new track', value: money(invested) },
    { label: 'Name in the papers', value: state.notoriety >= 60 ? 'Infamous' : state.notoriety >= 30 ? 'Notorious' : state.notoriety >= 10 ? 'Talked about' : 'Respected' },
  ];
  if (state.lineage?.length) out.push({ label: 'The house', value: [...state.lineage.map((f) => `${f.name} (${f.born}–${f.died})`), state.died ? '' : `${state.player?.name ?? 'You'}, from ${state.lineage.at(-1)!.died}`].filter(Boolean).join(', then ') });
  if (p) out.push({ label: 'Society', value: `Standing ${Math.round(p.standing)} of 100${p.spouse ? `, married to ${p.spouse.name}` : ''}${p.children.length ? `, ${p.children.length} child${p.children.length === 1 ? '' : 'ren'}` : ''}` });
  if (owned.length) out.push({ label: 'Possessions', value: owned.map((l) => l.replace(/^(A|An) /, '')).join(', ') });
  const legal = state.legal;
  const troubles = [
    legal?.arrests ? `arrested ${legal.arrests === 1 ? 'once' : `${legal.arrests} times`}` : '',
    (state.pastShells?.length ?? 0) > 0 ? `${state.pastShells!.length} construction compan${state.pastShells!.length === 1 ? 'y' : 'ies'} exposed` : '',
    legal?.warrants.length ? `${legal.warrants.length} warrant${legal.warrants.length === 1 ? '' : 's'} still out` : '',
    legal?.judgments?.length ? `${legal.judgments.length} judgment${legal.judgments.length === 1 ? '' : 's'} unpaid` : '',
  ].filter(Boolean);
  out.push({ label: 'With the law', value: troubles.length ? troubles.join(', ') : 'Never troubled' });
  if (laws.length) out.push({ label: inNation(state.scenarioId, 'Acts of Congress', 'Acts of Parliament', state.germany?.stage ? 'Union and Reichstag measures' : 'Customs Union measures', state.japan?.diet ? 'Acts of the Diet' : 'Cabinet ordinances'), value: laws.map((id) => BILLS[id].title.toLowerCase().replace('hokkaido', 'Hokkaido').replace('english', 'English')).join(', ') });
  if (isGermany(state.scenarioId) && germanNow(state) >= MOBILIZED && germanNow(state) <= MOBILIZED + 1) out.push({ label: 'In the Yearbook of Millionaires', value: yearbookLine(state) });
  if (isInterest(state.scenarioId) && !state.sandbox && calendarNow(state) >= STATE_CONTROL) out.push({ label: 'Your will, if it were proved today', value: willLine(state) });
  out.push(...warExploits(state));
  const race = raceSummary(state);
  if (race) out.push(race);
  out.push(...[...gatewayGoals(state), ...southGoals(state), ...germanGoals(state), ...japanGoals(state), ...warGoals(state), ...interestGoals(state)].map(({ label, value }) => ({ label, value })));
  return out;
}

/** The headline the papers give your career. */
export function verdict(state: RailGameState): string {
  if (state.ruined) return 'Bankrupt, and sold up by his creditors';
  if (state.shot) return 'Shot dead by a man he ruined';
  if (state.died) return 'Dead, and the house with him';
  if (state.fled) return playerRank(state) <= 3 ? 'Fled abroad with one of the great fortunes' : 'Fled abroad, one step ahead of the sheriff';
  const rank = playerRank(state);
  const n = standings(state).length;
  if (rank === 1) return 'The greatest railroad baron of the age';
  if (rank <= 3) return 'One of the great railroad fortunes';
  if (rank <= Math.ceil(n / 2)) return 'A rich man, if not the richest';
  return 'Outplayed by sharper men';
}
