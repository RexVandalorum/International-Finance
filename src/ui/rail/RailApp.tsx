import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { isMania } from '../../sim/rail/era';
import { Ticker, useTickerPrefs } from './Ticker';
import { ReportModal, useReportEvery } from './Report';
import { REPORT_LABEL, reportDue } from '../../sim/rail/report';
import type { Network } from '../../sim/rail/network';
import { FloatWindow } from './FloatWindow';
import { Help, Icon, IconButton, TooltipLayer, type IconName } from './Icons';
import { routeMiles } from '../../sim/rail/network';
import { healFoundersBasis, navigationOpen, newRailGame, RAIL_SCENARIOS, worldOf, railNetWorth, railStep, type RailAction, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import { callRate } from '../../sim/rail/margin';
import { BossesPanel } from './BossesPanel';
import { grainWord, moneyWord } from '../../sim/rail/cycle';
import { formatDate, formatDollars } from '../format';
import { ClockControls, useClock } from './Clock';
import { EventPopup, PopupSettings, popsUp, usePopPrefs } from './EventPopup';
import { bridgeAskDay, claimDay, hasArrived, meetingDay, offerDay, wagesDay, warningDay, workAskDay } from './arrivals';
import { agentWordFor, AgentWordPopup, loadAgentWord } from './AgentWord';
import { arrived, Gazette, GazetteOptions, pauseFor, stampToday, useGazettePrefs } from './Gazette';
import { exchangeOf, exchangeWorth, weekOf } from '../../sim/rail/exchange';
import { businessWord, MarketDetail, moodWord, TOPIC_LABEL, type MarketTopic } from './MarketDetail';
import { arrestChance, CONTEMPT_FINE, judgmentDue, payProblem, quashCost, quashProblem, saleableAssets, shotChance, suitWinChance } from '../../sim/rail/legal';
import { DebatesPanel, LobbyPanel, NO_FORM, type ProjectForm } from './LobbyPanel';
import { RailDetail, RoadTools, Swatch } from './RailDetail';
import { RailMap, type MapMode, type MapRoads } from './RailMap';
import { IndustryDrawer, NO_INDUSTRY, picksSite, type IndustryPick } from './IndustryDrawer';
import { buildRoad, ConstructionDrawer, NO_PICK, pickCity, picksCities, trackPick, type BuildPick, type BuildTab } from './ConstructionMenu';
import { LegislaturesBody } from './LegislaturesPanel';
import { useLegisFloat } from './LegislatureMap';
import { StateDetail } from './StateDetail';
import { PoolsPanel } from './PoolsPanel';
import { charterOddsPenalty, loyaltyPenalty, notorietyPremium, notorietyWord } from '../../sim/rail/darkArts';
import { baronActive } from '../../sim/rail/rivals';
import { ShareList } from './ShareList';
import { HirePrompt } from './HirePrompt';
import type { Speed } from './Clock';
import { assignKey, DIGITS, hotkeysNow, useHotkeys, type KeyTarget } from './hotkeys';
import { pickShareView, shareViewName } from './shareColumns';
import { ShortfallModal } from './ShortfallModal';
import { MergerOfferModal } from './MergerOfferModal';
import { ReceiverWarningModal } from './ReceiverWarning';
import { liveWarnings } from '../../sim/rail/receiverWatch';
import { liveWageWarning, wageForecast } from '../../sim/rail/wagesWatch';
import { loadBankerLetters, wagesLetterWanted } from './BankerLetters';
import { WageWarningModal } from './WageWarning';
import { ClaimModal } from './ClaimModal';
import { openClaims } from '../../sim/rail/claims';
import { BankerNotice } from './BankerNotice';
import { overdrawn } from '../../sim/rail/shortfall';
import { WorksAskModal } from './WorksAsk';
import { BridgeAskModal } from './Crossings';
import { MeetingModal } from './MeetingModal';
import { adjourned, boardOpen, callsYou } from '../../sim/rail/board';
import { RoadText } from './RoadText';
import { Dock } from './Dock';
import { Biographies, GameMenu } from './GameMenu';
import { TitleScreen } from './TitleScreen';
import { ExchangePanel } from './ExchangePanel';
import { AgentsPanel } from './AgentsPanel';
import { standingWord } from './PersonalPanel';
import { standingTarget } from '../../sim/rail/personal';
import { BrokerPanel } from './BrokerPanel';
import { StreetPanel } from './StreetPanel';
import { StandingOrders } from './Orders';
import { EndGame } from './EndGame';
import { PersonalPanel } from './PersonalPanel';
import { ResizeHandle, usePanelWidth } from './PanelResize';
import { alertCount, alertItems, loadAlertPrefs, saveAlertPrefs, triggerOn, TRIGGERS, type AlertPrefs, type Drawer } from './alerts';
import { JumpBar, type Jump } from './Controls';
import { LendingDesk } from './LendingDesk';
import { heldRoadBonds } from './RailBonds';
import { TradeSizeBar } from './TradeSize';
import { SchemesList } from './SchemeDesk';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import { INDEPENDENT_COLOR, PLAYER_COLOR, type Controllers, type Selection } from './selection';

const SCENARIO_ID = 'trunk-lines-1865';
const SAVE_KEY = 'international-finance:rail:v6';
const TERRAIN_KEY = 'trunk-lines-terrain';
const VIEW_KEY = 'international-finance:rail:drawer';

/** Road windows that may be open at once. */
const MAX_ROAD_WINDOWS = 3;
interface RoadWin {
  id: string;
  /** Which of the three places on the screen it keeps. */
  slot: number;
  wake: number;
  /** Higher lies on top. */
  top: number;
}

const DRAWERS: { id: Drawer; label: string; key: string; icon: IconName }[] = [
  { id: 'gazette', label: 'Gazette', key: 'g', icon: 'newspaper' },
  { id: 'markets', label: 'Markets', key: 'm', icon: 'chart' },
  { id: 'railroads', label: 'Railroads', key: 'r', icon: 'engine' },
  { id: 'industry', label: 'Industry', key: 'i', icon: 'industry' },
  { id: 'construction', label: 'Construction', key: 'c', icon: 'shovel' },
  { id: 'politics', label: 'Politics', key: 'p', icon: 'lobby' },
  { id: 'agents', label: 'Agents', key: 'a', icon: 'agents' },
  { id: 'personal', label: 'Private life', key: 'l', icon: 'yours' },
];

/** The sections a long drawer's jump bar lists, top to bottom. */
function jumpsFor(drawer: Drawer, mania: boolean): Jump[] | undefined {
  if (drawer === 'politics') return [
    { icon: 'meeting', label: 'Debates', sel: '.debates' },
    { icon: 'law', label: 'The law', sel: '.legal' },
    { icon: 'lobby', label: 'Lobbying', sel: '.lobbyist' },
    { icon: 'charter', label: mania ? 'Parliament' : 'Legislatures', sel: '.legislatures' },
    { icon: 'join', label: 'Pools', sel: '.pools' },
  ];
  if (drawer === 'agents') return [
    { icon: 'agents', label: 'Your agents', sel: '.agents-sum' },
    { icon: 'chart', label: 'Your broker', sel: '.broker' },
    { icon: 'bank', label: 'Your banker', sel: '.loan-desk' },
  ];
  return undefined;
}

/** The keys, as the list of them shows. */
const SHORTCUTS: [string, string][] = [
  ['Space', 'Stop or start the clock'],
  ['↑  ↓', 'Faster, slower; slower than slow stops the clock'],
  ['G', 'Gazette'],
  ['R', 'Railroads'],
  ['I', 'Industry'],
  ['C', 'Construction'],
  ['P', 'Politics'],
  ['M', 'Markets'],
  ['L', 'Private life'],
  ['Q', 'The report'],
  ['W', 'Roll the open window up or down'],
  ['T', 'Terrain on or off'],
  ['Esc', 'Close the report, this list or the open window'],
  ['?', 'This list'],
  ['1 to 0', 'Yours to set: a railroad\'s window or a view of the share list'],
  ['Shift 1 to 0', 'Give that number to the railroad whose window is open'],
];

function Shortcuts({ onClose, name }: { onClose: () => void; name: (t: KeyTarget) => string | undefined }) {
  const mine = useHotkeys();
  const set = DIGITS.filter((d) => mine[d] && name(mine[d]!));
  return (
    <div className="modal-back" role="presentation" onClick={onClose}>
      <div className="modal shortcuts" role="dialog" aria-modal="true" aria-labelledby="keys-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="keys-title">Keyboard Shortcuts</h2>
        <dl>
          {SHORTCUTS.map(([k, what]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{what}</dd></div>)}
        </dl>
        {set.length > 0 && (
          <>
            <h3>Your Number Keys</h3>
            <dl>
              {set.map((d) => (
                <div key={d}><dt><kbd>{d}</kbd></dt><dd>{mine[d]!.kind === 'view' ? 'Share list: ' : ''}{name(mine[d]!)} <button className="link small" onClick={() => assignKey(d, null)}>Clear</button></dd></div>
              ))}
            </dl>
          </>
        )}
        <p className="quiet small">Set a number key from a railroad's window or from a view's editor in the share list. The keys do nothing while you are typing in a box.</p>
        <div className="modal-actions"><button className="primary" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

function loadSave(): RailGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? healFoundersBasis(JSON.parse(raw) as RailGameState) : null;
  } catch {
    return null;
  }
}

function writeSave(state: RailGameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable; the game still plays.
  }
}


const freshGame = () => newRailGame(SCENARIO_ID, Math.floor(Math.random() * 2 ** 32));

/** The railroad empire: the map fills the screen, with drawers for everything else. */
export function RailApp() {
  const [hadSave] = useState(() => !!loadSave());
  const [game, setGame] = useState<RailGameState>(() => loadSave() ?? freshGame());
  const { network } = worldOf(game);
  const scenario = network.scenario;
  const [selection, setSelection] = useState<Selection>(null);
  /** A road the share list should open out, when its window's Shares button sends you there. */
  const [shareOpen, setShareOpen] = useState<{ id: string; at: number } | null>(null);
  // A drawer is always open beside the map; only on a phone can it be put away.
  const [drawer, setDrawer] = useState<Drawer | null>('gazette');
  // The panels' widths, dragged by their inner edges and kept in this browser.
  const [drawerW, setDrawerW] = usePanelWidth('international-finance:rail:drawer-w', 420);
  const [wideW, setWideW] = usePanelWidth('international-finance:rail:wide-w', 1180);
  // Leave the map at least a strip of screen between the two panels.
  const fitDrawer = (w: number) => setDrawerW(Math.min(w, (typeof window === 'undefined' ? 1600 : window.innerWidth) - 300));
  const [mapMode, setMapMode] = useState<MapMode>('control');
  const [mapRoads, setMapRoads] = useState<MapRoads>('all');
  const [resources, setResources] = useState(true);
  const [legend, setLegend] = useState(true);
  const [terrainColor, setTerrainColor] = useState(() => {
    try {
      return localStorage.getItem(TERRAIN_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(TERRAIN_KEY, terrainColor ? 'on' : 'off');
    } catch {
      // Only a convenience.
    }
  }, [terrainColor]);
  const [seen, setSeen] = useState<Partial<Record<Drawer, number>>>({});
  const [alertPrefs, setAlertPrefs] = useState<AlertPrefs>(loadAlertPrefs);
  const setAlert = (id: string, on: boolean) => setAlertPrefs((p) => { const next = { ...p, [id]: on }; saveAlertPrefs(next); return next; });
  const [pick0, setPick] = useState<BuildPick>(NO_PICK);
  const [industryPick, setIndustryPick] = useState<IndustryPick>(NO_INDUSTRY);
  /** The lobbyist's special-projects form, and whether a map click picks its state. */
  const [lobbyForm, setLobbyForm] = useState<ProjectForm>(NO_FORM);
  const [lobbyPicking, setLobbyPicking] = useState(false);

  useEffect(() => writeSave(game), [game]);
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, drawer ?? 'none');
    } catch {
      // Only a convenience.
    }
  }, [drawer]);
  const turn = game.worthHistory.length;
  // What raised a tab's bubble, kept at the top of the tab when you open it.
  const [fresh, setFresh] = useState<{ drawer: Drawer; turn: number; items: RailNews[] } | null>(null);
  useEffect(() => {
    if (!drawer || seen[drawer] === turn) return;
    const items = drawer === 'gazette' ? [] : alertItems(arrived(game.news, clock.day), drawer, alertPrefs);
    setFresh(items.length ? { drawer, turn, items } : null);
    setSeen((s) => ({ ...s, [drawer]: turn }));
  }, [drawer, turn]);

  const act = (a: RailAction) => setGame((g) => {
    const next = stampToday(railStep(g, a), clock.day);
    // A company you have just chartered asks for its officers at once.
    if (a.type === 'found' && next !== g) {
      const id = `own-${g.nextId}`;
      queueMicrotask(() => setToStaff((q) => (q.some((s) => s.id === id) ? q : [...q, { id, settled: false }])));
    }
    return next;
  });
  // The month settles itself when the clock runs out its last day; there is no settling it early.
  const settle = () => setGame((g) => (g.finished ? g : railStep(g, { type: 'endTurn' })));
  const clock = useClock({ year: game.year, month: game.month, finished: game.finished, onMonthEnd: settle });
  const [gazettePrefs, setGazettePrefs] = useGazettePrefs();
  const [tickerPrefs, setTickerPrefs] = useTickerPrefs();
  // The report comes at the turn of the month, quarter or year, and stops the clock.
  const [reportEvery, setReportEvery] = useReportEvery();
  const [report, setReport] = useState(false);
  const reported = useRef(turn);
  /** The speed the clock ran at before the report stopped it. */
  const reportResume = useRef<number>(0);
  useEffect(() => {
    if (reported.current === turn) return;
    reported.current = turn;
    if (reportDue(game, reportEvery)) {
      reportResume.current = clock.speed;
      clock.pause();
      setReport(true);
    }
  }, [turn]);
  // News of a kind the Gazette's options pause for stops the clock on the day it comes in, once.
  const pausedOn = useRef('');
  useEffect(() => {
    if (!clock.speed) return;
    const at = `${turn}:${clock.day}`;
    if (pausedOn.current === at) return;
    if (pauseFor(game.news, clock.day, gazettePrefs, game, network)) {
      pausedOn.current = at;
      clock.pause();
    }
  }, [clock.day, turn]);
  // The biggest news comes as a picture, on the day it arrives, and stops the clock.
  const [popPrefs, setPopPrefs] = usePopPrefs();
  const [popQueue, setPopQueue] = useState<RailNews[]>([]);
  const [popSettings, setPopSettings] = useState(false);
  const popResume = useRef<number>(0);
  const popSeen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const key = (n: RailNews) => `${turn}|${n.text}`;
    const now = game.finished ? game.news : arrived(game.news, clock.day);
    const seen = popSeen.current;
    // A game just opened shows nothing it already had.
    if (!seen) {
      popSeen.current = new Set(now.map(key));
      return;
    }
    const fresh = now.filter((n) => n.pop && !seen.has(key(n)));
    for (const n of fresh) seen.add(key(n));
    const show = fresh.filter((n) => popsUp(n, popPrefs));
    if (!show.length) return;
    if (!popQueue.length) popResume.current = clock.speed;
    clock.pause();
    setPopQueue((q) => [...q, ...show]);
  }, [clock.day, turn, game.news.length]);
  // Word from a man whose box is ticked in the Agents drawer comes up in a window, on the day it arrives, and stops the clock.
  const [wordQueue, setWordQueue] = useState<RailNews[]>([]);
  const wordResume = useRef<number>(0);
  const wordOn = useRef('');
  useEffect(() => {
    if (!clock.speed || game.finished) return;
    const at = `${turn}:${clock.day}`;
    if (wordOn.current === at) return;
    wordOn.current = at;
    const show = agentWordFor(game.news, clock.day, loadAgentWord());
    if (!show.length) return;
    if (!wordQueue.length) wordResume.current = clock.speed;
    clock.pause();
    setWordQueue((q) => [...q, ...show]);
  }, [clock.day, turn]);
  // The commodity pits trade every week.
  useEffect(() => {
    const week = weekOf(clock.day);
    if (week > (game.exchange?.week ?? 0)) act({ type: 'exchangeWeek', week });
  }, [clock.day]);
  const worth = railNetWorth(game);
  const controllers: Controllers = useMemo(() => Object.fromEntries(Object.entries(game.companies).map(([id, c]) => [id, c.controller])), [game.companies]);
  // A road newly won or founded: offer to fill its offices.
  const [toStaff, setToStaff] = useState<{ id: string; settled: boolean }[]>([]);
  const staffTurn = useRef(turn);
  const mineNow = controlledBy(game, PLAYER).filter((id) => game.companies[id]!.receivership === 0);
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const prev = known.current;
    known.current = new Set(mineNow);
    if (!prev) return;
    const won = mineNow.filter((id) => !prev.has(id) && Object.keys(game.companies[id]!.execs ?? {}).length < 5);
    // Won at the month's settlement, or just now by something you did at your desk.
    const settled = staffTurn.current !== turn;
    if (won.length) setToStaff((q) => [...q, ...won.filter((id) => !q.some((s) => s.id === id)).map((id) => ({ id, settled }))]);
  }, [mineNow.join(',')]);
  useEffect(() => {
    staffTurn.current = turn;
  }, [turn]);
  // A road you take at your desk is offered for staffing at once. One won at the month's settlement
  // waits for the day the news of it comes in.
  const newsDay = (id: string) => {
    const rr = network.railroads.get(id);
    const days = game.news.filter((x) => x.kind === 'control' && (x.railroad === id || (!!rr && (x.text.includes(rr.name) || x.text.includes(rr.short))))).map((x) => x.day ?? 1);
    return days.length ? Math.min(...days) : 1;
  };
  const staffing = toStaff.find((s) => game.companies[s.id]?.controller === PLAYER && (!s.settled || hasArrived(game, newsDay(s.id), clock.day)))?.id;
  useEffect(() => {
    if (staffing) clock.pause();
  }, [staffing]);
  // The annual meetings of the month call you in, each road unless you have told it not to, each on the day its call comes, one after another, once the report and any new officers are dealt with.
  const [meetings, setMeetings] = useState<string[]>([]);
  const metTurn = useRef(turn);
  useEffect(() => {
    if (metTurn.current === turn) return;
    metTurn.current = turn;
    setMeetings(Object.keys(game.companies).filter((id) => boardOpen(game, id) && callsYou(game, id)));
  }, [turn]);
  // An adjourned meeting stays up to show its minutes until you close it.
  const meeting = !report && !staffing ? meetings.find((id) => adjourned(game, id) || (boardOpen(game, id) && hasArrived(game, meetingDay(game, id), clock.day))) : undefined;
  useEffect(() => {
    if (meeting) clock.pause();
  }, [meeting]);
  // Overdrawn: the clock stops until your banker is satisfied.
  const owing = overdrawn(game);
  useEffect(() => {
    if (owing) clock.pause();
  }, [owing]);
  const myMiles = controlledBy(game, PLAYER).reduce((s, id) => s + routeMiles(network.railroads.get(id)!), 0);
  const start = game.worthHistory[0] ?? scenario.startingCash;
  const bubble = (d: Drawer) => (drawer !== d && seen[d] !== turn ? alertCount(arrived(game.news, clock.day), d, alertPrefs) : 0);
  // A name clicked anywhere opens its window, and unrolls the window if it was rolled up.
  const [wake, setWake] = useState(0);
  // Up to three road windows stay open at once; the last one picked lies on top.
  const [roads, setRoads] = useState<RoadWin[]>([]);
  const wakes = useRef(1000);
  const select = (s: Selection) => {
    setSelection(s);
    if (!s) return;
    if (s.kind !== 'railroad') {
      setWake((n) => n + 1);
      return;
    }
    const w = ++wakes.current;
    setRoads((list) => {
      const open = list.find((x) => x.id === s.id);
      if (open) return list.map((x) => (x === open ? { ...x, wake: w, top: w } : x));
      // A fourth window takes the place of the one longest left alone.
      const kept = list.length >= MAX_ROAD_WINDOWS ? list.filter((x) => x !== [...list].sort((a, b) => a.top - b.top)[0]) : list;
      const slot = [0, 1, 2].find((n) => !kept.some((x) => x.slot === n)) ?? 0;
      return [...kept, { id: s.id, slot, wake: w, top: w }];
    });
  };
  const frontRoad = (id: string) => {
    // Raised by its place in the stack, not by moving it, so a drag that starts here carries on.
    setRoads((list) => {
      const most = Math.max(...list.map((x) => x.top));
      return list.find((x) => x.id === id)?.top === most ? list : list.map((x) => (x.id === id ? { ...x, top: ++wakes.current } : x));
    });
    if (selection?.kind !== 'railroad' || selection.id !== id) setSelection({ kind: 'railroad', id });
  };
  const closeRoad = (id: string) => {
    const rest = roads.filter((x) => x.id !== id);
    setRoads(rest);
    const next = [...rest].sort((a, b) => b.top - a.top)[0];
    if (selection?.kind === 'railroad' && selection.id === id) setSelection(next ? { kind: 'railroad', id: next.id } : null);
  };
  /** The road window on top of those not sent to the dock. */
  const topRoad = () => [...roads].sort((x, y) => y.top - x.top).find((x) => !document.getElementById(`road-win-${x.id}`)?.hidden)?.id;
  const goTo = (d: Drawer, r: string, tab?: BuildTab) => {
    if (d === 'construction') setPick({ ...NO_PICK, road: r, tab: tab ?? 'track' });
    if (d === 'railroads') setShareOpen({ id: r, at: Date.now() });
    setDrawer(d);
  };
  // The share list may cover the whole screen, and stop the clock while it does.
  const [cover, setCover] = useState(false);
  // The stock list in Markets, expanded, widens its drawer as the Railroads drawer is wide.
  const [wideMarkets, setWideMarkets] = useState(false);
  const stoppedFor = useRef<Speed | null>(null);
  const onCover = (on: boolean, pause: boolean) => {
    setCover(on);
    if (on && pause) {
      if (clock.speed) {
        stoppedFor.current = clock.speed;
        clock.pause();
      }
    } else if (stoppedFor.current) {
      clock.play(stoppedFor.current);
      stoppedFor.current = null;
    }
  };
  const [keys, setKeys] = useState(false);
  const [billsLater, setBillsLater] = useState(-1);
  const [bios, setBios] = useState(false);
  /** The summing up, shown once when the scenario ends and again on request. */
  const [endShown, setEndShown] = useState<number | null>(null);
  const ending = game.finished && endShown !== game.worthHistory.length;
  /** Choosing who to play: at the first visit, or from the Game menu. */
  const [setup, setSetup] = useState<'first' | 'menu' | 'main' | null>('first');
  // An officer's request for money for works: it stops the clock on the day it comes in, and once a month after until you answer it or say later.
  // Every request, offer, claim and warning below waits for its own day of the month: nothing made at the settlement comes up all at once.
  const here = (due: number) => hasArrived(game, due, clock.day);
  const [asksLater, setAsksLater] = useState(-1);
  const [offersLater, setOffersLater] = useState(-1);
  const [claimsLater, setClaimsLater] = useState(-1);
  const workAsk = asksLater !== turn && !report && !meeting && !staffing && !setup && !ending && !game.shortfall ? game.worksAsks?.find((a) => here(workAskDay(game, a))) : undefined;
  // A bridge lost or a ferry to replace: the engineers' other kind of request, after any for works.
  const bridgeAsk = asksLater !== turn && !workAsk && !report && !meeting && !staffing && !setup && !ending && !game.shortfall ? game.bridgeAsks?.find((a) => here(bridgeAskDay(game, a))) : undefined;
  const mergerOffer = offersLater !== turn && !report && !meeting && !staffing && !setup && !ending && !game.shortfall && !workAsk && !bridgeAsk && !game.finished ? game.mergerOffers?.find((o) => here(offerDay(game, o))) : undefined;
  const claimNow = claimsLater !== turn && !report && !meeting && !staffing && !setup && !ending && !game.shortfall && !workAsk && !bridgeAsk && !mergerOffer && !game.finished ? openClaims(game).find((c) => here(claimDay(game, c))) : undefined;
  const claimUp = !!claimNow;
  // The treasurer's warning that a road will go to a receiver at the month's end: it stops the clock, one road at a time.
  const [warnsDone, setWarnsDone] = useState<{ turn: number; ids: string[] }>({ turn: -1, ids: [] });
  const receiverWarn = !report && !meeting && !staffing && !setup && !ending && !game.shortfall && !workAsk && !bridgeAsk && !mergerOffer && !claimUp ? liveWarnings(game).find((w) => here(warningDay(game, w)) && !(warnsDone.turn === turn && warnsDone.ids.includes(w.railroad))) : undefined;
  const doneWarn = (id: string) => setWarnsDone((d) => ({ turn, ids: d.turn === turn ? [...d.ids, id] : [id] }));
  // The banker's warning that your cash will not meet your men's wages at the month's end: it stops the clock too, once a month.
  const [wagesLater, setWagesLater] = useState(-1);
  const wageWarn = wagesLater !== turn && !report && !meeting && !staffing && !setup && !ending && !game.shortfall && !overdrawn(game) && !workAsk && !bridgeAsk && !mergerOffer && !claimUp && !receiverWarn && !!liveWageWarning(game) && here(wagesDay(game)) && (() => { const f = wageForecast(game); return wagesLetterWanted(loadBankerLetters(), f.bills, f.gap); })();
  const askKey = workAsk ? `${workAsk.railroad}:${workAsk.city}:${workAsk.kind}` : bridgeAsk ? `${bridgeAsk.railroad}:${bridgeAsk.from}:${bridgeAsk.to}:${bridgeAsk.river}` : '';
  useEffect(() => {
    if (askKey) clock.pause();
  }, [askKey]);
  // A baron's offer for one of your roads wants an answer this month, so it stops the clock too.
  const offerKey = mergerOffer ? `offer:${mergerOffer.id}` : '';
  useEffect(() => {
    if (offerKey) clock.pause();
  }, [offerKey]);
  // So does a debt unpaid, once for each claim that comes up.
  const claimKey = claimNow ? `claim:${claimNow.id}` : '';
  useEffect(() => {
    if (claimKey) clock.pause();
  }, [claimKey]);
  const wagesKey = wageWarn ? `wages:${turn}` : '';
  useEffect(() => {
    if (wagesKey) clock.pause();
  }, [wagesKey]);
  const warnKey = receiverWarn ? `receiver:${turn}:${receiverWarn.railroad}` : '';
  useEffect(() => {
    if (warnKey) clock.pause();
  }, [warnKey]);
  // A market opened from the Conditions boxes, in a window of its own.
  const [marketTopic, setMarketTopic] = useState<MarketTopic | null>(null);
  const [legisFloat, setLegisFloat] = useLegisFloat();
  const [marketWake, setMarketWake] = useState(0);
  // Years the barons play before you arrive, while they are being played.
  const [warming, setWarming] = useState(0);
  /** A new or loaded game: forget the old one's selection and the roads it had won. */
  const replaceGame = (g: RailGameState) => {
    known.current = null;
    popSeen.current = null;
    setPopQueue([]);
    reported.current = g.worthHistory.length;
    setReport(false);
    setToStaff([]);
    setMeetings([]);
    metTurn.current = g.worthHistory.length;
    setSelection(null);
    setRoads([]);
    setGame(healFoundersBasis(g));
  };
  // A road bought by another of yours is gone: its panel goes with it.
  useEffect(() => {
    if (selection?.kind === 'railroad' && !network.railroads.has(selection.id)) setSelection(null);
    if (roads.some((x) => !network.railroads.has(x.id))) setRoads((list) => list.filter((x) => network.railroads.has(x.id)));
  }, [network, selection, roads]);
  const pick = trackPick(network, game, pick0);
  const road = buildRoad(game, pick);
  const picking = drawer === 'construction' && picksCities(pick, road);
  const pickingSite = drawer === 'industry' && picksSite(game, industryPick);
  const onMapSelect = (s: Selection) => {
    if (lobbyPicking && s?.kind === 'city') {
      const st = network.cities.get(s.id)?.state;
      if (st) setLobbyForm({ ...lobbyForm, body: st, project: undefined, focus: Date.now() });
      setLobbyPicking(false);
      setDrawer('politics');
    } else if (picking && s?.kind === 'city') setPick(pickCity({ ...pick, road }, s.id));
    else if (pickingSite && s?.kind === 'city') setIndustryPick({ ...industryPick, company: 'new', city: s.id });
    else select(s);
  };

  /** What a number key, or its chip on the dock, opens. */
  const goToKey = (t: KeyTarget) => {
    if (t.kind === 'railroad' && network.railroads.has(t.id)) select({ kind: 'railroad', id: t.id });
    else if (t.kind === 'view' && pickShareView(t.id)) setDrawer('railroads');
  };

  // Keys for the drawers and the buttons used most. The clock keeps its own: space and 1 to 3.
  const keyed = useRef<(e: KeyboardEvent) => void>(() => {});
  keyed.current = (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName))) return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') {
      if (keys) setKeys(false);
      else if (report) setReport(false);
      else if (topRoad()) closeRoad(topRoad()!);
      else if (selection && selection.kind !== 'railroad') setSelection(null);
      else return;
      e.preventDefault();
      return;
    }
    if (k === '?' || (k === '/' && e.shiftKey)) {
      setKeys((v) => !v);
      e.preventDefault();
      return;
    }
    // A dialog that wants an answer takes no other keys.
    if (setup || ending || meeting || staffing || keys || workAsk || bridgeAsk || mergerOffer || claimUp || receiverWarn || overdrawn(game) || (game.shortfall && billsLater !== turn)) return;
    const digit = /^Digit\d$/.test(e.code) ? e.code.slice(5) : '';
    if (digit && !report) {
      if (e.shiftKey) {
        if (selection?.kind === 'railroad') assignKey(digit, { kind: 'railroad', id: selection.id });
      } else {
        const t = hotkeysNow()[digit];
        if (t) goToKey(t);
      }
      e.preventDefault();
      return;
    }
    if (k === 'q' && !game.finished) {
      if (!report) {
        reportResume.current = clock.speed;
        clock.pause();
      }
      setReport(!report);
    } else if (report) {
      return;
    } else if (k === 't') {
      setTerrainColor((v) => !v);
    } else if (k === 'w' && selection) {
      document.querySelector<HTMLButtonElement>(`#${selection.kind === 'railroad' ? `road-win-${selection.id}` : 'detail-win'} .float-min`)?.click();
    } else {
      const d = DRAWERS.find((x) => x.key === k);
      if (!d) return;
      setDrawer(d.id);
    }
    e.preventDefault();
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => keyed.current(e);
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  const content: Record<Drawer, () => ReactNode> = {
    railroads: () => <ShareList network={network} game={game} act={act} selection={selection} onSelect={select} onCover={onCover} expand={shareOpen} />,
    industry: () => <IndustryDrawer network={network} game={game} act={act} pick={industryPick} setPick={setIndustryPick} />,
    construction: () => <ConstructionDrawer network={network} game={game} act={act} onSelect={select} pick={pick} setPick={setPick} />,
    politics: () => <PoliticsDrawer network={network} game={game} act={act} onSelect={select} form={lobbyForm} setForm={setLobbyForm} picking={lobbyPicking} onPickMap={() => setLobbyPicking(!lobbyPicking)} />,
    markets: () => (
      <MarketsDrawer network={network} selection={selection} onSelect={select} game={game} act={act} onCover={onCover} onWide={setWideMarkets} top={<>
        <AlertMenu drawer="markets" prefs={alertPrefs} setAlert={setAlert} />
        <MarketConditions game={game} topic={marketTopic} onTopic={(t) => { setMarketTopic(marketTopic === t ? null : t); setMarketWake((w) => w + 1); }} />
      </>} />
    ),
    agents: () => <AgentsPanel game={game} act={act} onPolitics={() => { setDrawer('politics'); setLobbyForm({ ...lobbyForm, focus: Date.now() }); }} />,
    personal: () => <PersonalPanel network={network} game={game} act={act} />,
    gazette: () => <Gazette game={game} network={network} day={clock.day} prefs={gazettePrefs} setPrefs={setGazettePrefs} onSelect={select} />,
  };

  const showDetail = !!selection && selection.kind !== 'railroad';
  const jumps = drawer ? jumpsFor(drawer, isMania(game.scenarioId)) : undefined;
  return (
    <div className="desk map-first">
      <TooltipLayer />
      <header className="topbar">
        <GameMenu game={game} onNew={() => setSetup('menu')} onLoad={replaceGame} onBiographies={() => setBios(true)} onPictures={() => setPopSettings(true)} onMain={() => { clock.pause(); setSetup('main'); }} />
        <div className="brand">
          <h1>The Iron Barons</h1>
          <p className="kicker">{scenario.region} · {scenario.name}</p>
        </div>
        <div className="dateline-wrap">
          <p className="dateline">{game.finished ? 'The game is over' : `${clock.day} ${formatDate(game.year, game.month)}`}</p>
          {!game.finished && <div className="month-progress" aria-hidden="true"><span style={{ width: `${(100 * (clock.day - 1)) / clock.days}%` }} /></div>}
        </div>
        <dl className="stats">
          <div data-tip={`Cash in hand ${formatDollars(game.cash)}`}><dt><Icon name="pay" /><span className="sr-only">Cash</span></dt><dd>{formatDollars(game.cash)}</dd></div>
          <div data-tip={`Miles you control: ${myMiles.toLocaleString('en-US')}`}><dt><Icon name="route" /><span className="sr-only">Miles you control</span></dt><dd>{myMiles.toLocaleString('en-US')}</dd></div>
          <div data-tip={`Net worth ${formatDollars(worth)} (start ${formatDollars(start)})`}><dt><Icon name="chart" /><span className="sr-only">Net worth</span></dt><dd className={worth < start ? 'down' : ''}>{formatDollars(worth)}</dd></div>
          {game.personal && (
            <div className="notoriety-stat society-stat" data-tip={`Society: ${standingWord(game.personal.standing)}, standing ${Math.round(game.personal.standing)} of 100, heading for ${Math.round(standingTarget(game))}. Houses, amusements, a family and good works raise it; a bad name pulls it down.`}>
              <dt><Icon name="tophat" /><span className="sr-only">Society standing</span></dt>
              <dd>{standingWord(game.personal.standing)}</dd>
              <div className="progress notoriety-bar society-bar" role="img" aria-label={`Standing ${Math.round(game.personal.standing)} out of 100`}><span style={{ width: `${game.personal.standing}%` }} /></div>
            </div>
          )}
          <div className="notoriety-stat" data-tip={`Notoriety: ${notorietyEffects(game)}`}>
            <dt><Icon name="mask" /><span className="sr-only">Notoriety</span></dt>
            <dd className={game.notoriety >= 50 ? 'down' : ''}>{notorietyWord(game.notoriety)}<Help topic="notoriety" /></dd>
            <div className="progress notoriety-bar" role="img" aria-label={`Notoriety ${Math.round(game.notoriety)} out of 100`}><span style={{ width: `${game.notoriety}%` }} /></div>
          </div>
        </dl>
        {game.finished ? (
          <div className="end-buttons">
            <button className="secondary" onClick={() => setEndShown(null)}>The summing up</button>
            <button className="primary" onClick={() => setSetup('menu')}>Start a new game</button>
          </div>
        ) : (
          <ClockControls clock={clock} />
        )}
      </header>
      <Ticker key={game.scenarioId} game={game} network={network} day={clock.day} prefs={tickerPrefs} setPrefs={setTickerPrefs} onSelect={select} />
      <div className="tab-row">
        <Dock network={network} game={game} onTarget={goToKey} />
        {!game.finished && <IconButton icon="ledger" className="report-open" label={`${REPORT_LABEL[reportEvery]} report`} tip={`${REPORT_LABEL[reportEvery]} report: your own account and each road you run (Q)`} onClick={() => { reportResume.current = clock.speed; clock.pause(); setReport(true); }} />}
        <IconButton icon="keyboard" className="keys-open" label="Keyboard shortcuts" tip="Keyboard shortcuts (?)" onClick={() => setKeys(true)} />
      </div>
      {report && !setup && !ending && <ReportModal game={game} every={reportEvery} setEvery={setReportEvery} onClose={() => setReport(false)} onSelect={select}
        resumeSpeed={reportResume.current} onResume={() => { setReport(false); clock.play(reportResume.current as Speed); }}
        gazettePrefs={gazettePrefs} setGazettePrefs={setGazettePrefs} />}
      {popQueue.length > 0 && !setup && (
        <EventPopup game={game} act={act} queue={popQueue} resumeSpeed={popResume.current} onSettings={() => setPopSettings(true)}
          onNext={() => setPopQueue((q) => q.slice(1))}
          onResume={() => { setPopQueue([]); if (wordQueue.length) wordResume.current = popResume.current; else clock.play(popResume.current as Speed); }} />
      )}
      {wordQueue.length > 0 && !popQueue.length && !setup && (
        <AgentWordPopup queue={wordQueue} resumeSpeed={wordResume.current}
          onNext={() => setWordQueue((q) => q.slice(1))}
          onResume={() => { setWordQueue([]); clock.play(wordResume.current as Speed); }} />
      )}
      {popSettings && <PopupSettings prefs={popPrefs} setPrefs={setPopPrefs} onClose={() => setPopSettings(false)} />}
      {bios && <Biographies network={network} scenario={network.scenario} onClose={() => setBios(false)} />}
      {ending && !setup && (
        <EndGame network={network} game={game}
          onPlayOn={() => { setEndShown(null); setGame((g) => railStep(g, { type: 'playOn' })); }}
          onNew={() => { setEndShown(game.worthHistory.length); setSetup('menu'); }}
          onClose={() => setEndShown(game.worthHistory.length)} />
      )}
      {setup && (
        <TitleScreen scenarios={RAIL_SCENARIOS} start={setup === 'menu' ? 'new' : 'home'} canContinue={hadSave || setup !== 'first'} current={game}
          onContinue={() => setSetup(null)} onCancel={setup === 'first' ? undefined : () => setSetup(null)}
          onLoad={(g) => { replaceGame(g); setSetup(null); }}
          onStart={(id, o) => {
            const start = () => { replaceGame(newRailGame(id, Math.floor(Math.random() * 2 ** 32), o)); setSetup(null); setWarming(0); };
            const years = (o.sandbox?.startYear ?? 0) - (o.sandbox?.calendar ?? o.sandbox?.startYear ?? 0);
            // A long head start takes a while to play out: say so before the page goes quiet.
            if (years >= 2) {
              setWarming(years);
              setTimeout(start, 60);
            } else start();
          }} />
      )}
      {warming > 0 && (
        <div className="modal-back" role="status">
          <div className="modal"><h2>The Barons Are at Work</h2><p>{warming} years pass on the Street before you arrive. This takes a few moments.</p></div>
        </div>
      )}
      {meeting && !setup && !ending && (
        <MeetingModal key={meeting} network={network} game={game} railroad={meeting} act={act} onSelect={select} waiting={meetings.filter((id) => id !== meeting && boardOpen(game, id)).length} onDone={() => setMeetings((q) => q.filter((id) => id !== meeting))} />
      )}
      {overdrawn(game) && !setup && !ending && <BankerNotice network={network} game={game} act={act} />}
      {game.shortfall && billsLater !== turn && !report && !meeting && !staffing && !setup && !ending && (
        <ShortfallModal network={network} game={game} act={act} onLater={() => setBillsLater(turn)} />
      )}
      {workAsk && !keys && (
        <WorksAskModal key={askKey} network={network} game={game} ask={workAsk} act={act} onLater={() => setAsksLater(turn)} />
      )}
      {bridgeAsk && !keys && (
        <BridgeAskModal key={askKey} network={network} game={game} ask={bridgeAsk} act={act} onLater={() => setAsksLater(turn)} />
      )}
      {mergerOffer && !keys && <MergerOfferModal key={mergerOffer.id} game={game} offer={mergerOffer} act={act} onLater={() => setOffersLater(turn)} />}
      {receiverWarn && !keys && (
        <ReceiverWarningModal key={warnKey} game={game} warning={receiverWarn} act={act} onBuild={() => { doneWarn(receiverWarn.railroad); goTo('construction', receiverWarn.railroad); }} onLater={() => doneWarn(receiverWarn.railroad)} />
      )}
      {wageWarn && !keys && <WageWarningModal key={wagesKey} network={network} game={game} act={act} onLater={() => setWagesLater(turn)} />}
      {claimNow && <ClaimModal key={claimNow.id} game={game} claim={claimNow} act={act} onLater={() => setClaimsLater(turn)} />}
      {keys && <Shortcuts onClose={() => setKeys(false)} name={(t) => (t.kind === 'railroad' ? network.railroads.get(t.id)?.name : shareViewName(t.id))} />}
      {staffing && !report && (
        <HirePrompt key={staffing} game={game} railroad={staffing} name={network.railroads.get(staffing)!.name} act={act} onDone={() => setToStaff((q) => q.filter((s) => s.id !== staffing))} />
      )}

      <div
        className={`stage${drawer ? ' with-drawer' : ''}${drawer === 'railroads' || (drawer === 'markets' && (wideMarkets || cover)) ? ' wide-drawer' : ''}${drawer === 'markets' && (wideMarkets || cover) ? ' markets-wide' : ''}${cover && (drawer === 'railroads' || drawer === 'markets') ? ' cover-drawer' : ''}`}
        style={{ '--drawer-w': `${drawerW}px`, '--wide-w': `${wideW}px` } as CSSProperties}
      >
        <nav className="drawer-rail" aria-label="Drawers">
          {DRAWERS.map((d) => {
            const n = bubble(d.id);
            const label = d.id === 'railroads' && isMania(game.scenarioId) ? 'Railways' : d.label;
            return (
              <button key={d.id} type="button" className={drawer === d.id ? 'active' : ''} aria-pressed={drawer === d.id} aria-keyshortcuts={d.key} aria-label={label}
                data-tip={`${label} (${d.key.toUpperCase()})`} onClick={() => setDrawer(drawer === d.id ? null : d.id)}>
                <Icon name={d.icon} size={20} />
                <span className="rail-word" aria-hidden="true">{label}</span>
                {n > 0 && <span className="badge-count" aria-label={`${n} new`}>{n}</span>}
              </button>
            );
          })}
        </nav>

        {drawer && (
          <aside className="drawer" aria-label={DRAWERS.find((d) => d.id === drawer)!.label}>
            <button className="close" aria-label="Close drawer" onClick={() => setDrawer(null)}>×</button>
            {drawer === 'gazette' ? (
              <GazetteOptions prefs={gazettePrefs} setPrefs={setGazettePrefs}
                bubble={triggerOn(alertPrefs, TRIGGERS.find((t) => t.id === 'news')!)} setBubble={(on) => setAlert('news', on)} />
            ) : (
              drawer === 'markets' ? null : jumps ? (
                <div className="drawer-top">
                  {drawer !== 'personal' && <AlertMenu drawer={drawer} prefs={alertPrefs} setAlert={setAlert} />}
                  <JumpBar jumps={jumps} />
                </div>
              ) : drawer === 'personal' ? null : <AlertMenu drawer={drawer} prefs={alertPrefs} setAlert={setAlert} />
            )}
            {fresh?.drawer === drawer && fresh.turn === turn && (
              <section className="alert-fresh" aria-label="New this month">
                <div className="alert-fresh-head">
                  <span className="badge-count static">{fresh.items.length}</span>
                  <strong>New this month</strong>
                  <button className="link" onClick={() => setFresh(null)}>Dismiss</button>
                </div>
                <ul className="plain">
                  {fresh.items.map((n, i) => <li key={i}><RoadText text={n.text} network={network} onSelect={select} /></li>)}
                </ul>
              </section>
            )}
            {content[drawer]()}
          </aside>
        )}
        {drawer && (drawer === 'railroads'
          ? <ResizeHandle side="left" width={wideW} setWidth={setWideW} label="Drag to widen or narrow the share list" reset={1180} />
          : <ResizeHandle side="left" width={drawerW} setWidth={fitDrawer} label="Drag to widen or narrow the drawer" reset={420} />)}

        <main className="map-stage">
          <RailMap fill network={network} selection={selection} route={null} onSelect={onMapSelect} pick={pickingSite ? { road: '', from: industryPick.city, to: '', via: [], spur: false } : picking ? ({ road, from: pick.tab === 'track' ? pick.from : pick.city, to: pick.tab === 'track' ? pick.to : '', via: pick.tab === 'track' ? pick.via ?? [] : [], spur: pick.tab === 'track' && !!pick.spur }) : undefined} mode={mapMode} density={game.density} controllers={controllers} projects={game.projects} midMonth={clock.day > 15} roads={mapRoads} terrainColor={terrainColor} resources={resources} grown={game.cityGrowth?.index} />
          <div className="map-tools" role="toolbar" aria-label="Map controls" aria-orientation="vertical">
            <div className="tool-group" role="group" aria-label="Map view">
              <MapTool icon="control" on={mapMode === 'control'} label="Who controls" tip="Color each road by who controls it" onClick={() => setMapMode('control')} />
              <MapTool icon="traffic" on={mapMode === 'traffic'} label="Traffic" tip="Draw each road as wide as its traffic" onClick={() => setMapMode('traffic')} />
            </div>
            <div className="tool-group" role="group" aria-label="Roads shown">
              <MapTool icon="allRoads" on={mapRoads === 'all'} label="All roads" tip="Show every road" onClick={() => setMapRoads('all')} />
              <MapTool icon="yours" on={mapRoads === 'mine'} label="Your roads" tip="Show only the roads you control" onClick={() => setMapRoads('mine')} />
              <MapTool icon="rivals" on={mapRoads === 'rivals'} label="Rivals' roads" tip="Show only your rivals' roads" onClick={() => setMapRoads('rivals')} />
            </div>
            <div className="tool-group" role="group" aria-label="Layers">
              <MapTool icon="terrain" on={terrainColor} label="Terrain" tip="Show the mountains, prairie and woods" onClick={() => setTerrainColor(!terrainColor)} />
              <MapTool icon="resources" on={resources} label="Resources" tip="Mark each city's mines and works, mills, ports, grain and livestock" onClick={() => setResources(!resources)} />
              <MapTool icon="legend" on={legend} label="Legend" tip="Show which color belongs to which baron" onClick={() => setLegend(!legend)} />
            </div>
          </div>
          <div className="map-chrome bottom">
            {mapMode === 'control' ? (legend && <MapKey game={game} />) : <p className="quiet small map-note">Line width is last month's tons and passengers.</p>}
          </div>
        </main>

        {marketTopic && (
          <FloatWindow title={TOPIC_LABEL[marketTopic]} onClose={() => setMarketTopic(null)} wake={marketWake} storeKey="market" start={{ x: 40, y: 40 }}>
            <MarketDetail game={game} topic={marketTopic} />
          </FloatWindow>
        )}
        {legisFloat && (
          <FloatWindow title={isMania(game.scenarioId) ? 'Parliament' : 'The Legislatures'} onClose={() => setLegisFloat(false)} storeKey="legislatures" start={{ x: 40, y: 60 }}>
            <LegislaturesBody network={network} game={game} act={act} onSelect={select} onProject={(f) => { setLobbyForm(f); setDrawer('politics'); }} />
          </FloatWindow>
        )}
        {showDetail && (
          <FloatWindow title={selectionTitle(network, selection)} onClose={() => setSelection(null)} wake={wake} domId="detail-win">
            {selection?.kind === 'state' ? (
              <StateDetail network={network} game={game} name={selection.id} act={act} onSelect={select} controllers={controllers}
                onProject={(f) => { setLobbyForm(f); setDrawer('politics'); }} />
            ) : <RailDetail network={network} game={game} selection={selection} onSelect={select} act={act} />}
          </FloatWindow>
        )}
        {roads.filter((w) => network.railroads.has(w.id)).map((w) => (
          <FloatWindow key={w.id} title={network.railroads.get(w.id)!.name} onClose={() => closeRoad(w.id)} wake={w.wake}
            storeKey={w.slot ? `road${w.slot + 1}` : undefined} start={w.slot ? { x: -1, y: 12 + 44 * w.slot } : undefined}
            z={7 + roads.filter((x) => x.top < w.top).length} domId={`road-win-${w.id}`} onFront={() => frontRoad(w.id)}
            tools={<RoadTools network={network} game={game} railroad={w.id} goTo={goTo} />}>
            <RailDetail network={network} game={game} selection={{ kind: 'railroad', id: w.id }} onSelect={select} act={act} />
          </FloatWindow>
        ))}
      </div>
    </div>
  );
}

