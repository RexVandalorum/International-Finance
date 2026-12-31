import { CallAnswers, CommitteeAnswers } from './InterestPanel';
import { AdvanceAnswer, LloydsAnswers } from './FinanceHousesPanel';
import { PowerAnswers } from './TreatyPanel';
import { ActsAnswer, BusesAnswer, ElectricAnswers, MenAnswers, TunnelAnswers } from './LastYearsPanel';
import { BrakeAnswers, CaseAnswers, GreatAnswers, GuaranteeAnswers, RaceAnswers, RevisionAnswers } from './RegulationPanel';
import { LaskerInquiry } from './LaskerInquiry';
import { SaleLetter } from './SalePanel';
import { SaleBids } from './Wrecking';
import { PurchaseLetter, WarLoanBook } from './JapanDiet';
import { RiceAnswers } from './ElectricPanel';
import { BankAnswers, QuakeAnswers } from './CrisisPanel';
import { LetterAnswers, RaidAnswers, TakingAnswers } from './WarPanel';
import { AbroadOffer, SultanTerms, SyndicateOffer } from './VenturesPanel';
import { inNation, isGermany, isJapan, eraOf, isBritain, familyName, worldExchange } from '../../sim/rail/era';
import { NpcPortrait } from '../paint/NpcPortrait';
import { readPaintedPortrait } from '../../sim/rail/portraitDesign';
import { useEffect, useState } from 'react';
import { BID_KEEP, BID_TIERS, bidCost, bidOdds, bidProblem, BOSSES } from '../../sim/rail/bosses';
import { worldOf, type PopId, type RailAction, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { PixelScene, type SceneId } from './PixelScenes';

// The biggest news comes as a picture in a window of its own, and the clock
// stops until you close it. Which kinds come this way is yours to choose.

export type PopGroup = 'personal' | 'law' | 'politics' | 'business' | 'markets' | 'economy' | 'milestones';

export const GROUP_LABEL: Record<PopGroup, string> = {
  personal: 'Personal life', law: 'Law and scandal', politics: 'Politics', business: 'Your railroads',
  markets: 'Markets', economy: 'The economy', milestones: 'Milestones',
};

const GROUP_HINT: Record<PopGroup, string> = {
  personal: 'Your wedding, a child born, a mansion or a Newport cottage bought.',
  law: 'Every scandal with your name in it, from exposés, bribes, frauds, court orders, embezzlers, deaths at your works, suits, warrants, arrest and inquiries.',
  politics: 'Your charters and consolidations granted or refused, a state\'s offer for your road, a boss of yours sold to a rival, and election day when you have backed candidates.',
  business: 'Winning or losing the chair of a road, a rival cornering your stock, a line opened, a road of yours in receivership, foreclosure sales ordered and held, wrecks and strikes on your lines.',
  markets: 'A margin call that sells you out, and a banking house that shuts with business of yours inside.',
  get economy() { return `Panics ${worldExchange(eraOf()) ? `on ${worldExchange(eraOf())}` : inNation(eraOf(), 'on Wall Street', 'in the City', 'on the Exchanges', 'on the Exchanges')}.`; },
  milestones: 'Your first million, ten millions and fifty, and heading the list of great fortunes.',
};

interface Pop {
  group: PopGroup;
  scene: SceneId;
  /** The plate over the picture. */
  title: string;
  /** The headline under it. */
  headline: string;
  /** About you, rather than the country at large. */
  mine: boolean;
}

export const POPS: Record<PopId, Pop> = {
  wedding: { group: 'personal', scene: 'wedding', title: 'A Wedding', headline: 'Married at Grace Church', mine: true },
  birth: { group: 'personal', scene: 'birth', title: 'A Birth', headline: 'An heir in the nursery', mine: true },
  death: { group: 'personal', scene: 'papers', title: 'An Obituary', headline: 'The house passes to an heir', mine: true },
  mansion: { group: 'personal', scene: 'mansion', title: 'A Great House', headline: 'Society comes to call', mine: true },
  suit: { group: 'law', scene: 'court', title: 'In Court', headline: 'The shareholders sue', mine: true },
  warrant: { group: 'law', scene: 'warrant', title: 'A Warrant', headline: 'Wanted by the sheriff', mine: true },
  arrest: { group: 'law', scene: 'jail', title: 'Arrested', headline: 'A week in Ludlow Street', mine: true },
  inquiry: { group: 'law', scene: 'hearing', title: 'The Inquiry', headline: 'Called before the committee', mine: true },
  call: { group: 'business', scene: 'margin', title: 'A Call', headline: 'The directors want their money', mine: true },
  shot: { group: 'law', scene: 'shot', title: 'Shot', headline: 'Murder on the hotel stairs', mine: true },
  expelled: { group: 'business', scene: 'hearing', title: 'Out of the Pool', headline: 'The commissioner shuts his books to you', mine: true },
  exposed: { group: 'law', scene: 'papers', title: 'In the Papers', headline: 'Your name on every front page', mine: true },
  bribery: { group: 'law', scene: 'bribe', title: 'Bribery', headline: 'Money in the capitol', mine: true },
  fraud: { group: 'law', scene: 'fraud', title: 'Fraud', headline: 'Wall Street cries swindle', mine: true },
  diluted: { group: 'law', scene: 'fraud', title: 'Watered Stock', headline: 'A rival prints against you', mine: true },
  injunction: { group: 'law', scene: 'court', title: 'The Injunction', headline: 'A judge takes a hand', mine: true },
  verdict: { group: 'law', scene: 'court', title: 'In the Courts', headline: 'Your lawyers report', mine: true },
  embezzled: { group: 'law', scene: 'absconded', title: 'Embezzled', headline: 'The safe is empty', mine: true },
  disaster: { group: 'law', scene: 'mine', title: 'Men Killed', headline: 'The coroner\'s jury sits', mine: true },
  strikebreakers: { group: 'law', scene: 'pinkertons', title: 'Strikebreakers', headline: 'Blood at the gates', mine: true },
  sabotage: { group: 'law', scene: 'wreck', title: 'A Bridge Down', headline: 'Dirty work on the line', mine: true },
  charter: { group: 'politics', scene: 'charter', title: 'In the Legislature', headline: 'Your charter is granted', mine: true },
  crownBuy: { group: 'politics', scene: 'charter', title: 'The State', headline: 'The state buys your railroad stock', mine: true },
  stateOffer: { group: 'politics', scene: 'charter', title: 'The State', headline: 'The minister makes your shareholders an offer', mine: true },
  billBeaten: { group: 'politics', scene: 'election', title: 'In the Chamber', headline: 'The purchase bill is beaten', mine: false },
  leftOut: { group: 'politics', scene: 'election', title: 'In the Diet', headline: 'Your roads are left out of the purchase', mine: true },
  warLoan: { group: 'politics', scene: 'charter', title: 'The War Loan', headline: 'A minister asks for your name', mine: true },
  wideGauge: { group: 'politics', scene: 'election', title: 'In the Diet', headline: 'A bill for the wide gauge', mine: true },
  wideWon: { group: 'politics', scene: 'election', title: 'In the Diet', headline: 'The wide gauge is carried', mine: false },
  rice: { group: 'economy', scene: 'panic', title: 'The Rice Riots', headline: 'The whole country is in the street', mine: true },
  quake: { group: 'economy', scene: 'wreck', title: 'The Earthquake', headline: 'Tokyo and Yokohama are destroyed', mine: true },
  bankRun: { group: 'economy', scene: 'panic', title: 'A Slip of the Tongue', headline: 'There is a line outside the bank', mine: true },
  bankShut: { group: 'business', scene: 'papers', title: 'Your Bank', headline: 'The bronze doors stay shut', mine: true },
  mergerOrder: { group: 'politics', scene: 'hearing', title: 'The Ministry Suggests', headline: 'Two railroads ought to be one', mine: true },
  lineTaken: { group: 'politics', scene: 'charter', title: 'For the War', headline: 'The state has come for your railroad', mine: true },
  pacificWar: { group: 'economy', scene: 'papers', title: 'December 8, 1941', headline: 'War with America and Britain', mine: false },
  raidWarning: { group: 'business', scene: 'papers', title: 'The Summer of 1944', headline: 'They will be here before the winter', mine: true },
  raid: { group: 'economy', scene: 'wreck', title: 'The Raids', headline: 'The cities are burning', mine: true },
  surrender: { group: 'economy', scene: 'papers', title: 'August 15, 1945', headline: 'The Emperor is on the wireless', mine: true },
  gold: { group: 'economy', scene: 'margin', title: 'The Return to Gold', headline: 'A yen is worth its weight again', mine: false },
  crownRuns: { group: 'politics', scene: 'charter', title: 'The State', headline: 'The King\'s officials take over your railroad', mine: true },
  mobilized: { group: 'politics', scene: 'charter', title: 'Mobilization', headline: 'The army takes the railroads', mine: true },
  charterLost: { group: 'politics', scene: 'charter', title: 'In the Legislature', headline: 'Your charter is refused', mine: true },
  consolidated: { group: 'politics', scene: 'charter', title: 'In the Legislature', headline: 'Your consolidation is approved', mine: true },
  unconsolidated: { group: 'politics', scene: 'charter', title: 'In the Legislature', headline: 'Your consolidation is refused', mine: true },
  election: { group: 'politics', scene: 'election', title: 'Election Day', headline: 'The votes are counted', mine: true },
  defected: { group: 'politics', scene: 'defected', title: 'Sold Out', headline: 'Your boss changes sides', mine: true },
  won: { group: 'business', scene: 'won', title: 'The Annual Meeting', headline: 'You take the chair', mine: true },
  lost: { group: 'business', scene: 'lost', title: 'The Annual Meeting', headline: 'You lose the chair', mine: true },
  cornered: { group: 'business', scene: 'margin', title: 'A Corner', headline: 'Someone is cornering your stock', mine: true },
  opened: { group: 'business', scene: 'opened', title: 'The Line Is Open', headline: 'The first train runs', mine: true },
  gaugeDay: { group: 'business', scene: 'opened', title: 'The Change of Gauge', headline: 'The South moves one rail', mine: true },
  morgan: { group: 'business', scene: 'hearing', title: 'Mr. Morgan\'s Terms', headline: 'Pay, or be wiped out', mine: true },
  powers: { group: 'business', scene: 'hearing', title: 'Running Powers', headline: 'A neighbor wants to use your line', mine: true },
  lloyds: { group: 'business', scene: 'court', title: 'Lloyd\'s Bonds', headline: 'The liquidators want their money', mine: true },
  advance: { group: 'markets', scene: 'margin', title: 'The Liquidator', headline: 'Your advance is called in', mine: true },
  rateCase: { group: 'business', scene: 'hearing', title: 'The Railway Commission', headline: 'The traders want your rates down', mine: true },
  rates: { group: 'business', scene: 'hearing', title: 'The New Rates', headline: 'What you may charge, and what you do', mine: true },
  brakes: { group: 'business', scene: 'wreck', title: 'The Board of Trade', headline: 'The block, the lock and the brake', mine: true },
  greatWork: { group: 'business', scene: 'mine', title: 'The Engineers', headline: 'Drawings on the board room table', mine: true },
  race: { group: 'business', scene: 'opened', title: 'The Race to the North', headline: 'Two trains and one record', mine: true },
  dock: { group: 'business', scene: 'opened', title: 'A New Dock', headline: 'The coal finds another way out', mine: true },
  guarantee: { group: 'markets', scene: 'panic', title: 'The Governor Calls', headline: 'He would like your name', mine: true },
  electric: { group: 'business', scene: 'hearing', title: 'The Twopenny Tube', headline: 'Your passengers would like to breathe', mine: true },
  tubes: { group: 'business', scene: 'hearing', title: 'Tubes under London', headline: 'Three Acts and no money', mine: true },
  buses: { group: 'business', scene: 'opened', title: 'The Omnibuses', headline: 'The General would sell', mine: true },
  men: { group: 'business', scene: 'strike', title: 'The Railwaymen', headline: 'They want an answer', mine: true },
  tunnel: { group: 'business', scene: 'hearing', title: 'The Channel Tunnel', headline: 'The House will hear the bill', mine: true },
  toll: { group: 'business', scene: 'hearing', title: 'Running Powers', headline: 'The price goes up', mine: true },
  receiver: { group: 'business', scene: 'court', title: 'Receivership', headline: 'A receiver takes your road', mine: true },
  foreclosure: { group: 'business', scene: 'court', title: 'Foreclosure', headline: 'The court orders the road sold', mine: true },
  auction: { group: 'business', scene: 'court', title: 'The Foreclosure Sale', headline: 'Knocked down to the highest bidder', mine: true },
  wreck: { group: 'business', scene: 'wreck', title: 'A Wreck', headline: 'Disaster on your line', mine: true },
  strike: { group: 'business', scene: 'strike', title: 'The Men Are Out', headline: 'Strike on your road', mine: true },
  houses: { group: 'markets', scene: 'panic', title: 'A House Shuts', headline: 'Your business is behind its doors', mine: true },
  margin: { group: 'markets', scene: 'margin', title: 'Margin Call', headline: 'Sold out by your broker', mine: true },
  panic: { group: 'economy', scene: 'panic', title: 'Panic', headline: 'Wall Street in a panic', mine: false },
  syndicate: { group: 'business', scene: 'hearing', title: 'The Syndicate', headline: 'One office to sell for all of them', mine: true },
  bankLeaves: { group: 'business', scene: 'hearing', title: 'The House Bank', headline: 'Your bank gives you up', mine: true },
  abroad: { group: 'markets', scene: 'charter', title: 'New Shares', headline: 'A railroad abroad is brought out in Berlin', mine: true },
  sultan: { group: 'business', scene: 'charter', title: 'The Sultan\'s Terms', headline: 'Constantinople names a figure', mine: true },
  fortune: { group: 'milestones', scene: 'fortune', title: 'A Fortune', headline: 'A new rich man', mine: true },
  richest: { group: 'milestones', scene: 'richest', title: 'The Richest Man', headline: 'At the head of the list', mine: true },
};

/** The same plates in Germany, where the words over them would be American. */
const GERMAN_POPS: Partial<Record<PopId, { title?: string; headline?: string }>> = {
  wedding: { headline: 'Married in the cathedral choir' },
  arrest: { headline: 'A week under lock and key' },
  warrant: { headline: 'Wanted by the magistrate' },
  bribery: { headline: 'Money in the ministry' },
  fraud: { headline: 'The Exchange cries swindle' },
  disaster: { headline: 'The magistrate asks who is to blame' },
  charter: { title: 'At the Ministry', headline: 'Your concession is granted' },
  charterLost: { title: 'At the Ministry', headline: 'Your concession is refused' },
  consolidated: { title: 'At the Ministry' },
  unconsolidated: { title: 'At the Ministry' },
  inquiry: { headline: 'Called before the commission' },
  defected: { headline: 'Your friend at court changes sides' },
  receiver: { headline: 'The court puts in a manager' },
  panic: { headline: 'The Exchange in a panic' },
};
/** And in Britain. */
const BRITISH_POPS: Partial<Record<PopId, { title?: string; headline?: string; mine?: boolean }>> = {
  panic: { headline: 'The City in a panic' },
  gaugeDay: { title: 'The Last Broad Gauge', headline: 'Four thousand men move one rail', mine: false },
};
/** And in Japan. */
const JAPANESE_POPS: typeof GERMAN_POPS = {
  wedding: { headline: 'Married before the family altar' },
  arrest: { headline: 'A week in the cells' },
  warrant: { headline: 'Wanted by the police' },
  bribery: { headline: 'Money in the ministry' },
  fraud: { headline: 'Kabutocho cries swindle' },
  disaster: { headline: 'The public prosecutor asks who is to blame' },
  charter: { title: 'At the Governor\'s Office', headline: 'Your license is granted' },
  charterLost: { title: 'At the Governor\'s Office', headline: 'Your license is refused' },
  consolidated: { title: 'At the Governor\'s Office' },
  unconsolidated: { title: 'At the Governor\'s Office' },
  inquiry: { headline: 'Called before the ministers' },
  defected: { headline: 'Your friend in office changes sides' },
  receiver: { headline: 'The court puts in a manager' },
  panic: { headline: 'Kabutocho in a panic' },
  stateOffer: { headline: 'The state will buy your railroad' },
  crownBuy: { headline: 'The state has your railroad' },
  mobilized: { headline: 'The army\'s timetable is in force' },
  abroad: { headline: 'Shares in the empire\'s railroads' },
};
/** And on the maps of the wider world, by the map's own exchange. */
function worldPops(id: PopId): typeof GERMAN_POPS[PopId] {
  const ex = worldExchange(eraOf())!;
  const Ex = ex[0]!.toUpperCase() + ex.slice(1);
  const words: typeof GERMAN_POPS = {
    wedding: { headline: 'Married before half the town' },
    arrest: { headline: 'A week in the cells' },
    warrant: { headline: 'Wanted by the police' },
    bribery: { headline: 'Money in the ministry' },
    fraud: { headline: `${Ex} cries swindle` },
    disaster: { headline: 'The magistrate asks who is to blame' },
    charter: { title: 'At the Ministry', headline: 'Your concession is granted' },
    charterLost: { title: 'At the Ministry', headline: 'Your concession is refused' },
    consolidated: { title: 'At the Ministry' },
    unconsolidated: { title: 'At the Ministry' },
    defected: { headline: 'Your friend in office changes sides' },
    panic: { headline: `${Ex} in a panic` },
  };
  return words[id];
}
const popOf = (id: PopId): Pop => (worldExchange(eraOf()) ? { ...POPS[id], ...worldPops(id) } : isGermany(eraOf()) ? { ...POPS[id], ...GERMAN_POPS[id] } : isJapan(eraOf()) ? { ...POPS[id], ...JAPANESE_POPS[id] } : isBritain(eraOf()) && BRITISH_POPS[id] ? { ...POPS[id], ...BRITISH_POPS[id] } : POPS[id]);

export interface PopPrefs {
  /** The master switch: off, no pictures at all, and the news goes only to the Gazette and the tape. */
  on: boolean;
  /** Groups switched off. */
  off: PopGroup[];
  /** Leave out events that are not about you. */
  mineOnly: boolean;
}

const KEY = 'international-finance:rail:popups';
const DEFAULT: PopPrefs = { on: true, off: [], mineOnly: false };

function load(): PopPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<PopPrefs> | null;
    if (!p) return DEFAULT;
    return { on: p.on !== false, off: Array.isArray(p.off) ? p.off.filter((g): g is PopGroup => g in GROUP_LABEL) : [], mineOnly: !!p.mineOnly };
  } catch {
    return DEFAULT;
  }
}

