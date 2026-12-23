import { attachJournal, journalFor, recordOrder } from '../../sim/rail/deskJournal';
import { BaronsDesk } from './BaronsDesk';
import { buildDeskModel, type DeskTarget } from './deskModel';
import { CompareRoads } from './CompareRoads';
import { cityTrade } from './mapLayers';
import { showCompare, useCompare } from './compare';
import { dateAt } from '../../sim/rail/chronology';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { isMania, inNation } from '../../sim/rail/era';
import { Ticker, useTickerPrefs } from './Ticker';
import { useReportEvery, useReportPopUp } from './Report';
import { reportDue } from '../../sim/rail/report';
import type { Network } from '../../sim/rail/network';
import { FloatWindow } from './FloatWindow';
import { Help, Icon, IconButton, TooltipLayer, type IconName } from './Icons';
import { routeMiles } from '../../sim/rail/network';
import { navigationOpen, newRailGame, RAIL_SCENARIOS, worldOf, railNetWorth, type RailAction, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import { callRate } from '../../sim/rail/margin';
import { grainWord, moneyWord } from '../../sim/rail/cycle';
import { formatDate, formatDollars } from '../format';
import { ClockControls, useClock, type Speed } from './Clock';
import { orderedReasons, type PauseReason } from './pauseGate';
import { arrivalDay, collectNewsPauses } from './pauseNews';
import { EventPopup, PopupSettings, popsUp, usePopPrefs } from './EventPopup';
import { bridgeAskDay, claimDay, hasArrived, meetingDay, offerDay, wagesDay, warningDay, workAskDay } from './arrivals';
import { AgentWordPopup, loadAgentWord } from './AgentWord';
import { closesMonth, nextDay, SimulationSession, type SettlementActivity } from '../../sim/rail/scheduler';
import { settleMonth } from './settleMonth';
import { SettlementFeedback } from './SettlementFeedback';
import { arrived, Gazette, GazetteOptions, pauseFor, useGazettePrefs } from './Gazette';
import { exchangeOf, exchangeWorth } from '../../sim/rail/exchange';
import { businessWord, MarketDetail, moodWord, TOPIC_LABEL, type MarketTopic } from './MarketDetail';
import { LobbyPanel } from './LobbyPanel';
import { PoliticsTiles } from './PoliticsTiles';
import { RailDetail, RoadTools, Swatch } from './RailDetail';
import { DeskRailMap, type MapMode, type MapRoads } from './RailMap';
import { IndustryDrawer, NO_INDUSTRY, picksSite, type IndustryPick } from './IndustryDrawer';
import { buildRoad, ConstructionDrawer, NO_PICK, pickCity, picksCities, trackPick, type BuildPick, type BuildTab } from './ConstructionMenu';
import { LegislaturesBody } from './LegislaturesPanel';
import { useLegisFloat } from './LegislatureMap';
import { StateDetail } from './StateDetail';
import { PoolsPanel } from './PoolsPanel';
import { MorganPanel } from './MorganPanel';
import { HoldingsPanel } from './HoldingPanel';
import { charterOddsPenalty, loyaltyPenalty, notorietyPremium, notorietyWord } from '../../sim/rail/darkArts';
import { baronActive } from '../../sim/rail/rivals';
import { ShareList } from './ShareList';
import { HirePrompt } from './HirePrompt';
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
import { clearOldSaves, loadAutoSave, writeAutoSave } from './saveStorage';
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
import { baronColor, INDEPENDENT_COLOR, PLAYER_COLOR, playerColor, setBaronColor, useBaronColors, type Controllers, type Selection } from './selection';

const SCENARIO_ID = 'trunk-lines-1865';
const TERRAIN_KEY = 'trunk-lines-terrain';
const VIEW_KEY = 'international-finance:rail:drawer';
const NAMES_KEY = 'international-finance:rail:town-names';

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

/** The drawers, grouped by the task each serves: your own affairs, the markets, the companies, the network, politics and the news. */
const DRAWER_GROUPS: { label: string; drawers: { id: Drawer; label: string; key: string; icon: IconName }[] }[] = [
  { label: 'Your affairs', drawers: [
    { id: 'desk', label: 'Baron’s Desk', key: 'd', icon: 'stock' },
    { id: 'personal', label: 'Private life', key: 'l', icon: 'yours' },
    { id: 'agents', label: 'Agents', key: 'a', icon: 'agents' },
  ] },
  { label: 'Markets and banking', drawers: [{ id: 'markets', label: 'Markets', key: 'm', icon: 'chart' }] },
  { label: 'Companies', drawers: [{ id: 'railroads', label: 'Railroads', key: 'r', icon: 'engine' }] },
  { label: 'Network and industry', drawers: [
    { id: 'construction', label: 'Construction', key: 'c', icon: 'shovel' },
    { id: 'industry', label: 'Industry', key: 'i', icon: 'industry' },
  ] },
  { label: 'Politics', drawers: [{ id: 'politics', label: 'Politics', key: 'p', icon: 'lobby' }] },
  { label: 'News and history', drawers: [{ id: 'gazette', label: 'Gazette', key: 'g', icon: 'newspaper' }] },
];
const DRAWERS = DRAWER_GROUPS.flatMap((g) => g.drawers);
/** What a drawer is called, in the rail, its heading and the back button alike. */
const drawerLabel = (d: Drawer, mania: boolean) => d === 'report' ? 'Baron’s Desk' : d === 'railroads' && mania ? 'Railways' : DRAWERS.find((x) => x.id === d)!.label;

/** The sections a long drawer's jump bar lists, top to bottom. */
function jumpsFor(drawer: Drawer, scenarioId: string): Jump[] | undefined {
  if (drawer === 'politics') return [
    { icon: 'meeting', label: 'Debates', sel: '.debates' },
    { icon: 'law', label: 'The law', sel: '.legal' },
    { icon: 'lobby', label: 'Lobbying', sel: '.lobbyist' },
    { icon: 'charter', label: inNation(scenarioId, 'Legislatures', 'Parliament', 'Governments'), sel: '.legislatures' },
    { icon: 'join', label: 'Pools', sel: '.pools' },
  ];
  return undefined;
}

/** The keys, as the list of them shows. */
const SHORTCUTS: [string, string][] = [
  ['Space', 'Stop or start the clock'],
  ['↑  ↓', 'Faster or slower, and slower than slow stops the clock'],
  ['D', 'The Baron’s Desk'],
  ['L', 'Private life'],
  ['A', 'Agents'],
  ['M', 'Markets'],
  ['R', 'Railroads'],
  ['C', 'Construction'],
  ['I', 'Industry'],
  ['P', 'Politics'],
  ['G', 'Gazette'],
  ['Backspace', 'Back to the drawer a link brought you from'],
  ['Q', 'Periodic reports (Baron’s Desk)'],
  ['W', 'Roll the open window up or down'],
  ['T', 'Terrain on or off'],
  ['N', 'Town names on or off'],
  ['Esc', 'Close this list or the open window'],
  ['?', 'This list'],
  ['1 to 0', 'Yours to set, as a railroad\'s window or a view of the share list'],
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
                <div key={d}><dt><kbd>{d}</kbd></dt><dd>{mine[d]!.kind === 'view' ? 'Share list, ' : ''}{name(mine[d]!)} <button className="link small" onClick={() => assignKey(d, null)}>Clear</button></dd></div>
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

const freshGame = () => newRailGame(SCENARIO_ID, Math.floor(Math.random() * 2 ** 32));

/** The railroad empire: the map fills the screen, with drawers for everything else. */
export function RailApp() {
  const [initialSave] = useState(loadAutoSave);
  const hadSave = !!initialSave.state;
  const [saveNotice, setSaveNotice] = useState(initialSave.notice);
  const [game, setGame] = useState<RailGameState>(() => initialSave.state ?? freshGame());
  const { network, flows } = worldOf(game);
  const scenario = network.scenario;
  const [selection, setSelection] = useState<Selection>(null);
  /** A road the share list should open out, when its window's Shares button sends you there. */
  const [shareOpen, setShareOpen] = useState<{ id: string; at: number } | null>(null);
  // The desk is the first left drawer; the map remains mounted and interactive.
  const [drawer, setDrawerState] = useState<Drawer | null>('desk');
  const [personalRequest, setPersonalRequest] = useState<'banker' | 'spending' | undefined>();
  /** The drawer a link inside another drawer brought you from, for the Back button. */
  const [cameFrom, setCameFrom] = useState<Drawer | null>(null);
  const setDrawer = (d: Drawer | null) => {
    setCameFrom(null);
    setPersonalRequest(undefined);
    if (d === 'desk') { setCover(false); setCoverPause(false); }
    setDrawerState(d);
  };
  /** Open a drawer from a link in another, remembering the way back. */
  const follow = (d: Drawer) => {
    const from = drawer === 'report' ? 'desk' : drawer;
    setDrawer(d);
    if (from && from !== d) setCameFrom(from);
  };
  const [roadRequest, setRoadRequest] = useState<{ id: string; tab: 'finances' | 'labor'; at: number } | null>(null);
  // The panels' widths, dragged by their inner edges and kept in this browser.
  const [drawerW, setDrawerW] = usePanelWidth('international-finance:rail:drawer-w', 420);
  const [wideW, setWideW] = usePanelWidth('international-finance:rail:wide-w', 1180);
  // Leave the map at least a strip of screen between the two panels.
  const fitDrawer = (w: number) => setDrawerW(Math.min(w, (typeof window === 'undefined' ? 1600 : window.innerWidth) - 300));
  const [mapMode, setMapMode] = useState<MapMode>('control');
  // What each city makes or takes in, for the map's trade layers. Growth moves it a little each month.
  const tradeSide = mapMode === 'production' || mapMode === 'demand' ? mapMode : null;
  const bubbles = useMemo(() => tradeSide ? {
    values: cityTrade(flows, tradeSide, game),
    color: tradeSide === 'production' ? '#4f7a3a' : '#3a5f8a',
    tip: (city: string, v: number) => `${city} ${tradeSide === 'production' ? 'sends out' : 'takes in'} about ${Math.round(v).toLocaleString('en-US')} thousand tons of freight a year`,
  } : undefined, [tradeSide, flows, game.cityGrowth]);
  const [mapRoads, setMapRoads] = useState<MapRoads>('all');
  const [resources, setResources] = useState(true);
  const [legend, setLegend] = useState(true);
  const [names, setNames] = useState(() => {
    try {
      return localStorage.getItem(NAMES_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(NAMES_KEY, names ? 'on' : 'off');
    } catch {
      // Only a convenience.
    }
  }, [names]);
  // A colour picked for a baron redraws the map and every swatch.
  useBaronColors();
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

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, drawer ?? 'none');
    } catch {
      // Only a convenience.
    }
  }, [drawer]);
  useLayoutEffect(() => { if (drawer === 'desk' || drawer === 'report') document.querySelector('.baron-drawer')?.scrollTo(0, 0); }, [drawer]);
  const turn = game.worthHistory.length;
  const arrivedToday = useMemo(() => arrived(game.news, game.clock.day, game), [game.news, game.clock.day, game.year, game.month]);
  // What raised a tab's bubble, kept at the top of the tab when you open it.
  const [fresh, setFresh] = useState<{ drawer: Drawer; turn: number; items: RailNews[] } | null>(null);
  useEffect(() => {
    if (!drawer || seen[drawer] === turn) return;
    const items = drawer === 'gazette' ? [] : alertItems(arrivedToday, drawer, alertPrefs);
    setFresh(items.length ? { drawer, turn, items } : null);
    setSeen((s) => ({ ...s, [drawer]: turn }));
  }, [drawer, turn]);

  // The session owns the latest committed snapshot (including date), not a
  // React updater. This prevents stale renders from reverting a command.
  const [simulationNotice, setSimulationNotice] = useState<string>();
  const [settlementActivity, setSettlementActivity] = useState<SettlementActivity | null>(null);
  const [settlementError, setSettlementError] = useState<string>();
  /** What went wrong, for a bug report: the fault, where it came from, and the date. */
  const [settlementDetail, setSettlementDetail] = useState<string>();
  const pauseClock = useRef<() => void>(() => {});
  const journal = useRef(journalFor(game));
  const sessionRef = useRef<SimulationSession | null>(null);
  if (!sessionRef.current) {
    sessionRef.current = new SimulationSession(game, next => { attachJournal(next, journal.current); setGame(next); },
      (before, after, action) => {
        journal.current = recordOrder(journal.current, before, after, action);
        setSimulationNotice(undefined);
        // A newly chartered company asks for its officers at once.
        if (action.type === 'found' && after !== before) {
          const id = `own-${before.nextId}`;
          setToStaff(q => q.some(s => s.id === id) ? q : [...q, { id, settled: false }]);
        }
      },
      (_action, why) => setSimulationNotice(why ?? 'An order you gave while the month closed no longer held good when the books opened. Look it over and give it again.'),
      error => {
        console.error('Day settlement failed', error);
        const at = sessionRef.current?.state;
        setSettlementDetail([
          at ? `${at.scenarioId} ${at.year}-${at.month}-${at.clock.day}` : '',
          error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error),
        ].join('\n').trim());
        setSettlementError('The day could not be settled, and your game is safe as it stands. Start the clock to try again. If it stops here twice, restore the previous autosave from Load on the title screen.');
        pauseClock.current();
      },
      setSettlementActivity,
    );
  }
  const session = sessionRef.current;
  const act = useCallback((a: RailAction) => session.submit(a), [session]);
  const tick = () => {
    // A command or worker may have committed since the last render; let its
    // notices and required decisions reconcile before requesting another day.
    if (session.busy || session.state !== game) return;
    if (settlementError) setSettlementError(undefined);
    // Only expensive month closes cross the worker boundary. Ordinary days
    // and weekly exchange events use the identical pure scheduler on-page.
    session.tick(closesMonth(session.state) ? settleMonth : (state, done) => done(nextDay(state)));
  };
  const clock = useClock({ year: game.year, month: game.month, day: game.clock.day, finished: game.finished, busy: !!settlementActivity, revision: game, onDay: tick });
  pauseClock.current = clock.pause;
  const [gazettePrefs, setGazettePrefs] = useGazettePrefs();
  const [tickerPrefs, setTickerPrefs] = useTickerPrefs();
  // The report comes at the turn of the month, quarter or year, and stops the clock.
  const [reportEvery, setReportEvery] = useReportEvery();
  /** A report just come in, read before the month's meetings and letters. Starting the clock or leaving the drawer puts it by. */
  const [report, setReport] = useState(false);
  /** Reports open as a window over the map rather than in their drawer, if the box on the report is ticked. */
  const [reportPopUp, setReportPopUp] = useReportPopUp();
  /** The report just come in is showing as that window. */
  const [reportWindow, setReportWindow] = useState(false);
  const reported = useRef(turn);
  useLayoutEffect(() => {
    if (reported.current === turn) return;
    reported.current = turn;
    if (reportDue(game, reportEvery)) {
      setReport(true);
      if (reportPopUp) setReportWindow(true);
      else setDrawer('report');
    }
  }, [turn]);
  useLayoutEffect(() => {
    if (report && !reportWindow && drawer !== 'report') {
      setReport(false);
      clock.pause();
    }
  }, [report, reportWindow, drawer]);
  const closeReport = () => { setReport(false); setReportWindow(false); };
  const dismissReport = () => { clock.pause(); closeReport(); };
  const continueReport = (speed: Speed) => {
    if (!speed) { dismissReport(); return; }
    closeReport();
    clock.resumeAfter(speed);
  };
  // A single arrival cursor for all three optional news channels. A notice
  // cannot be lost simply because a report or another popup already stopped us.
  const [popPrefs, setPopPrefs] = usePopPrefs();
  const [popQueue, setPopQueue] = useState<RailNews[]>([]);
  const [popSettings, setPopSettings] = useState(false);
  const [wordQueue, setWordQueue] = useState<RailNews[]>([]);
  const [gazettePause, setGazettePause] = useState(false);
  const newsSeen = useRef<Set<string> | null>(null);
  useLayoutEffect(() => {
    const agents = loadAgentWord();
    const notices = collectNewsPauses(game.news, dateAt(game), turn, newsSeen.current, {
      picture: n => !!n.pop && popsUp(n, popPrefs),
      agent: n => !!n.from && agents.includes(n.from),
      gazette: n => !!pauseFor([n], arrivalDay(n, game), gazettePrefs, game, network),
    }, game.finished);
    newsSeen.current = notices.seen;
    if (notices.pictures.length) setPopQueue(q => [...q, ...notices.pictures]);
    if (notices.agents.length) setWordQueue(q => [...q, ...notices.agents]);
    if (notices.gazette.length) setGazettePause(true);
  }, [clock.day, turn, game.news, game.finished]);
  const worth = useMemo(() => railNetWorth(game), [game]);
  // The Desk's most pressing matters stay in sight in the top bar, whatever drawer is open.
  const urgent = useMemo(() => game.finished ? [] : buildDeskModel(game, network, worth).notices.filter((n) => n.priority === 0), [game, network, worth]);
  const controllers: Controllers = useMemo(() => Object.fromEntries(Object.entries(game.companies).map(([id, c]) => [id, c.controller])), [game.companies]);
  // A road newly won or founded: offer to fill its offices.
  const [toStaff, setToStaff] = useState<{ id: string; settled: boolean }[]>([]);
  const staffTurn = useRef(turn);
  const myRoads = controlledBy(game, PLAYER);
  const mineNow = myRoads.filter((id) => game.companies[id]!.receivership === 0);
  const known = useRef<Set<string> | null>(null);
  useLayoutEffect(() => {
    const prev = known.current;
    known.current = new Set(mineNow);
    if (!prev) return;
    const won = mineNow.filter((id) => !prev.has(id) && Object.keys(game.companies[id]!.execs ?? {}).length < 5);
    // Won at the month's settlement, or just now by something you did at your desk.
    const settled = staffTurn.current !== turn;
    if (won.length) setToStaff((q) => [...q, ...won.filter((id) => !q.some((s) => s.id === id)).map((id) => ({ id, settled }))]);
  }, [mineNow.join(',')]);
  useLayoutEffect(() => {
    staffTurn.current = turn;
  }, [turn]);
  // A road you take at your desk is offered for staffing at once. One won at the month's settlement
  // waits for the day the news of it comes in.
  const newsDay = (id: string) => {
    const rr = network.railroads.get(id);
    const days = game.news.filter((x) => x.kind === 'control' && (x.railroad === id || (!!rr && (x.text.includes(rr.name) || x.text.includes(rr.short))))).map((x) => arrivalDay(x, game));
    return days.length ? Math.min(...days) : 1;
  };
  const staffing = toStaff.find((s) => game.companies[s.id]?.controller === PLAYER && (!s.settled || hasArrived(game, newsDay(s.id), clock.day)))?.id;
  // The annual meetings of the month call you in, each road unless you have told it not to, each on the day its call comes, one after another, once the report and any new officers are dealt with.
  const meetingCalls = (g: RailGameState) => Object.keys(g.companies).filter(id => boardOpen(g, id) && callsYou(g, id));
  const [meetings, setMeetings] = useState<string[]>(() => meetingCalls(game));
  const metTurn = useRef(turn);
  useLayoutEffect(() => {
    if (metTurn.current === turn) return;
    metTurn.current = turn;
    setMeetings(meetingCalls(game));
  }, [turn]);
  // An adjourned meeting stays up to show its minutes until you close it.
  const meeting = meetings.find((id) => adjourned(game, id) || (boardOpen(game, id) && hasArrived(game, meetingDay(game, id), clock.day)));
  // Overdrawn: the clock stops until your banker is satisfied.
  const owing = overdrawn(game);
  const myMiles = myRoads.reduce((s, id) => s + routeMiles(network.railroads.get(id)!), 0);
  const start = game.worthHistory[0] ?? scenario.startingCash;
  const bubble = (d: Drawer) => (drawer !== d && seen[d] !== turn ? alertCount(arrivedToday, d, alertPrefs) : 0);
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
    follow(d);
  };
  // The share list may cover the whole screen, and stop the clock while it does.
  const [cover, setCover] = useState(false);
  // The stock list in Markets, expanded, widens its drawer as the Railroads drawer is wide.
  const [wideMarkets, setWideMarkets] = useState(false);
  const [coverPause, setCoverPause] = useState(false);
  const onCover = (on: boolean, pause: boolean) => {
    setCover(on);
    setCoverPause(on && pause);
  };
  const [keys, setKeys] = useState(false);
  const [billsLater, setBillsLater] = useState(-1);
  const [bios, setBios] = useState(false);
  /** The summing up, shown once when the scenario ends and again on request. */
  const [endShown, setEndShown] = useState<number | null>(null);
  const ending = game.finished && endShown !== game.worthHistory.length;
  /** Choosing who to play: at the first visit, or from the Game menu. */
  const [setup, setSetup] = useState<'first' | 'menu' | 'main' | null>('first');
  const lastSaved = useRef<{ game: RailGameState; at: number } | null>(null);
  useEffect(() => clearOldSaves(), []);
  useEffect(() => {
    if (setup === 'first') return;
    const previous = lastSaved.current;
    const onlyClock = previous && previous.game.year === game.year && previous.game.month === game.month &&
      previous.game.clock.sequence + (game.clock.day - previous.game.clock.day) === game.clock.sequence &&
      previous.game.companies === game.companies && previous.game.news === game.news;
    const now = Date.now();
    if (clock.speed && onlyClock && previous && now - previous.at < 1500) return;
    if (previous?.game === game) return;
    setSaveNotice(writeAutoSave(game));
    lastSaved.current = { game, at: now };
  }, [game, setup, clock.speed]);
  useEffect(() => {
    if (setup === 'first') return;
    const flush = () => { writeAutoSave(session.state); };
    const visibility = () => { if (document.hidden) flush(); };
    const warn = (event: BeforeUnloadEvent) => {
      if (session.queuedCount) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', warn);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [setup, session]);
  // An officer's request for money for works: it stops the clock on the day it comes in, and once a month after until you answer it or say later.
  // Every request, offer, claim and warning below waits for its own day of the month: nothing made at the settlement comes up all at once.
  const here = (due: number) => hasArrived(game, due, clock.day);
  const [deferred, setDeferred] = useState<{ turn: number; ids: string[] }>({ turn: -1, ids: [] });
  const deferredThisTurn = (id: string) => deferred.turn === turn && deferred.ids.includes(id);
  const defer = (id: string) => setDeferred(d => ({ turn, ids: d.turn === turn ? [...d.ids, id] : [id] }));
  const worksId = (a: NonNullable<RailGameState['worksAsks']>[number]) => `works:${a.railroad}:${a.city}:${a.kind}`;
  const bridgeId = (a: NonNullable<RailGameState['bridgeAsks']>[number]) => `bridge:${a.railroad}:${a.from}:${a.to}:${a.river}`;
  const workAsk = !game.finished ? game.worksAsks?.find(a => !deferredThisTurn(worksId(a)) && here(workAskDay(game, a))) : undefined;
  const bridgeAsk = !game.finished ? game.bridgeAsks?.find(a => !deferredThisTurn(bridgeId(a)) && here(bridgeAskDay(game, a))) : undefined;
  const mergerOffer = !game.finished ? game.mergerOffers?.find(o => !deferredThisTurn(`offer:${o.id}`) && here(offerDay(game, o))) : undefined;
  const claimNow = !game.finished ? openClaims(game).find(c => !deferredThisTurn(`claim:${c.id}`) && here(claimDay(game, c))) : undefined;
  const [warnsDone, setWarnsDone] = useState<{ turn: number; ids: string[] }>({ turn: -1, ids: [] });
  const receiverWarn = !game.finished ? liveWarnings(game).find(w => here(warningDay(game, w)) && !(warnsDone.turn === turn && warnsDone.ids.includes(w.railroad))) : undefined;
  const doneWarn = (id: string) => setWarnsDone(d => ({ turn, ids: d.turn === turn ? [...d.ids, id] : [id] }));
  const [wagesLater, setWagesLater] = useState(-1);
  const wageWarn = wagesLater !== turn && !game.finished && !owing && !!liveWageWarning(game) && here(wagesDay(game)) && (() => { const f = wageForecast(game); return wagesLetterWanted(loadBankerLetters(), f.bills, f.gap); })();
  const shortfall = !!game.shortfall && billsLater !== turn && !game.finished;
  const askKey = workAsk ? worksId(workAsk) : '';
  const bridgeKey = bridgeAsk ? bridgeId(bridgeAsk) : '';
  const wagesKey = `wages:${turn}`;
  const warnKey = receiverWarn ? `receiver:${turn}:${receiverWarn.railroad}` : '';
  // Resolve the complete priority list once, before paint and before the next
  // timer can run. While a decision is pending, normal speeds cannot clear it.
  const reasons: PauseReason[] = [];
  if (setup) reasons.push('setup');
  if (ending) reasons.push('ending');
  if (popSettings) reasons.push('picture-settings');
  if (bios) reasons.push('biographies');
  if (keys) reasons.push('shortcuts');
  if (!game.finished) {
    if (owing) reasons.push('banker');
    if (shortfall) reasons.push('shortfall');
    if (report) reasons.push(reportWindow ? 'report-window' : 'report');
    if (popQueue.length) reasons.push('picture');
    if (wordQueue.length) reasons.push('agent');
    if (staffing) reasons.push('staffing');
    if (meeting) reasons.push('meeting');
    if (workAsk) reasons.push('works');
    if (bridgeAsk) reasons.push('bridge');
    if (mergerOffer) reasons.push('offer');
    if (claimNow) reasons.push('claim');
    if (receiverWarn) reasons.push('receiver');
    if (wageWarn) reasons.push('wages');
    if (gazettePause) reasons.push('gazette');
    if (coverPause) reasons.push('share-cover');
  }
  const primaryPause = orderedReasons(reasons)[0];
  // A Gazette stop must show the original paper, not hide it behind the desk.
  useLayoutEffect(() => {
    if (drawer === 'desk' && primaryPause === 'gazette') setDrawer('gazette');
  }, [drawer, primaryPause]);
  const deskTarget = (target: DeskTarget) => {
    if ('drawer' in target) {
      if (target.road) goTo(target.drawer, target.road);
      else if (target.drawer === 'personal' && target.section) {
        follow(game.personal && game.player ? 'personal' : 'agents');
        setPersonalRequest(target.section);
      } else follow(target.drawer);
      return;
    }
    if (!network.railroads.has(target.road)) return;
    if (target.tab) setRoadRequest({id:target.road, tab:target.tab, at:++wakes.current});
    select({kind:'railroad',id:target.road});
  };
  useLayoutEffect(() => {
    clock.sync(reasons, reason => {
      if (reason === 'report') closeReport();
      if (reason === 'gazette') setGazettePause(false);
    });
  });
  const nextPicture = () => { if (popQueue.length === 1) clock.pause(); setPopQueue(q => q.slice(1)); };
  const nextWord = () => { if (wordQueue.length === 1) clock.pause(); setWordQueue(q => q.slice(1)); };
  // A market opened from the Conditions boxes, in a window of its own.
  const [marketTopic, setMarketTopic] = useState<MarketTopic | null>(null);
  const [legisFloat, setLegisFloat] = useLegisFloat();
  const [marketWake, setMarketWake] = useState(0);
  // Years the barons play before you arrive, while they are being played.
  const [warming, setWarming] = useState(0);
  /** A new or loaded game: forget the old one's selection and the roads it had won. */
  const replaceGame = (g: RailGameState) => {
    clock.reset();
    lastSaved.current = null;
    journal.current = journalFor(g);
    const discarded = session.replace(g);
    setSettlementError(undefined);
    setSimulationNotice(discarded ? `${discarded === 1 ? 'An order' : `${discarded} orders`} still waiting in the game you left ${discarded === 1 ? 'was' : 'were'} dropped.` : undefined);
    known.current = new Set(controlledBy(g, PLAYER).filter(id => g.companies[id]!.receivership === 0));
    staffTurn.current = g.worthHistory.length;
    newsSeen.current = null;
    setGazettePause(false);
    setCoverPause(false);
    setCover(false);
    setKeys(false);
    setBios(false);
    setPopSettings(false);
    setBillsLater(-1);
    setPopQueue([]);
    reported.current = g.worthHistory.length;
    closeReport();
    setToStaff([]);
    setMeetings(meetingCalls(g));
    metTurn.current = g.worthHistory.length;
    setSelection(null);
    setRoads([]);
    setRoadRequest(null);
    setPersonalRequest(undefined);
    setDrawerState('desk');
    setWordQueue([]);
    setEndShown(null);
    setWarnsDone({ turn: -1, ids: [] });
    setDeferred({ turn: -1, ids: [] }); setWagesLater(-1);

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
    if (picking && s?.kind === 'city') setPick(pickCity({ ...pick, road }, s.id));
    else if (pickingSite && s?.kind === 'city') setIndustryPick({ ...industryPick, company: 'new', city: s.id });
    else select(s);
  };

  // Do not pin an old construction/industry picker in a memoized SVG.
  // The stable DOM handler delegates to the latest committed React view.
  const mapSelectRef = useRef(onMapSelect);
  useLayoutEffect(() => { mapSelectRef.current = onMapSelect; });
  const selectFromMap = useCallback((s: Selection) => mapSelectRef.current(s), []);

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
      if (primaryPause === 'shortcuts') setKeys(false);
      else if (primaryPause === 'report-window') dismissReport();
      else if (primaryPause && primaryPause !== 'report' && primaryPause !== 'gazette' && primaryPause !== 'share-cover') return;
      else if (topRoad()) closeRoad(topRoad()!);
      else if (selection && selection.kind !== 'railroad') setSelection(null);
      else if (drawer === 'desk' || drawer === 'report') setDrawer(null);
      else return;
      e.preventDefault();
      return;
    }
    if (k === '?' || (k === '/' && e.shiftKey)) {
      if (primaryPause && !['report', 'gazette', 'share-cover'].includes(primaryPause)) return;
      setKeys((v) => !v);
      e.preventDefault();
      return;
    }
    // A dialog that wants an answer takes no other keys.
    if (keys || (primaryPause && !['report', 'gazette', 'share-cover'].includes(primaryPause))) return;
    const digit = /^Digit\d$/.test(e.code) ? e.code.slice(5) : '';
    if (digit) {
      if (e.shiftKey) {
        if (selection?.kind === 'railroad') assignKey(digit, { kind: 'railroad', id: selection.id });
      } else {
        const t = hotkeysNow()[digit];
        if (t) goToKey(t);
      }
      e.preventDefault();
      return;
    }
    if (k === 't') {
      setTerrainColor((v) => !v);
    } else if (k === 'n') {
      setNames((v) => !v);
    } else if (k === 'backspace') {
      if (!cameFrom) return;
      setDrawer(cameFrom);
    } else if (k === 'q') {
      if (game.finished) return;
      setDrawer('report');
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

  // Q opens the same Desk anchored to the most recent completed period.
  // Keeping the internal ID preserves the existing report-delivery pause gate.
  const deskSurface = drawer === 'desk' || drawer === 'report';
  const showDesk = (closed:boolean, modal=false) => {
    const due = primaryPause === (modal ? 'report-window' : 'report');
    return <BaronsDesk key={due?'due-'+turn:closed?'closed':'live'} game={game} network={network} worth={worth}
      closed={closed} modal={modal} gazettePrefs={gazettePrefs}
      every={reportEvery} setEvery={setReportEvery} popUp={reportPopUp} setPopUp={setReportPopUp}
      onSelect={s=>{if(modal) dismissReport();select(s);}}
      onTarget={t=>{if(modal) dismissReport();deskTarget(t);}}
      resumeSpeed={due?clock.resumeSpeed:0} onContinue={continueReport}
      onClose={due?()=>{dismissReport();if(!modal)setDrawer('desk');}:undefined}/>;
  };
  const content: Record<Drawer, () => ReactNode> = {
    desk: () => showDesk(false),
    railroads: () => <ShareList network={network} game={game} act={act} selection={selection} onSelect={select} onCover={onCover} expand={shareOpen} />,
    industry: () => <IndustryDrawer network={network} game={game} act={act} pick={industryPick} setPick={setIndustryPick} />,
    construction: () => <ConstructionDrawer network={network} game={game} act={act} onSelect={select} pick={pick} setPick={setPick} />,
    politics: () => <PoliticsDrawer network={network} game={game} act={act} onSelect={select} />,
    markets: () => (
      <MarketsDrawer network={network} selection={selection} onSelect={select} game={game} act={act} onCover={onCover} onWide={setWideMarkets} top={<>
        <AlertMenu drawer="markets" prefs={alertPrefs} setAlert={setAlert} />
        <MarketConditions game={game} topic={marketTopic} onTopic={(t) => { setMarketTopic(marketTopic === t ? null : t); setMarketWake((w) => w + 1); }} />
      </>} />
    ),
    agents: () => <AgentsPanel game={game} act={act} onPolitics={() => follow('politics')} />,
    personal: () => <PersonalPanel network={network} game={game} act={act} requestedTab={personalRequest} />,
    report: () => showDesk(true),
    gazette: () => <Gazette game={game} network={network} day={clock.day} prefs={gazettePrefs} setPrefs={setGazettePrefs} onSelect={select} />,
  };

  const showDetail = !!selection && selection.kind !== 'railroad';
  const compare = useCompare();
  const mania = isMania(game.scenarioId);
  const jumps = drawer ? jumpsFor(drawer, game.scenarioId) : undefined;
  return (
    <div className="desk map-first">
      <TooltipLayer />
      <header className="topbar">
        <GameMenu game={game} snapshot={() => session.busy ? null : session.state} saveNotice={settlementError ?? simulationNotice ?? saveNotice} onNew={() => { clock.pause(); setSetup('menu'); }} onLoad={replaceGame} onBiographies={() => setBios(true)} onPictures={() => setPopSettings(true)} onMain={() => { clock.pause(); setSetup('main'); }} />
        <div className="brand">
          <h1>The Iron Barons</h1>
          <p className="kicker">{scenario.region} · {game.sandbox ? 'Sandbox' : scenario.name}</p>
        </div>
        <div className="dateline-wrap" title={settlementError ?? simulationNotice }>
          <p className="dateline">{game.finished ? 'The game is over' : `${clock.day} ${formatDate(game.year, game.month)}`}</p>
          {!game.finished && <div className="month-progress" aria-hidden="true"><span style={{ width: `${(100 * (clock.day - 1)) / clock.days}%` }} /></div>}
          <SettlementFeedback activity={settlementActivity} error={settlementError} detail={settlementDetail} notice={simulationNotice} onDismiss={() => setSimulationNotice(undefined)} />
        </div>
        <dl className="stats">
          <div data-tip={`Cash in hand ${formatDollars(game.cash)}`}><dt><Icon name="pay" /><span className="sr-only">Cash</span></dt><dd>{formatDollars(game.cash)}</dd></div>
          <div data-tip={`You control ${myMiles.toLocaleString('en-US')} miles`}><dt><Icon name="route" /><span className="sr-only">Miles you control</span></dt><dd>{myMiles.toLocaleString('en-US')}</dd></div>
          <div data-tip={`Net worth ${formatDollars(worth)} (start ${formatDollars(start)})`}><dt><Icon name="chart" /><span className="sr-only">Net worth</span></dt><dd className={worth < start ? 'down' : ''}>{formatDollars(worth)}</dd></div>
          {game.personal && (
            <div className="notoriety-stat society-stat" data-tip={`Society. ${standingWord(game.personal.standing)}, standing ${Math.round(game.personal.standing)} of 100, heading for ${Math.round(standingTarget(game))}. Houses, amusements, a family and good works raise it, and a bad name pulls it down.`}>
              <dt><Icon name="tophat" /><span className="sr-only">Society standing</span></dt>
              <dd>{standingWord(game.personal.standing)}</dd>
              <div className="progress notoriety-bar society-bar" role="img" aria-label={`Standing ${Math.round(game.personal.standing)} out of 100`}><span style={{ width: `${game.personal.standing}%` }} /></div>
            </div>
          )}
          <div className="notoriety-stat" data-tip={`Notoriety ${notorietyEffects(game)}`}>
            <dt><Icon name="mask" /><span className="sr-only">Notoriety</span></dt>
            <dd className={game.notoriety >= 50 ? 'down' : ''}>{notorietyWord(game.notoriety)}<Help topic="notoriety" /></dd>
            <div className="progress notoriety-bar" role="img" aria-label={`Notoriety ${Math.round(game.notoriety)} out of 100`}><span style={{ width: `${game.notoriety}%` }} /></div>
          </div>
          {urgent.length > 0 && (
            <div className="urgent-stat" data-tip={urgent.map((n) => `${n.context} — ${n.title}`).join('\n')}>
              <dt><Icon name="bell" /><span className="sr-only">Urgent</span></dt>
              <dd><button type="button" className="link down" onClick={() => urgent.length === 1 ? deskTarget(urgent[0]!.target) : setDrawer('desk')}>
                {urgent.length === 1 ? urgent[0]!.title : `${urgent.length} urgent matters`}
              </button></dd>
            </div>
          )}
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
      <div className="tab-row" role="region" aria-label="Pinned roads and map tools">
        <Dock network={network} game={game} onTarget={goToKey} />
        <div className="map-tools" role="toolbar" aria-label="Map controls" aria-orientation="horizontal">
          <div className="tool-group" role="group" aria-label="Map view">
            <MapTool icon="control" on={mapMode === 'control'} label="Who controls" tip="Color each road by who controls it" onClick={() => setMapMode('control')} />
            <MapTool icon="traffic" on={mapMode === 'traffic'} label="Traffic" tip="Draw each road as wide as its traffic" onClick={() => setMapMode('traffic')} />
            <MapTool icon="industry" on={mapMode === 'production'} label="Production" tip="Circle each city by the freight it sends out, farms, mines and works together" onClick={() => setMapMode('production')} />
            <MapTool icon="depot" on={mapMode === 'demand'} label="Demand" tip="Circle each city by the freight it takes in" onClick={() => setMapMode('demand')} />
          </div>
          <div className="tool-group" role="group" aria-label="Roads shown">
            <MapTool icon="allRoads" on={mapRoads === 'all'} label="All roads" tip="Show every road" onClick={() => setMapRoads('all')} />
            <MapTool icon="yours" on={mapRoads === 'mine'} label="Your roads" tip="Show only the roads you control" onClick={() => setMapRoads('mine')} />
            <MapTool icon="rivals" on={mapRoads === 'rivals'} label="Rivals' roads" tip="Show only your rivals' roads" onClick={() => setMapRoads('rivals')} />
          </div>
          <div className="tool-group" role="group" aria-label="Layers">
            <MapTool icon="terrain" on={terrainColor} label="Terrain" tip="Show the mountains, prairie and woods" onClick={() => setTerrainColor(!terrainColor)} />
            <MapTool icon="resources" on={resources} label="Resources" tip="Mark each city's mines and works, mills, ports, grain and livestock" onClick={() => setResources(!resources)} />
            <MapTool icon="names" on={names} label="Town names" tip="Show the names of cities, towns and villages (N)" onClick={() => setNames(!names)} />
            <MapTool icon="legend" on={legend} label="Legend" tip="Show which color belongs to which baron" onClick={() => setLegend(!legend)} />
          </div>
        </div>
        <IconButton icon="keyboard" className="keys-open" label="Keyboard shortcuts" tip="Keyboard shortcuts (?)" onClick={() => setKeys(true)} />
      </div>
      {primaryPause === 'picture' && (
        <EventPopup game={game} act={act} queue={popQueue} resumeSpeed={clock.resumeSpeed} morePending={reasons.length > 1} onSettings={() => setPopSettings(true)}
          onNext={nextPicture}
          onResume={() => { setPopQueue([]); clock.resumeAfter(clock.resumeSpeed); }} />
      )}
      {primaryPause === 'agent' && (
        <AgentWordPopup queue={wordQueue} resumeSpeed={clock.resumeSpeed} morePending={reasons.length > 1}
          onNext={nextWord}
          onResume={() => { setWordQueue([]); clock.resumeAfter(clock.resumeSpeed); }} />
      )}
      {primaryPause === 'picture-settings' && <PopupSettings prefs={popPrefs} setPrefs={setPopPrefs} onClose={() => setPopSettings(false)} />}
      {primaryPause === 'biographies' && <Biographies network={network} scenario={network.scenario} onClose={() => setBios(false)} />}
      {ending && !setup && (
        <EndGame network={network} game={game}
          onPlayOn={() => { setEndShown(null); act({ type: 'playOn' }); }}
          onNew={() => { setEndShown(game.worthHistory.length); setSetup('menu'); }}
          onClose={() => setEndShown(game.worthHistory.length)} />
      )}
      {setup && (
        <TitleScreen scenarios={RAIL_SCENARIOS} start={setup === 'menu' ? 'new' : 'home'} canContinue={hadSave || setup !== 'first'} current={game} saveNotice={settlementError ?? simulationNotice ?? saveNotice}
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
      {primaryPause === 'report-window' && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label="Report">
          <div className="modal report">
            {showDesk(true,true)}
          </div>
        </div>
      )}
      {primaryPause === 'meeting' && meeting && (
        <MeetingModal key={meeting} network={network} game={game} railroad={meeting} act={act} onSelect={select} waiting={meetings.filter((id) => id !== meeting && boardOpen(game, id)).length} onDone={() => setMeetings((q) => q.filter((id) => id !== meeting))} />
      )}
      {primaryPause === 'banker' && <BankerNotice network={network} game={game} act={act} />}
      {primaryPause === 'shortfall' && (
        <ShortfallModal network={network} game={game} act={act} onLater={() => setBillsLater(turn)} />
      )}
      {primaryPause === 'works' && workAsk && (
        <WorksAskModal key={askKey} network={network} game={game} ask={workAsk} act={act} onLater={() => defer(askKey)} />
      )}
      {primaryPause === 'bridge' && bridgeAsk && (
        <BridgeAskModal key={bridgeKey} network={network} game={game} ask={bridgeAsk} act={act} onLater={() => defer(bridgeKey)} />
      )}
      {primaryPause === 'offer' && mergerOffer && <MergerOfferModal key={mergerOffer.id} game={game} offer={mergerOffer} act={act} onLater={() => defer(`offer:${mergerOffer.id}`)} />}
      {primaryPause === 'receiver' && receiverWarn && (
        <ReceiverWarningModal key={warnKey} game={game} warning={receiverWarn} act={act} onBuild={() => { doneWarn(receiverWarn.railroad); goTo('construction', receiverWarn.railroad); }} onLater={() => doneWarn(receiverWarn.railroad)} />
      )}
      {primaryPause === 'wages' && wageWarn && <WageWarningModal key={wagesKey} network={network} game={game} act={act} onLater={() => setWagesLater(turn)} />}
      {primaryPause === 'claim' && claimNow && <ClaimModal key={claimNow.id} game={game} claim={claimNow} act={act} onLater={() => defer(`claim:${claimNow.id}`)} />}
      {primaryPause === 'shortcuts' && <Shortcuts onClose={() => setKeys(false)} name={(t) => (t.kind === 'railroad' ? network.railroads.get(t.id)?.name : shareViewName(t.id))} />}
      {primaryPause === 'staffing' && staffing && (
        <HirePrompt key={staffing} game={game} railroad={staffing} name={network.railroads.get(staffing)!.name} act={act} onDone={() => setToStaff((q) => q.filter((s) => s.id !== staffing))} />
      )}

      <div
        className={`stage${drawer ? ' with-drawer' : ''}${deskSurface ? ' desk-drawer-active' : ''}${drawer === 'railroads' || (drawer === 'markets' && (wideMarkets || cover)) ? ' wide-drawer' : ''}${drawer === 'markets' && (wideMarkets || cover) ? ' markets-wide' : ''}${cover && (drawer === 'railroads' || drawer === 'markets') ? ' cover-drawer' : ''}`}
        style={{ '--drawer-w': deskSurface ? `min(${drawerW}px, max(280px, calc(100vw - 348px)))` : `${drawerW}px`, '--wide-w': `${drawer === 'railroads' ? drawerW : wideW}px` } as CSSProperties}
      >
        <nav className="drawer-rail" aria-label="Drawers">
          {DRAWER_GROUPS.map((g) => (
            <div key={g.label} className="rail-group" role="group" aria-label={g.label}>
              {g.drawers.map((d) => {
                const n = bubble(d.id);
                const active = d.id === 'desk' ? deskSurface : drawer === d.id;
                const label = drawerLabel(d.id, mania);
                return (
                  <Fragment key={d.id}>
                  {n > 0 && <span className="sr-only" id={`rail-new-${d.id}`}>{n} new</span>}
                  <button type="button" className={active ? 'active' : ''} aria-pressed={active} aria-keyshortcuts={d.key} aria-label={label} aria-describedby={n > 0 ? `rail-new-${d.id}` : undefined}
                    data-tip={`${label} (${d.key.toUpperCase()})`} onClick={() => setDrawer(active ? null : d.id)}>
                    <Icon name={d.icon} size={20} />
                    <span className="rail-word" aria-hidden="true">{label}</span>
                    {n > 0 && <span className="badge-count" aria-hidden="true">{n}</span>}
                  </button>
                  </Fragment>
                );
              })}
            </div>
          ))}
        </nav>

        {drawer && (
          <aside className={deskSurface ? 'drawer baron-drawer' : 'drawer'} aria-label={drawerLabel(drawer, mania)}>
            <button className="close" aria-label="Close drawer" onClick={() => setDrawer(null)}>×</button>
            {cameFrom && cameFrom !== drawer && (
              <button type="button" className="link drawer-back" data-tip="Back (Backspace)" onClick={() => setDrawer(cameFrom)}>◂ {drawerLabel(cameFrom, mania)}</button>
            )}
            {drawer === 'gazette' ? (
              <GazetteOptions prefs={gazettePrefs} setPrefs={setGazettePrefs}
                bubble={triggerOn(alertPrefs, TRIGGERS.find((t) => t.id === 'news')!)} setBubble={(on) => setAlert('news', on)} />
            ) : (
              drawer === 'markets' ? null : jumps ? (
                <div className="drawer-top">
                  {drawer !== 'personal' && <AlertMenu drawer={drawer} prefs={alertPrefs} setAlert={setAlert} />}
                  <JumpBar jumps={jumps} />
                </div>
              ) : drawer === 'personal' || drawer === 'report' || drawer === 'desk' ? null : <AlertMenu drawer={drawer} prefs={alertPrefs} setAlert={setAlert} />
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
        {/* Every drawer, the share list too, keeps one width, so the map holds still as you switch. */}
        {drawer && (drawer === 'markets' && wideMarkets
          ? <ResizeHandle side="left" width={wideW} setWidth={setWideW} label="Drag to widen or narrow the drawer" reset={1180} />
          : <ResizeHandle side="left" width={drawerW} setWidth={fitDrawer} label="Drag to widen or narrow the drawer" reset={420} />)}

        <main className="map-stage">
          <DeskRailMap fill network={network} selection={selection} route={null} onSelect={selectFromMap} pick={pickingSite ? { road: '', from: industryPick.city, to: '', via: [], spur: false } : picking ? ({ road, from: pick.tab === 'track' ? pick.from : pick.city, to: pick.tab === 'track' ? pick.to : '', via: pick.tab === 'track' ? pick.via ?? [] : [], spur: pick.tab === 'track' && !!pick.spur }) : undefined} mode={mapMode} density={game.density} controllers={controllers} projects={game.projects} roads={mapRoads} terrainColor={terrainColor} resources={resources} names={names} grown={game.cityGrowth?.index} bubbles={bubbles} />
          <div className="map-chrome bottom">
            {mapMode === 'traffic' ? <p className="quiet small map-note">Line width is last month's tons and passengers.</p>
              : tradeSide ? <p className="quiet small map-note">Circles are each city's yearly freight {tradeSide === 'production' ? 'sent out' : 'taken in'}.</p>
              : legend && <MapKey game={game} />}
          </div>
        </main>

        {marketTopic && (
          <FloatWindow title={TOPIC_LABEL[marketTopic]} onClose={() => setMarketTopic(null)} wake={marketWake} storeKey="market" start={{ x: 40, y: 40 }}>
            <MarketDetail game={game} topic={marketTopic} />
          </FloatWindow>
        )}
        {compare.open && (
          <FloatWindow title={mania ? 'Compare Railways' : 'Compare Railroads'} onClose={() => showCompare(false)} storeKey="compare" start={{ x: 60, y: 50 }}>
            <CompareRoads network={network} game={game} act={act} onSelect={select} />
          </FloatWindow>
        )}
        {legisFloat && (
          <FloatWindow title={inNation(game.scenarioId, 'The Legislatures', 'Parliament', 'The Governments')} onClose={() => setLegisFloat(false)} storeKey="legislatures" start={{ x: 40, y: 60 }}>
            <LegislaturesBody network={network} game={game} act={act} onSelect={select} />
          </FloatWindow>
        )}
        {showDetail && (
          <FloatWindow title={selectionTitle(network, selection)} onClose={() => setSelection(null)} wake={wake} domId="detail-win">
            {selection?.kind === 'state' ? (
              <StateDetail network={network} game={game} name={selection.id} act={act} onSelect={select} controllers={controllers} />
            ) : <RailDetail network={network} game={game} selection={selection} onSelect={select} act={act} onBuild={(r, t) => goTo('construction', r, t)} />}
          </FloatWindow>
        )}
        {roads.filter((w) => network.railroads.has(w.id)).map((w) => (
          <FloatWindow key={w.id} title={network.railroads.get(w.id)!.name} onClose={() => closeRoad(w.id)} wake={w.wake}
            storeKey={w.slot ? `road${w.slot + 1}` : undefined} start={w.slot ? { x: -1, y: 12 + 44 * w.slot } : undefined}
            z={7 + roads.filter((x) => x.top < w.top).length} domId={`road-win-${w.id}`} onFront={() => frontRoad(w.id)}
            tools={<RoadTools network={network} game={game} railroad={w.id} goTo={goTo} />}>
            <RailDetail network={network} game={game} selection={{ kind: 'railroad', id: w.id }} requestedTab={roadRequest?.id===w.id ? roadRequest : undefined} onSelect={select} act={act} onBuild={(r, t) => goTo('construction', r, t)} />
          </FloatWindow>
        ))}
      </div>
    </div>
  );
}

/** One of the map's controls: an icon, its name in the tooltip. */
function MapTool({ icon, on, label, tip, onClick }: { icon: IconName; on: boolean; label: string; tip: string; onClick: () => void }) {
  return (
    <button type="button" className={on ? 'active' : ''} aria-pressed={on} aria-label={label} data-tip={`${label}. ${tip}`} onClick={onClick}>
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
        <p className="quiet small">Choose the news that puts a red bubble on this tab.</p>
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

function PoliticsDrawer({ network, game, act, onSelect }: {
  network: ReturnType<typeof worldOf>['network']; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void;
}) {
  return (
    <>
      <AgentsPanel game={game} act={act} posts={['lobby', 'attorney', 'press', 'guards']} />
      <PoliticsTiles network={network} game={game} act={act} />
      <LobbyPanel network={network} game={game} act={act} onSelect={onSelect} />
      <PoolsPanel network={network} game={game} act={act} onSelect={onSelect} />
      <MorganPanel network={network} game={game} act={act} onSelect={onSelect} />
      <HoldingsPanel network={network} game={game} act={act} onSelect={onSelect} />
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
        <button key={b.id} className={`condition-box${topic === b.id ? ' active' : ''}`} aria-pressed={topic === b.id} aria-label={`${TOPIC_LABEL[b.id]}, ${b.full}`} onClick={() => onTopic(b.id)} data-tip={`${TOPIC_LABEL[b.id]}, ${b.full}. Click to open it in its own window.`}>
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
    { id: 'companies', label: 'Companies', icon: 'works', tip: 'Other companies on the Exchange, such as telegraph, steamships, mines and the like' },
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
  const { scenario, network } = worldOf(game);
  return (
    <ul className="map-key" aria-label="Map key">
      {scenario.barons.filter((b) => baronActive(game, b) && Object.values(game.companies).some((c) => c.controller === b.id)).map((b) => (
        <li key={b.id}><ColorPick id={b.id} color={baronColor(network, b.id)} own={b.color} name={b.name} />{b.firm?.short ?? b.name.split(' ').slice(-1)[0]}</li>
      ))}
      <li><ColorPick id="player" color={playerColor()} own={PLAYER_COLOR} name="your roads" />You</li>
      <li><Swatch color={INDEPENDENT_COLOR} />Independent</li>
      <li><span className="key-broad" aria-hidden="true" />Non-standard gauge</li>
    </ul>
  );
}

/** A key's colour circle: double-click it to pick another colour for that baron's roads. */
function ColorPick({ id, color, own, name }: { id: string; color: string; own: string; name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const changed = color.toLowerCase() !== own.toLowerCase();
  return (
    <span className="color-pick" data-tip={`Double-click to recolor ${name}${changed ? ', or right-click for the original' : ''}`}
      onDoubleClick={() => input.current?.click()}
      onContextMenu={(e) => { if (!changed) return; e.preventDefault(); setBaronColor(id, null); }}>
      <Swatch color={color} />
      <input ref={input} type="color" className="sr-only" tabIndex={-1} aria-label={`Color for ${name}`} value={hex(color)}
        onChange={(e) => setBaronColor(id, e.target.value.toLowerCase() === own.toLowerCase() ? null : e.target.value)} />
    </span>
  );
}

/** A colour input takes only #rrggbb. */
function hex(c: string): string {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  const m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);
  return m ? `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}` : '#000000';
}

/** What your notoriety is costing you, for the header's tooltip. */
function notorietyEffects(game: RailGameState): string {
  const effects = [
    notorietyPremium(game) > 0 && `bond buyers want ${Math.round(notorietyPremium(game) * 100)}% more interest`,
    charterOddsPenalty(game) > 0 && 'legislators shy away from your charters unless paid',
    loyaltyPenalty(game) > 0 && 'shareholders trust you less at meetings',
    game.notoriety > 60 && 'investigators are taking an interest',
  ].filter(Boolean) as string[];
  return `${Math.round(game.notoriety)} out of 100. ${effects.length ? `For now, ${effects.join(', ')}.` : `Your name is good ${inNation(game.scenarioId, 'on Wall Street and in the legislatures', 'in the City and at Westminster', 'on the Exchange and in the ministries')}.`} It fades slowly if you keep your hands clean.`;
}