/** One of the map's controls: an icon, its name in the tooltip. */
function MapTool({ icon, on, label, tip, onClick }: { icon: IconName; on: boolean; label: string; tip: string; onClick: () => void }) {
  return (
    <button type="button" className={on ? 'active' : ''} aria-pressed={on} aria-label={label} data-tip={`${label}: ${tip.charAt(0).toLowerCase()}${tip.slice(1)}`} onClick={onClick}>
      <Icon name={icon} size={18} />
    </button>
  );
}

/** Which news puts a red bubble on this tab. */
function AlertMenu({ drawer, prefs, setAlert }: { drawer: Drawer; prefs: AlertPrefs; setAlert: (id: string, on: boolean) => void }) {
  const triggers = TRIGGERS.filter((t) => t.drawer === drawer);
  return (
    <details className="alert-menu">
      <summary>Alerts</summary>
      <div className="alert-pop">
        <p className="quiet small">Put a red bubble on this tab for:</p>
        {triggers.map((t) => (
          <label key={t.id} className="check">
            <input type="checkbox" checked={triggerOn(prefs, t)} onChange={(e) => setAlert(t.id, e.target.checked)} />
            {t.label}
          </label>
        ))}
      </div>
    </details>
  );
}

function PoliticsDrawer({ network, game, act, onSelect, form, setForm, picking, onPickMap }: {
  network: ReturnType<typeof worldOf>['network']; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void;
  form: ProjectForm; setForm: (f: ProjectForm) => void; picking: boolean; onPickMap: () => void;
}) {
  return (
    <>
      <AgentsPanel game={game} act={act} posts={['lobby', 'attorney', 'press', 'guards']}
        onPolitics={() => setForm({ ...form, focus: Date.now() })} />
      <DebatesPanel game={game} act={act} onOpen={setForm} />
      <LegalPanel network={network} game={game} act={act} />
      <LobbyPanel network={network} game={game} act={act} form={form} setForm={setForm} picking={picking} onPickMap={onPickMap} onSelect={onSelect} />
      <BossesPanel game={game} act={act} />
      <PoolsPanel network={network} game={game} act={act} onSelect={onSelect} />
    </>
  );
}


