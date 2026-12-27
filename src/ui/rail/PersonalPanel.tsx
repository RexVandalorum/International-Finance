import { PAIRINGS, pairingsOf } from '../../sim/rail/pairings';
import { pairingTip, UpbringingChips } from './NewGame';
import { priced } from '../../sim/rail/prices';
import { useState, type ReactNode } from 'react';
import { isBritain, inNation, nationOf, isGermany, isJapan } from '../../sim/rail/era';
import { Help, Icon, type IconName } from './Icons';
import { collateral, LOAN_STEP, loanLimit, loanProblem, loanRate, loanRoom, personalLoan } from '../../sim/rail/loans';
import {
  HOMES, homeCost, homeOf, flightTerms, CHARITIES, TRIPS, charityProblem, ITEMS, itemProblem, MATCHES, marryProblem, suitChance, suitWorth, MOVE_COST, possessionsValue, standingTarget, upkeep, standingBenefits, type Match,
  artMarket, giftsOf, isGift, ownedVariant, paintingPrice, paintingProblem, paintingsOf, paintingValue, swapCost, tripProblem, variantsOf, type Painting, type VariantKind,
} from '../../sim/rail/personal';
import { inYear } from '../../sim/rail/spendingCatalog';
import { adoptProblem, ageOf, agesOn, childKey, deathOdds, heirOf } from '../../sim/rail/succession';
import { paintingArt, tileArt } from './spendingArt';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { TRAITS } from '../../sim/rail/traits';
import { fortuneOf, OfficeDoor } from './officeDoor';
import { formatDollars } from '../format';
import { Likeness } from '../paint/Likeness';
import { BaronPortrait } from '../paint/BaronPortrait';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { backersDue, backgroundOf, buyOutProblem, MISSED_LIMIT } from '../../sim/rail/backgrounds';
import { AdvanceDesk } from './FinanceHousesPanel';
import { GuaranteeDesk } from './RegulationPanel';
import { onMapCities } from '../../sim/rail/edgeTowns';

export function standingWord(s: number): string {
  if (s >= 70) return 'At the top of society';
  if (s >= 45) return 'Received everywhere';
  if (s >= 25) return 'Respectable';
  if (s >= 10) return 'New money';
  return 'Unknown to society';
}

/** You, your family, your houses and your amusements. */
const suitWord = (p: number) => (p >= 0.8 ? 'Her family would be glad of you.' : p >= 0.6 ? 'Her family is likely to accept.' : p >= 0.4 ? 'It could go either way.' : p >= 0.2 ? 'Her family is likely to refuse you.' : 'Her family would not hear of it.');

type PersonalTab = 'society' | 'banker' | 'spending' | 'gallery';
const PERSONAL_TABS: { id: PersonalTab; label: string; icon: IconName; tip: string }[] = [
  { id: 'society', label: 'Society', icon: 'tophat', tip: 'You, your standing, your family and your home' },
  { id: 'banker', label: 'Banker', icon: 'bank', tip: 'Borrow on your own note against what you own' },
  { id: 'spending', label: 'Spending', icon: 'house', tip: 'Houses, amusements and good works' },
  { id: 'gallery', label: 'Gallery', icon: 'picture', tip: 'Your Old Masters, and what the dealers have this season' },
];
const TAB_KEY = 'international-finance:rail:personal-tab';

