import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isBritain } from '../../sim/rail/era';
import type { Network } from '../../sim/rail/network';
import { Help, Icon, type IconName } from './Icons';
import { navigationOpen, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { callRate } from '../../sim/rail/margin';
import { grainWord, moneyWord } from '../../sim/rail/cycle';
import { exchangeOf, exchangeWorth } from '../../sim/rail/exchange';
import { businessWord, moodWord, TOPIC_LABEL, type MarketTopic } from './MarketDetail';
import { ShareList } from './ShareList';
import { ExchangePanel } from './ExchangePanel';
import { heldFirms, type CompanyPick } from './FirmStocks';
import { BrokerPanel } from './BrokerPanel';
import { HouseTiles } from './HouseTiles';
import { StreetPanel } from './StreetPanel';
import { StandingOrders } from './Orders';
import { LendingDesk } from './LendingDesk';
import { CityLots } from './CityLots';
import { heldRoadBonds } from './RailBonds';
import { TradeSizeBar } from './TradeSize';
import { SchemesList } from './SchemeDesk';
import { GoodsPanel } from './GoodsPanel';
import { hasRegionMarkets } from '../../sim/rail/regionMarkets';
import { type Selection } from './selection';

// The Markets drawer: the condition boxes and its pages.

/** The state of trade, money and the seasons, as small boxes at the top of Markets: each opens its own window. */
export function MarketConditions({ game, onTopic, topic }: { game: RailGameState; onTopic: (t: MarketTopic) => void; topic: MarketTopic | null }) {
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

type MarketTab = 'portfolio' | 'stocks' | 'companies' | 'bonds' | 'commodities' | 'goods' | 'street' | 'banks' | 'broker';
export const MARKET_TAB_KEY = 'international-finance:rail:market-tab';

/** Have the drawer open at one of its pages next time. */
export function keepMarketPage(page: 'goods' | 'companies'): void {
  try {
    localStorage.setItem(MARKET_TAB_KEY, page);
  } catch {
    // It opens where it was.
  }
}

/** Markets in pages: what you hold, then each kind of market, then your broker. */
export function MarketsDrawer({ network, selection, onSelect, game, act, top, onCover, onWide, onPrices, pricesOn, asked, onCompany }: {
  network: Network; selection: Selection; onSelect: (s: Selection) => void; game: RailGameState; act: (a: RailAction) => void; top: ReactNode;
  onCover: (cover: boolean, pause: boolean) => void; onWide: (wide: boolean) => void;
  /** Show or hide the regions' prices on the map. */
  onPrices: () => void; pricesOn: boolean;
  /** A page asked for from elsewhere, with the company to open on it; `at` changes each time. */
  asked?: { page: 'goods' | 'companies'; firm?: string; at: number };
  /** Open a company of yours in the Industry drawer. */
  onCompany?: (c: CompanyPick) => void;
}) {
  const mania = isBritain(game.scenarioId);
  const tabs: { id: MarketTab; label: string; icon: IconName; tip: string }[] = [
    { id: 'portfolio', label: 'Portfolio', icon: 'yours', tip: 'Everything you hold or are short of, your orders, and the notes you have lent' },
    { id: 'stocks', label: mania ? 'Railways' : 'Railroads', icon: 'engine', tip: mania ? 'Railway shares' : 'Railroad stocks' },
    { id: 'companies', label: 'Companies', icon: 'works', tip: 'Other companies on the Exchange, such as telegraph, steamships, mines and the like' },
    { id: 'bonds', label: 'Bonds and Loans', icon: 'bonds', tip: 'Government and corporate bonds, with the banking houses\' offerings of railroad bonds, and lending your own money' },
    { id: 'commodities', label: 'Commodities', icon: 'wheat', tip: 'Grain, metals and fuel, priced every week' },
    ...(hasRegionMarkets(game) ? [{ id: 'goods' as const, label: 'Goods', icon: 'depot' as const, tip: 'What grain, coal, iron and a day\'s work fetch in each part of the country' }] : []),
    { id: 'street', label: 'The Street', icon: 'mask', tip: 'The plungers who trade beside you, the pools they ask you into, and the companies floated on nothing' },
    { id: 'banks', label: 'Banks', icon: 'bank', tip: 'The banking houses, how each stands, and what you have with it' },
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
  // Asked for while the drawer is open. When it opens afresh it reads the page kept above.
  const answered = useRef(asked?.at);
  useEffect(() => {
    if (!asked || asked.at === answered.current) return;
    answered.current = asked.at;
    setTabState(asked.page);
  }, [asked]);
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
        {tab !== 'broker' && tab !== 'goods' && tab !== 'banks' && <TradeSizeBar unit={tab === 'stocks' || tab === 'street' ? 'Shares' : tab === 'portfolio' ? 'Shares or lots' : 'Lots'} />}
      </div>
      {tab === 'portfolio' && <>
        <SchemesList game={game} act={act} />
        <StandingOrders game={game} act={act} />
        <ShareList flat mineOnly network={network} game={game} act={act} selection={selection} onSelect={onSelect} onCover={onCover} onWide={onWide} />
        {(exchangeWorth(game) > 0 || Object.keys(exchangeOf(game).short ?? {}).length > 0 || heldRoadBonds(game).length > 0 || heldFirms(game).length > 0) && <ExchangePanel game={game} act={act} mineOnly title="On the Exchange" onRoad={(id) => onSelect({ kind: 'railroad', id })} onCity={(id) => onSelect({ kind: 'city', id })} onCompany={onCompany} />}
        {(game.loansOut?.length ?? 0) > 0 && <LendingDesk game={game} act={act} notesOnly />}
        <CityLots game={game} act={act} onCity={(id) => onSelect({ kind: 'city', id })} />
      </>}
      {tab === 'stocks' && <>
        <ShareList flat noFold network={network} game={game} act={act} selection={selection} onSelect={onSelect} onCover={onCover} onWide={onWide} />
      </>}
      {tab === 'companies' && <ExchangePanel game={game} act={act} groups={['stock']} title="Company Stocks" fill onCity={(id) => onSelect({ kind: 'city', id })} onCompany={onCompany} firmAsked={asked?.firm ? { key: asked.firm, at: asked.at } : undefined} />}
      {tab === 'bonds' && <>
        <ExchangePanel game={game} act={act} groups={['government', 'corporate']} title="Bonds" onRoad={(id) => onSelect({ kind: 'railroad', id })} />
        <LendingDesk game={game} act={act} />
      </>}
      {tab === 'commodities' && <ExchangePanel game={game} act={act} groups={['agriculture', 'metals', 'energy']} title="Commodities" fill />}
      {tab === 'goods' && <GoodsPanel game={game} onMap={onPrices} mapOn={pricesOn} />}
      {tab === 'street' && <StreetPanel game={game} act={act} />}
      {tab === 'banks' && <HouseTiles game={game} network={network} onSelect={onSelect} />}
      {tab === 'broker' && <BrokerPanel game={game} act={act} />}
    </>
  );
}