/** The state of trade, money and the seasons, as small boxes at the top of Markets: each opens its own window. */
function MarketConditions({ game, onTopic, topic }: { game: RailGameState; onTopic: (t: MarketTopic) => void; topic: MarketTopic | null }) {
  const iron = exchangeOf(game).history['pig-iron'] ?? [];
  const ironMove = iron.length > 1 ? iron[iron.length - 1]! / iron[iron.length - 2]! - 1 : 0;
  const boxes: { id: MarketTopic; icon: IconName; status: string; full: string }[] = [
    { id: 'business', icon: 'works', status: businessWord(game), full: businessWord(game) },
    { id: 'stocks', icon: 'chart', status: moodWord(game), full: moodWord(game) },
    { id: 'money', icon: 'pay', status: `${Math.round(callRate(game) * 100)}%`, full: `${moneyWord(game)}, call at ${Math.round(callRate(game) * 100)}%` },
    { id: 'agriculture', icon: 'wheat', status: grainWord(game), full: `Grain trade ${grainWord(game).toLowerCase()}` },
    { id: 'metals', icon: 'ingot', status: ironMove > 0.01 ? 'Rising' : ironMove < -0.01 ? 'Falling' : 'Steady', full: `Iron ${ironMove > 0.01 ? 'rising' : ironMove < -0.01 ? 'falling' : 'steady'}` },
    { id: 'bonds', icon: 'bonds', status: game.creditCrunch > 0 ? 'Shut' : 'Open', full: game.creditCrunch > 0 ? `Shut, about ${game.creditCrunch} more months` : 'Open' },
    { id: 'navigation', icon: 'boat', status: navigationOpen(game) ? 'Open' : 'Ice', full: navigationOpen(game) ? 'Boats running' : 'Closed by ice' },
  ];
  return (
    <div className="condition-boxes" role="group" aria-label="Conditions">
      {boxes.map((b) => (
        <button key={b.id} className={`condition-box${topic === b.id ? ' active' : ''}`} aria-pressed={topic === b.id} aria-label={`${TOPIC_LABEL[b.id]}: ${b.full}`} onClick={() => onTopic(b.id)} data-tip={`${TOPIC_LABEL[b.id]}: ${b.full}. Click to open it in its own window.`}>
          <Icon name={b.icon} />
          <strong>{b.status}</strong>
        </button>
      ))}
      <Help topic="conditions" />
    </div>
  );
}