export function PersonalPanel({ network, game, act, requestedTab }: { network: Network; game: RailGameState; act: (a: RailAction) => void; requestedTab?: 'banker' | 'spending' }) {
  const [tab, setTabState] = useState<PersonalTab>(() => {
    if (requestedTab) return requestedTab;
    try {
      const t = localStorage.getItem(TAB_KEY);
      return t === 'banker' || t === 'spending' || t === 'gallery' ? t : 'society';
    } catch {
      return 'society';
    }
  });
  const setTab = (t: PersonalTab) => {
    setTabState(t);
    try {
      localStorage.setItem(TAB_KEY, t);
    } catch {
      // Lasts for this visit.
    }
  };
  const me = game.player;
  const p = game.personal;
  if (!me || !p) return <section className="panel"><p className="quiet">This game was started before private lives were kept. Start a new game from the Game menu to have one.</p></section>;
  const homes = onMapCities(network.cities.values()).filter((c) => c.population >= 40_000).sort((a, b) => b.population - a.population);
  const homeCity = network.cities.get(p.home);
  const age = game.year - me.born;
  const matches = Object.keys(MATCHES) as Match[];
  const worth = suitWorth(game);
  return (
    <>
      <nav className="detail-tabs personal-tabs" role="tablist" aria-label="Private life">
        {PERSONAL_TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} aria-label={t.label} data-tip={t.tip} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} /><span>{t.label}</span>
          </button>
        ))}
      </nav>
      {tab === 'banker' && <><LoanDesk game={game} act={act} /><AdvanceDesk game={game} act={act} /><GuaranteeDesk game={game} act={act} /></>}
      {tab === 'spending' && <SpendingDesk game={game} act={act} home={homeCity?.name ?? ''} toGallery={() => setTab('gallery')} />}
      {tab === 'gallery' && <GalleryDesk game={game} act={act} />}
      {tab === 'society' && <>
      <section className="panel personal">
        <div className="me">
          {me.baron ? <BaronPortrait scenarioId={network.scenario.id} id={me.baron} size={84} label={me.name} /> : <Likeness p={me.portrait ?? DEFAULT_PORTRAIT} size={84} label={me.name} />}
          <div>
            <h2>{me.name}</h2>
            <p className="small quiet">Born {me.born}, aged {age}. Lives in {homeCity?.name ?? p.home}.</p>
            <p className="small"><strong>{standingWord(p.standing)}</strong> <span className="quiet">· standing {Math.round(p.standing)} out of 100, heading for {Math.round(standingTarget(game))}</span><Help topic="standing" /></p>
          </div>
        </div>
        <UpbringingChips upbringing={me.upbringing} />
        {me.traits.length > 0 && (
          <p className="trait-chips">
            {me.traits.map((t) => <span key={t} className="trait-chip" tabIndex={0} data-tip={`${TRAITS[t].good} ${TRAITS[t].bad}`}>{TRAITS[t].label}</span>)}
            {pairingsOf(me).map((id) => <span key={id} className="trait-chip pairing-chip" tabIndex={0} data-tip={pairingTip(PAIRINGS[id]!)}>✦ {PAIRINGS[id]!.label}</span>)}
          </p>
        )}
        <div className="standing-bar" role="img" aria-label={`Standing ${Math.round(p.standing)} of 100`}><span style={{ width: `${p.standing}%` }} /><i style={{ left: `${standingTarget(game)}%` }} /></div>
        <h3 className="standing-head">What society does for you</h3>
        <table className="standing-perks small">
          <tbody>
            {standingBenefits(game).map((b) => (
              <tr key={b.label}><th scope="row">{b.label}</th><td>{b.now}</td><td className="quiet">up to {b.most}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <BackgroundDesk game={game} act={act} />

      <section className="panel">
        <h2>Family<Help topic="family" /></h2>
        {p.spouse ? (
          <p className="small">Married to <strong>{p.spouse.name}</strong>{p.spouse.match !== 'love' || game.playingAs ? '' : ', for love'}. {game.playingAs ? '' : MATCHES[p.spouse.match].blurb}</p>
        ) : (
          <>
            <p className="small">You are a bachelor. Society has views on whom you should marry.</p>
            <ul className="plain">
              {matches.map((m) => (
                <li key={m} className="item-row">
                  <span><strong>{MATCHES[m].label}.</strong> <span className="small quiet">{MATCHES[m].blurb}</span>{m !== 'love' && <span className={`small suit ${suitChance(game, m, worth) < 0.4 ? 'down' : 'quiet'}`}> {suitWord(suitChance(game, m, worth))}</span>}</span>
                  <button className="link small" disabled={!!marryProblem(game, m)} data-tip={marryProblem(game, m) ?? (m === 'love' ? 'She will have you as you are' : 'Her family weighs your standing in society, your fortune and your name in the papers')} onClick={() => act({ type: 'marry', match: m })}>Propose</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {p.children.length > 0
          ? <p className="small">Your children are {p.children.map((c) => `${c.name} (${game.year - c.born < 1 ? 'an infant' : game.year - c.born})`).join(', ')}.</p>
          : p.spouse && <p className="small quiet">No children yet.</p>}
        {agesOn(game) && <HeirRow game={game} act={act} />}
      </section>

      <section className="panel">
        <h2 data-tip={homeCity?.state === 'District of Columbia' ? 'Congress sits at your door, though no state legislature counts you as its own.' : isBritain(game.scenarioId) ? `The committees on ${homeCity?.state === 'England' ? 'English' : homeCity?.state === 'Wales' ? 'Welsh' : 'Scottish'} bills are a little kinder to a man who lives there.` : isGermany(game.scenarioId) ? `The government of ${homeCity?.state} is a little kinder to a man of property who lives there.` : isJapan(game.scenarioId) ? `The governor of ${homeCity?.state} is a little kinder to a man of property who lives there.` : `The ${homeCity?.state} legislature is a little kinder to a magnate who lives in the state.`}>Home<Help topic="home" /></h2>
        <label className="desk-row">
          <span>Move to</span>
          <select value={p.home} onChange={(e) => act({ type: 'moveHome', city: e.target.value })} disabled={game.cash < priced(game, MOVE_COST)} data-tip={game.cash < priced(game, MOVE_COST) ? `Moving costs ${formatDollars(priced(game, MOVE_COST))}` : `Moving costs ${formatDollars(priced(game, MOVE_COST))}, and the ${inNation(game.scenarioId, 'legislature', 'committee', 'government', 'governor')} of your home ${inNation(game.scenarioId, 'state', 'country', 'state', 'prefecture')} is a little kinder`}>
            {homes.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
          </select>
        </label>
        <p className="quiet small">Moving costs {formatDollars(priced(game, MOVE_COST))}.</p>
      </section>

      <FleeDesk game={game} act={act} />
      </>}
    </>
  );
}

/** A tile's painted picture. */
function TileArt({ src, alt }: { src?: string; alt: string }) {
  return src ? <img className="item-art painted-item-art" src={src} alt={alt} width={88} height={52} /> : null;
}

const optionText = (name: string, extra = '') => `${name}${extra}`;

/** Houses, amusements and good works, as cards with a picture: the story of each in its tooltip. */
function SpendingDesk({ game, act, home, toGallery }: { game: RailGameState; act: (a: RailAction) => void; home: string; toGallery: () => void }) {
  const p = game.personal!;
  return (
    <section className="panel">
      <h2>Spending Your Own Money<Help topic="spending" /></h2>
      <p className="small">Upkeep {formatDollars(upkeep(game))} a month. What you own would fetch about <OfficeDoor to={possessionsValue(game) > 0 && fortuneOf('possessions')}>{formatDollars(possessionsValue(game))}</OfficeDoor>, and counts in your net worth.</p>
      <h3>Where You Live</h3>
      <ul className="plain item-cards homes" role="radiogroup" aria-label="Where you live">
        {HOMES.map((id) => {
          const it = ITEMS[id];
          const here = homeOf(p) === id;
          const problem = here ? null : itemProblem(game, id);
          const cost = homeCost(game, id);
          const label = id === 'mansion' && home && nationOf(game.scenarioId) === 'us' ? `${it.label} in ${home}` : it.label;
          return (
            <li key={id} className={`item-card${here ? ' owned' : ''}`} data-tip={`${it.blurb} Upkeep ${formatDollars(priced(game, it.upkeep))} a month.`}>
              <strong>{label}</strong>
              <TileArt src={tileArt(id)} alt="" />
              <span className="small quiet">{it.cost ? formatDollars(priced(game, it.cost)) : 'Rented'} · standing +{it.standing}</span>
              {here
                ? <span className="small"><strong>You live here</strong></span>
                : <button role="radio" aria-checked={false} className="secondary small" disabled={!!problem} data-tip={problem ?? (cost >= 0 ? `Costs ${formatDollars(cost)} after your present home is sold` : `Your present home sells for ${formatDollars(-cost)} more than this costs`)} onClick={() => act({ type: 'buyItem', item: id })}>
                    {cost > 0 ? `Move here, ${formatDollars(cost)}` : cost < 0 ? `Move here, +${formatDollars(-cost)}` : 'Move here'}
                  </button>}
            </li>
          );
        })}
      </ul>
      <h3>Possessions</h3>
      <ul className="plain item-cards">
        {(['newport', 'yacht', 'railcar', 'opera', 'trotters'] as VariantKind[]).map((id) => <ChoiceTile key={id} id={id} game={game} act={act} />)}
        <ArtTile game={game} act={act} toGallery={toGallery} />
      </ul>
      <h3>Good Works and Seasons Away</h3>
      <ul className="plain item-cards">
        <ChoiceTile id="church" game={game} act={act} />
        <ChoiceTile id="university" game={game} act={act} />
        <CharityTile game={game} act={act} />
        <TripTile game={game} act={act} />
      </ul>
    </section>
  );
}

/** A possession or a gift that comes in several choices: pick one from the list, then buy, trade or give. */
function ChoiceTile({ id, game, act }: { id: VariantKind; game: RailGameState; act: (a: RailAction) => void }) {
  const p = game.personal!;
  const gift = isGift(id);
  const given = gift ? giftsOf(p).filter((g) => g.startsWith(`${id}:`)).map((g) => g.split(':')[1]) : [];
  const owned = !gift && p.owned[id] ? ownedVariant(p, id) : undefined;
  const choices = variantsOf(id).filter((v) => inYear(v, game.year) || v.id === owned?.id);
  const first = owned?.id ?? (choices.find((v) => !given.includes(v.id) && priced(game, v.cost) <= game.cash) ?? choices.find((v) => !given.includes(v.id)) ?? choices[0])?.id;
  const [pick, setPick] = useState<string | undefined>(undefined);
  const v = choices.find((x) => x.id === (pick ?? first)) ?? choices[0];
  if (!v) return null;
  const problem = itemProblem(game, id, v.id);
  const mine = owned?.id === v.id;
  const cost = gift ? priced(game, v.cost) : swapCost(game, id, v);
  const tip = `${v.blurb}${v.upkeep ? ` Upkeep ${formatDollars(priced(game, v.upkeep))} a month.` : ''}${v.absolves ? ` Notoriety -${v.absolves}.` : ''}`;
  return (
    <li className={`item-card${owned || given.length ? ' owned' : ''}`} data-tip={tip}>
      <strong>{ITEMS[id].label}</strong>
      <TileArt src={tileArt(id, v.id)} alt={v.name} />
      <select className="item-choice" value={v.id} aria-label={`Choose ${ITEMS[id].label.toLowerCase()}`} onChange={(e) => setPick(e.target.value)}>
        {choices.map((x) => <option key={x.id} value={x.id}>{optionText(x.name, x.id === owned?.id ? ' (yours)' : given.includes(x.id) ? ' (given)' : '')}</option>)}
      </select>
      <span className="small quiet">{formatDollars(priced(game, v.cost))} · standing +{v.standing}</span>
      {mine
        ? (v.resale > 0 ? <button className="link small" onClick={() => act({ type: 'sellItem', item: id })}>Sell ({formatDollars(priced(game, v.cost) * v.resale)})</button> : <span className="small quiet">Yours</span>)
        : gift && given.includes(v.id)
          ? <span className="small quiet">Given</span>
          : <button className="secondary small" disabled={!!problem} data-tip={problem ?? (owned ? `${formatDollars(cost)} after the old one is sold` : undefined)} onClick={() => act({ type: 'buyItem', item: id, variant: v.id })}>
              {gift ? 'Give' : owned ? (cost >= 0 ? `Trade up, ${formatDollars(cost)}` : `Trade down, +${formatDollars(-cost)}`) : 'Buy'}
            </button>}
    </li>
  );
}

/** Old Masters: pick from what the dealers have this season. Buy as many as you like. */
function ArtTile({ game, act, toGallery }: { game: RailGameState; act: (a: RailAction) => void; toGallery: () => void }) {
  const p = game.personal!;
  const market = artMarket(game);
  const hung = paintingsOf(p);
  const [pick, setPick] = useState<string | undefined>(undefined);
  const pt = market.find((x) => x.id === pick) ?? market[0];
  const problem = pt ? paintingProblem(game, pt.id) : 'The dealers have nothing this season.';
  return (
    <li className={`item-card${hung.length ? ' owned' : ''}`} data-tip={`${ITEMS.art.blurb} The dealers bring new pictures each quarter, and each adds its own standing.${p.dealers && p.dealers.until >= game.year * 12 + game.month ? ` They give you ${Math.round(p.dealers.off * 100)}% off after your tour.` : ''}`}>
      <strong>{ITEMS.art.label}</strong>
      <TileArt src={tileArt('art')} alt="" />
      {pt && (
        <select className="item-choice" value={pt.id} aria-label="Choose a painting" onChange={(e) => setPick(e.target.value)}>
          {market.map((x) => <option key={x.id} value={x.id}>{optionText(`${x.artist}, ${x.title}`)}</option>)}
        </select>
      )}
      <span className="small quiet">{pt ? `${formatDollars(paintingPrice(game, pt))} · standing +${pt.standing} · ` : ''}<button className="link small" onClick={toGallery}>{hung.length ? `${hung.length} in your gallery` : 'Your gallery'}</button></span>
      <button className="secondary small" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => pt && act({ type: 'buyPainting', painting: pt.id })}>Buy</button>
    </li>
  );
}

/** Charity, once a year, at three sizes. */
function CharityTile({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [pick, setPick] = useState('hospital');
  const c = CHARITIES.find((x) => x.id === pick) ?? CHARITIES[0]!;
  const problem = charityProblem(game, c.id);
  return (
    <li className={`item-card${game.personal?.charityYear === game.year ? ' owned' : ''}`} data-tip={`${c.blurb} Once a year.${c.absolves ? ` Notoriety -${c.absolves}.` : ''}`}>
      <strong>Give to Charity</strong>
      <TileArt src={tileArt('charity', c.id)} alt={c.name} />
      <select className="item-choice" value={c.id} aria-label="Choose a gift" onChange={(e) => setPick(e.target.value)}>
        {CHARITIES.map((x) => <option key={x.id} value={x.id}>{optionText(x.name)}</option>)}
      </select>
      <span className="small quiet">{formatDollars(priced(game, c.cost))} · standing +{c.standing}</span>
      <button className="secondary small" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act({ type: 'charity', level: c.id })}>Give</button>
    </li>
  );
}

/** A season away, once a year. */
function TripTile({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const trips = TRIPS.filter((t) => inYear(t, game.year));
  const [pick, setPick] = useState<string | undefined>(undefined);
  const t = trips.find((x) => x.id === pick) ?? trips[0];
  if (!t) return null;
  const problem = tripProblem(game, t.id);
  return (
    <li className={`item-card${game.personal?.tripYear === game.year ? ' owned' : ''}`} data-tip={`${t.blurb} Once a year.${t.artDiscount ? ` Old Masters ${Math.round(t.artDiscount * 100)}% cheaper for a year.` : ''}${t.absolves ? ` Notoriety -${t.absolves}.` : ''}`}>
      <strong>A Season Away</strong>
      <TileArt src={tileArt('trip', t.id)} alt={t.name} />
      <select className="item-choice" value={t.id} aria-label="Choose a trip" onChange={(e) => setPick(e.target.value)}>
        {trips.map((x) => <option key={x.id} value={x.id}>{optionText(x.name)}</option>)}
      </select>
      <span className="small quiet">{formatDollars(priced(game, t.cost))} · standing +{t.standing}</span>
      <button className="secondary small" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act({ type: 'trip', trip: t.id })}>Go</button>
    </li>
  );
}

/** Your pictures on the wall, and what the dealers have this season. */
function GalleryDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const p = game.personal!;
  const hung = paintingsOf(p);
  const market = artMarket(game);
  const total = hung.reduce((s, x) => s + paintingValue(game, x), 0);
  const frame = (pt: Painting, button: ReactNode) => (
    <figure key={pt.id} className="gallery-piece" data-tip={`${pt.artist}, ${pt.painted}. Standing +${pt.standing}.`}>
      <img src={paintingArt(pt.id)} className="painted-gallery-art" alt={`${pt.title}, by ${pt.artist}`} />
      <figcaption><strong>{pt.title}</strong><span>{pt.artist}</span>{button}</figcaption>
    </figure>
  );
  return (
    <>
      <section className="panel gallery">
        <h2>Your Gallery</h2>
        {hung.length
          ? <p className="small">{hung.length} picture{hung.length === 1 ? '' : 's'}, worth {formatDollars(total)} · standing +{hung.reduce((s, x) => s + x.standing, 0)}</p>
          : <p className="small quiet">The walls are bare.</p>}
        <div className="gallery-wall">
          {hung.map((pt) => frame(pt, <button className="link small" data-tip={`Sell for ${formatDollars(paintingValue(game, pt))}`} onClick={() => act({ type: 'sellItem', item: `art:${pt.id}` })}>Sell</button>))}
        </div>
      </section>
      <section className="panel gallery">
        <h2>At the Dealers This Season</h2>
        <div className="gallery-wall dealers">
          {market.map((pt) => {
            const problem = paintingProblem(game, pt.id);
            return frame(pt, <button className="secondary small" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act({ type: 'buyPainting', painting: pt.id })}>Buy, {formatDollars(paintingPrice(game, pt))}</button>);
          })}
        </div>
      </section>
    </>
  );
}

/** The last resort: take ship abroad, out of the courts' reach. */
function FleeDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [sure, setSure] = useState(false);
  if (game.finished) return null;
  const { left, cost } = flightTerms(game);
  const law = game.legal;
  const trouble = (law?.warrants.length ?? 0) + (law?.judgments?.length ?? 0);
  return (
    <section className="panel flee-desk">
      <h2>Flee the Country</h2>
      {trouble > 0 && <p className="small"><strong>{trouble} warrant{trouble === 1 ? '' : 's'} or judgment{trouble === 1 ? '' : 's'}</strong> stand against you.</p>}
      {!sure
        ? <button className="secondary" data-tip={isGermany(game.scenarioId) ? 'Take the night train to Bremen and a berth to New York, as half the debtors of Germany have done before you.' : isBritain(game.scenarioId) ? 'Take the night mail to Dover and the packet for Boulogne, where English debtors live cheaply and no writ can follow.' : isJapan(game.scenarioId) ? 'Go down to Yokohama after dark and take a berth on the Pacific Mail for San Francisco, under another name.' : 'Take the night steamer for Havana and a ship for Spain, as Boss Tweed did.'} onClick={() => setSure(true)}>Flee the country…</button>
        : (
          <div className="flee-confirm">
            <p className="small"><strong>This ends the game.</strong> No court can jail you, and your career is summed up with the fortune you take with you. You would leave behind your houses and possessions{left > 0 ? `, worth about ${formatDollars(left)}` : ''}, and passage and a hurried sale would cost about {formatDollars(cost)}.</p>
            <button className="primary" onClick={() => act({ type: 'flee' })}>Take ship tonight</button>
            <button className="link" onClick={() => setSure(false)}>Stay and face it</button>
          </div>
        )}
    </section>
  );
}

/** Borrowing on your own note, against your shares and possessions. */
/** Where your money came from, and whom you answer to for it. */
function BackgroundDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const bg = backgroundOf(game);
  if (!bg) return null;
  const b = game.backers;
  const problem = buyOutProblem(game);
  const flags = game.backgroundFlags ?? {};
  return (
    <section className="panel background-desk">
      <h2>{bg.label}<Help topic="backgrounds" /></h2>
      <p className="small">{bg.edge} <span className="down">{bg.catch}</span></p>
      <p className="small quiet">{bg.cast}</p>
      {bg.id === 'heir' && <p className="small">{flags.disowned ? 'The family has closed its doors to you.' : flags.cutOff ? 'The trust pays you nothing while your name is in the papers.' : 'The family trust pays you $4,000 a month.'}</p>}
      {b ? (
        <>
          <dl className="facts">
            <div><dt>Their capital in your hands</dt><dd>{formatDollars(b.capital)}</dd></div>
            <div><dt>Due each quarter</dt><dd>{formatDollars(backersDue(game))}, at {Math.round(b.rate * 100)}% a year</dd></div>
            <div><dt>Payments missed</dt><dd className={b.missed ? 'down' : ''}>{b.missed} of the {MISSED_LIMIT} they will bear</dd></div>
          </dl>
          <button className="secondary" disabled={!!problem} data-tip={problem ?? 'Return all of their capital and answer to no one'} onClick={() => act({ type: 'buyOutBackers' })}>Pay them off, {formatDollars(b.capital)}</button>
          {problem && <p className="small quiet">{problem}</p>}
        </>
      ) : bg.backed ? <p className="small">You have returned their capital, and answer to no one.</p> : null}
    </section>
  );
}

/** Your banker's desk. `bare` drops the panel and heading, for the Agents drawer's banker tile. */
export function LoanDesk({ game, act, bare }: { game: RailGameState; act: (a: RailAction) => void; bare?: boolean }) {
  const loan = personalLoan(game);
  const room = loanRoom(game);
  const limit = loanLimit(game);
  const sec = collateral(game);
  const [want, setWant] = useState(0);
  const amount = Math.min(room, want || Math.min(room, 100_000));
  const steps = [...new Set([25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000, 2_500_000].filter((n) => n < room).concat(room))].filter((n) => n >= LOAN_STEP);
  return (
    <section className={bare ? 'loan-desk' : 'panel loan-desk'}>
      {!bare && <h2>Your Banker<Help topic="loans" /></h2>}
      <dl className="facts">
        <div><dt>Shares, less your broker's loan</dt><dd>{formatDollars(sec.shares)}</dd></div>
        <div><dt>Personal assets</dt><dd>{formatDollars(sec.goods)}</dd></div>
        <div><dt>He will lend up to</dt><dd>{formatDollars(limit)}</dd></div>
        <div><dt>You owe him</dt><dd className={loan > limit ? 'down' : ''}>{formatDollars(loan)}{loan > 0 ? `, costing ${formatDollars((loan * loanRate(game)) / 12)} a month` : ''}</dd></div>
      </dl>
      {steps.length > 0 ? (
        <label className="desk-row">
          <span>Borrow</span>
          <select value={amount} onChange={(e) => setWant(Number(e.target.value))}>
            {steps.map((n) => <option key={n} value={n}>{formatDollars(n)}{n === room ? ', all he will lend' : ''}</option>)}
          </select>
        </label>
      ) : <p className="quiet small">{loanProblem(game, LOAN_STEP) ?? 'Your banker will lend no more on what you own.'}</p>}
      <div className="pool-actions">
        <button className="secondary" disabled={steps.length === 0 || !!loanProblem(game, amount)} data-tip={loanProblem(game, amount) ?? `At ${(loanRate(game) * 100).toFixed(1)}% a year`} onClick={() => act({ type: 'takeLoan', amount })}>Borrow at {(loanRate(game) * 100).toFixed(1)}%</button>
      </div>
      {loan > 0 ? (
        <div className="repay-row" role="group" aria-label="Pay back part of the loan">
          <span className="label">Pay back</span>
          {[0.1, 0.2, 0.35, 0.5, 0.75, 1].map((f) => {
            const sum = Math.round(loan * f);
            return <button key={f} className="chip" disabled={sum > game.cash || sum < 1} data-tip={sum > game.cash ? `${formatDollars(sum)} is more than your cash` : `${formatDollars(sum)} of the ${formatDollars(loan)} you owe`} onClick={() => act({ type: 'repayLoan', amount: sum })}>{Math.round(f * 100)}%</button>;
          })}
        </div>
      ) : <p className="quiet small">You owe him nothing.</p>}
    </section>
  );
}

/** Your age, the odds of another year, and who inherits. */
function HeirRow({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const p = game.personal!;
  const age = ageOf(game);
  const odds = deathOdds(age);
  const heir = heirOf(game);
  const why = adoptProblem(game);
  return (
    <div className="heir-row small">
      <p data-tip="The odds of dying within the year. They double every eight years after sixty.">
        You are {age}. {odds >= 0.01 ? `About one chance in ${Math.max(2, Math.round(1 / odds))} of dying this year.` : 'In good health.'}
      </p>
      {p.children.length > 1 && (
        <label className="desk-row">
          <span>Heir</span>
          <select value={heir ? childKey(heir) : ''} onChange={(e) => act({ type: 'chooseHeir', child: e.target.value })}
            data-tip="A daughter inherits through her husband, who takes the family name">
            {p.children.map((c) => <option key={childKey(c)} value={childKey(c)}>{c.name}, {game.year - c.born}</option>)}
          </select>
        </label>
      )}
      {p.children.length === 1 && heir && <p>{heir.name} will inherit.</p>}
      {!p.children.length && (
        <p>
          No heir. The house ends with you.{' '}
          <button className="link small" disabled={!!why} data-tip={why ?? 'A nephew of twenty or so takes your name and a desk in your office'} onClick={() => act({ type: 'adopt' })}>Adopt an heir</button>
        </p>
      )}
    </div>
  );
}