export function usePopPrefs() {
  const [prefs, setState] = useState(load);
  const set = (p: PopPrefs) => {
    setState(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      // Only a convenience.
    }
  };
  return [prefs, set] as const;
}

/** Whether this item comes as a picture, given the player's choices. */
export function popsUp(n: RailNews, prefs: PopPrefs): boolean {
  if (!n.pop || !prefs.on) return false;
  const pop = popOf(n.pop);
  if (!pop || prefs.off.includes(pop.group)) return false;
  return !prefs.mineOnly || pop.mine;
}

export const SPEED_WORD: Record<number, string> = { 0.5: 'slow speed', 1: 'normal speed', 2: 'fast speed', 4: 'fastest speed' };

/** One big event, with its picture, in a bevelled window. */
/** A boss who sold you out to a rival: who bought him, what he cost you, and bids to buy him back. */
function Defection({ game, act, id }: { game: RailGameState; act: (a: RailAction) => void; id: string }) {
  const b = BOSSES[id];
  const sold = game.bosses?.sold[id];
  if (!b) return null;
  if (game.bosses?.mine[id]) return <p className="defect-result good">{b.name} is yours again.</p>;
  if (!sold?.defected) return null;
  const rival = worldOf(game).scenario.barons.find((x) => x.id === sold.baron);
  if (sold.tried) return <p className="defect-result bad">He stays with {(rival && familyName(rival.name)) ?? 'your rival'}.</p>;
  return (
    <div className="defect">
      <p className="defect-swap small">
        <span data-tip={b.blurb}>{b.name}</span> → <span data-tip={`${rival?.name ?? 'A rival'} has him for ${sold.months} months. He pushes against your bills in ${b.body}.`}>{rival?.name ?? 'a rival'}</span>
      </p>
      <div className="defect-bids" role="group" aria-label="Bid to buy him back">
        {BID_TIERS.map((t) => {
          const why = bidProblem(game, id, t.id);
          const odds = Math.round(bidOdds(game, id, t.id) * 100);
          const cost = bidCost(game, id, t.id);
          return (
            <button key={t.id} className="bevel" disabled={!!why}
              data-tip={why ?? `${t.months} months of his price in hand. ${odds}% he comes back. If he refuses he keeps ${formatDollars(Math.round(cost * BID_KEEP))}. One bid only.`}
              onClick={() => act({ type: 'bossBid', id, tier: t.id })}>
              {t.label} {formatDollars(cost)} <span className="quiet">{odds}%</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EventPopup({ queue, onNext, resumeSpeed, morePending = false, onResume, onSettings, game, act }: {
  queue: RailNews[]; onNext: () => void; resumeSpeed: number; morePending?: boolean; onResume: () => void; onSettings: () => void;
  game: RailGameState; act: (a: RailAction) => void;
}) {
  const n = queue[0]!;
  const pop = popOf(n.pop!);
  const last = queue.length === 1;
  // A boss you may still bid for: closing the window lets him go.
  const sold = n.pop === 'defected' && n.boss ? game.bosses?.sold[n.boss] : undefined;
  const letGo = !!sold?.defected && !sold.tried;
  const works = n.works === undefined ? undefined : game.industries?.find((w) => w.id === n.works);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('.popup90-settings')) return;
      onNext();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onNext]);
  return (
    <div className="modal-back popup-back" role="presentation">
      <div className="popup90" role="dialog" aria-modal="true" aria-labelledby="popup-title">
        <div className="popup90-plate">
          <h2 id="popup-title">{pop.title}</h2>
          <button type="button" className="popup90-gear" aria-label="Choose which events come as pictures" data-tip="Which events come as pictures" onClick={onSettings}>⚙</button>
        </div>
        <div className="popup90-picture"><PixelScene scene={pop.scene} label={pop.title} /></div>
        <div className="popup90-paper">
          <h3>{pop.headline}</h3>
          <div className="portrait-correspondence"><NpcPortrait portrait={readPaintedPortrait(n.subjectPortrait)} size={64} /><p>{n.text}</p></div>
          {n.reasons?.length ? (
            <ul className="popup90-reasons" aria-label="Why you are called">
              {n.reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
          ) : null}
          {n.pop === 'inquiry' && <LaskerInquiry game={game} act={act} />}
          {n.pop === 'inquiry' && n.railroad && <CommitteeAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'call' && n.railroad && <CallAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'lloyds' && n.railroad && <LloydsAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'advance' && <AdvanceAnswer game={game} act={act} />}
          {n.pop === 'powers' && n.railroad && <PowerAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'rateCase' && n.railroad && <CaseAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'rates' && n.railroad && <RevisionAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'brakes' && n.railroad && <BrakeAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'greatWork' && n.railroad && <GreatAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'race' && <RaceAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'guarantee' && <GuaranteeAnswers game={game} act={act} />}
          {n.pop === 'electric' && n.railroad && <ElectricAnswers game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'tubes' && <ActsAnswer game={game} act={act} />}
          {n.pop === 'buses' && n.railroad && <BusesAnswer game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'men' && <MenAnswers game={game} act={act} />}
          {n.pop === 'tunnel' && <TunnelAnswers game={game} act={act} />}
          {n.pop === 'stateOffer' && n.railroad && <SaleLetter game={game} act={act} railroad={n.railroad} popup />}
          {n.pop === 'stateOffer' && n.railroad && <PurchaseLetter game={game} act={act} railroad={n.railroad} popup />}
          {n.pop === 'rice' && <RiceAnswers game={game} act={act} />}
          {n.pop === 'quake' && <QuakeAnswers game={game} act={act} />}
          {n.pop === 'mergerOrder' && <LetterAnswers game={game} act={act} />}
          {n.pop === 'lineTaken' && <TakingAnswers game={game} act={act} />}
          {n.pop === 'raidWarning' && <RaidAnswers game={game} act={act} />}
          {n.pop === 'bankRun' && <BankAnswers game={game} act={act} />}
          {n.pop === 'warLoan' && <WarLoanBook game={game} act={act} />}
          {n.pop === 'syndicate' && works && <SyndicateOffer game={game} act={act} works={works} />}
          {n.pop === 'abroad' && n.abroad && <AbroadOffer game={game} act={act} id={n.abroad} />}
          {n.pop === 'sultan' && <SultanTerms game={game} act={act} popup />}
          {n.pop === 'foreclosure' && n.railroad && <SaleBids game={game} act={act} railroad={n.railroad} />}
          {n.pop === 'defected' && n.boss && <Defection game={game} act={act} id={n.boss} />}
        </div>
        <div className="popup90-buttons">
          {!last ? (
            <button className="bevel primary" autoFocus onClick={onNext}>Next ({queue.length - 1} more)</button>
          ) : (
            <>
              <button className="bevel" autoFocus={!resumeSpeed} onClick={onNext}>{letGo ? 'Let him go' : 'Carry on, paused'}</button>
              {resumeSpeed > 0 && <button className="bevel primary" autoFocus onClick={onResume}>{morePending ? 'Review next notice' : `Carry on at ${SPEED_WORD[resumeSpeed] ?? 'speed'}`}</button>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** The menu of which events come as pictures. */
export function PopupSettings({ prefs, setPrefs, onClose }: { prefs: PopPrefs; setPrefs: (p: PopPrefs) => void; onClose: () => void }) {
  const groups = Object.keys(GROUP_LABEL) as PopGroup[];
  const flip = (g: PopGroup, on: boolean) => setPrefs({ ...prefs, off: on ? prefs.off.filter((x) => x !== g) : [...prefs.off, g] });
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="modal-back popup-back" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="popup90 popup90-settings" role="dialog" aria-modal="true" aria-labelledby="popup-settings-title">
        <div className="popup90-plate">
          <h2 id="popup-settings-title">Event Pictures</h2>
          <button type="button" className="popup90-gear" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="popup90-paper">
          <label className="check popup90-master" data-tip="Each picture stops the clock until you close it. Switched off, the news still comes over the tape and into the Gazette."><input type="checkbox" checked={prefs.on} onChange={(e) => setPrefs({ ...prefs, on: e.target.checked })} /> Show pictures for big events</label>
          <fieldset disabled={!prefs.on} className="popup90-groups">
            {groups.map((g) => (
              <label key={g} className="check">
                <input type="checkbox" checked={!prefs.off.includes(g)} onChange={(e) => flip(g, e.target.checked)} />
                <span><strong>{GROUP_LABEL[g]}</strong><span className="quiet small"> {GROUP_HINT[g]}</span></span>
              </label>
            ))}
            <label className="check"><input type="checkbox" checked={prefs.mineOnly} onChange={(e) => setPrefs({ ...prefs, mineOnly: e.target.checked })} /> <span><strong>Only events involving me</strong><span className="quiet small"> Leaves out the panics.</span></span></label>
          </fieldset>
        </div>
        <div className="popup90-buttons"><button className="bevel primary" onClick={onClose}>Done</button></div>
      </div>
    </div>
  );
}