type MarketTab = 'portfolio' | 'stocks' | 'companies' | 'bonds' | 'commodities' | 'street' | 'broker';
const MARKET_TAB_KEY = 'international-finance:rail:market-tab';

/** Markets in pages: what you hold, then each kind of market, then your broker. */
function MarketsDrawer({ network, selection, onSelect, game, act, top, onCover, onWide }: {
  network: Network; selection: Selection; onSelect: (s: Selection) => void; game: RailGameState; act: (a: RailAction) => void; top: ReactNode;
  onCover: (cover: boolean, pause: boolean) => void; onWide: (wide: boolean) => void;
}) {
  const mania = isMania(game.scenarioId);
  const tabs: { id: MarketTab; label: string; icon: IconName; tip: string }[] = [
    { id: 'portfolio', label: 'Portfolio', icon: 'yours', tip: 'Everything you hold or are short of, your orders, and the notes you have lent' },
    { id: 'stocks', label: mania ? 'Railways' : 'Railroads', icon: 'engine', tip: mania ? 'Railway shares' : 'Railroad stocks' },
    { id: 'companies', label: 'Companies', icon: 'works', tip: 'Other companies on the Exchange: telegraph, steamships, mines and the like' },
    { id: 'bonds', label: 'Bonds and Loans', icon: 'bonds', tip: 'Government and corporate bonds, with the banking houses\' offerings of railroad bonds, and lending your own money' },
    { id: 'commodities', label: 'Commodities', icon: 'wheat', tip: 'Grain, metals and fuel, priced every week' },
    { id: 'street', label: 'The Street', icon: 'mask', tip: 'The plungers who trade beside you, the pools they ask you into, and the companies floated on nothing' },
    { id: 'broker', label: 'Broker', icon: 'ledger', tip: 'A house to manage money for you' },
  ];
  const [tab, setTabState] = useState<MarketTab>(() => {
    try {
      const t = localStorage.getItem(MARKET_TAB_KEY);
      return tabs.some((x) => x.id === t) ? (t as MarketTab) : 'portfolio';
    } catch {
      return 'portfolio';
    }
  });
  const setTab = (t: MarketTab) => {
    setTabState(t);
    try {
      localStorage.setItem(MARKET_TAB_KEY, t);
    } catch {
      // Lasts for this visit.
    }
  };
  return (
    <>
      {/* Held at the top while the lists scroll under it. */}
      <div className="drawer-top market-top">
        {top}
        <nav className="detail-tabs market-tabs" role="tablist" aria-label="Markets">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} aria-label={t.label} data-tip={t.tip} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} />{tab === t.id && <span>{t.label}</span>}
            </button>
          ))}
        </nav>
        {tab !== 'broker' && <TradeSizeBar unit={tab === 'stocks' || tab === 'street' ? 'Shares' : tab === 'portfolio' ? 'Shares or lots' : 'Lots'} />}
      </div>
      {tab === 'portfolio' && <>
        <SchemesList game={game} act={act} />
        <StandingOrders game={game} act={act} />
        <ShareList flat mineOnly network={network} game={game} act={act} selection={selection} onSelect={onSelect} onCover={onCover} onWide={onWide} />
        {(exchangeWorth(game) > 0 || Object.keys(exchangeOf(game).short ?? {}).length > 0 || heldRoadBonds(game).length > 0) && <ExchangePanel game={game} act={act} mineOnly title="On the Exchange" onRoad={(id) => onSelect({ kind: 'railroad', id })} />}
        {(game.loansOut?.length ?? 0) > 0 && <LendingDesk game={game} act={act} notesOnly />}
      </>}
      {tab === 'stocks' && <>
        <ShareList flat noFold network={network} game={game} act={act} selection={selection} onSelect={onSelect} onCover={onCover} onWide={onWide} />
      </>}
      {tab === 'companies' && <ExchangePanel game={game} act={act} groups={['stock']} title="Company Stocks" fill />}
      {tab === 'bonds' && <>
        <ExchangePanel game={game} act={act} groups={['government', 'corporate']} title="Bonds" onRoad={(id) => onSelect({ kind: 'railroad', id })} />
        <LendingDesk game={game} act={act} />
      </>}
      {tab === 'commodities' && <ExchangePanel game={game} act={act} groups={['agriculture', 'metals', 'energy']} title="Commodities" fill />}
      {tab === 'street' && <StreetPanel game={game} act={act} />}
      {tab === 'broker' && <BrokerPanel game={game} act={act} />}
    </>
  );
}

/** What the floating window is about, for its title bar. */
function selectionTitle(network: Network, s: Selection): string {
  if (!s) return '';
  if (s.kind === 'railroad') return network.railroads.get(s.id)?.name ?? 'Railroad';
  if (s.kind === 'city') return network.cities.get(s.id)?.name ?? 'City';
  if (s.kind === 'state') return s.id;
  return network.scenario.barons.find((b) => b.id === s.id)?.name ?? 'Baron';
}

function MapKey({ game }: { game: RailGameState }) {
  const { scenario } = worldOf(game);
  return (
    <ul className="map-key" aria-label="Map key">
      {scenario.barons.filter((b) => baronActive(game, b) && Object.values(game.companies).some((c) => c.controller === b.id)).map((b) => (
        <li key={b.id}><Swatch color={b.color} />{b.name.split(' ').slice(-1)[0]}</li>
      ))}
      <li><Swatch color={PLAYER_COLOR} />You</li>
      <li><Swatch color={INDEPENDENT_COLOR} />Independent</li>
      <li><span className="key-broad" aria-hidden="true" />Non-standard gauge</li>
    </ul>
  );
}



/** What your notoriety is costing you, for the header's tooltip. */
function notorietyEffects(game: RailGameState): string {
  const effects = [
    notorietyPremium(game) > 0 && `bond buyers want ${Math.round(notorietyPremium(game) * 100)}% more interest`,
    charterOddsPenalty(game) > 0 && 'legislators shy away from your charters unless paid',
    loyaltyPenalty(game) > 0 && 'shareholders trust you less at meetings',
    game.notoriety > 60 && 'investigators are taking an interest',
  ].filter(Boolean) as string[];
  return `${Math.round(game.notoriety)} out of 100. ${effects.length ? `For now, ${effects.join('; ')}.` : 'Your name is good on Wall Street and in the legislatures.'} It fades slowly if you keep your hands clean.`;
}

/** Lawsuits, warrants, and the men who might come for you. */
function LegalPanel({ network, game, act }: { network: ReturnType<typeof worldOf>['network']; game: RailGameState; act: (a: RailAction) => void }) {
  const l = game.legal;
  const risk = shotChance(game);
  return (
    <section className="panel legal">
      <h2>The Law<Help topic="law" /></h2>
      {(l?.judgments?.length ?? 0) > 0 && (
        <ul className="plain judgments">
          {l!.judgments!.map((j, i) => {
            const short = network.railroads.get(j.railroad)?.short ?? j.railroad;
            const due = judgmentDue(j);
            const short_ = game.cash < due;
            return (
              <li key={i} className={j.contempt ? 'contempt' : ''}>
                <div>
                  <strong>{j.contempt ? 'In contempt' : 'Judgment'} in {j.state}</strong>{' '}
                  <span className="quiet small">
                    {short} shareholders, {formatDollars(due)}{j.contempt ? ` with a ${Math.round(CONTEMPT_FINE * 100)}% fine` : ''} for {j.cause}
                    {j.contempt ? '' : `; ${j.months} month${j.months === 1 ? '' : 's'} left to pay`}
                  </span>
                </div>
                <p className={`small ${j.contempt ? 'down' : 'quiet'}`}>
                  {j.contempt
                    ? `A bench warrant is out. Each month there is about a ${Math.round(arrestChance(game) * 100)} in 100 chance the sheriff arrests you, and the court sells what it must.`
                    : short_
                      ? `You have ${formatDollars(Math.max(0, game.cash))} in cash. Sell shares or possessions to raise the rest, or the court holds you in contempt.`
                      : 'Pay before the time runs out, or the court holds you in contempt.'}
                </p>
                <div className="pool-actions">
                  {!short_ && <IconButton icon="pay" text={`Pay ${formatDollars(due)}`} label={`Pay ${formatDollars(due)}`} tip="Pay the judgment in full and close the case" onClick={() => act({ type: 'payJudgment', index: i })} />}
                  {short_ && (
                    <button className="secondary" disabled={!!payProblem(game, i, true)} data-tip={payProblem(game, i, true) ?? undefined} onClick={() => act({ type: 'payJudgment', index: i, sell: true })}>
                      Sell assets and pay {formatDollars(due)}
                    </button>
                  )}
                  {!j.contempt && <IconButton icon="refuse" className="danger" text="Refuse" label="Refuse to pay" tip="Refuse to pay: the court holds you in contempt and a warrant goes out" onClick={() => act({ type: 'refuseJudgment', index: i })} />}
                </div>
                {short_ && saleableAssets(game) + game.cash < due && <p className="small down">Everything you own would not cover it.</p>}
              </li>
            );
          })}
        </ul>
      )}
      {!l?.warrants.length && !l?.suits.length && !l?.judgments?.length && <p className="quiet small">No suits and no warrants.</p>}
      {(l?.warrants.length ?? 0) > 0 && (
        <ul className="plain warrants">
          {l!.warrants.map((w) => (
            <li key={w.state}>
              <div><strong>Warrant in {w.state}</strong> <span className="quiet small">for {w.cause}{w.contempt ? ', until you pay' : `, lapses in ${w.months} months`}</span></div>
              <p className="quiet small">You cannot lobby, buy the legislature or call on officials there, and your charters in {w.state} suffer.</p>
              {!w.contempt && <button className="link small" disabled={!!quashProblem(game, w.state)} data-tip={quashProblem(game, w.state) ?? undefined} onClick={() => act({ type: 'quashWarrant', state: w.state })}>Have a judge quash it ({formatDollars(quashCost(w.state))}, notoriety +5)</button>}
            </li>
          ))}
        </ul>
      )}
      {(l?.suits.length ?? 0) > 0 && (
        <ul className="plain suits">
          {l!.suits.map((s, i) => (
            <li key={i}><strong>{network.railroads.get(s.railroad)?.short ?? s.railroad} shareholders</strong> <span className="quiet small">sue in the {s.state ?? 'New York'} courts for {formatDollars(s.damages)} over {s.cause}; trial in {s.months} month{s.months === 1 ? '' : 's'}, about {Math.round(suitWinChance(game, { ...s, state: s.state ?? 'New York' }) * 100)} in 100 you win</span></li>
          ))}
        </ul>
      )}
      {risk > 0.004 && <p className="small down">Enemies: about {(risk * 1200).toFixed(0)} in 100 a year one of them shoots you dead.</p>}
    </section>
  );
}
