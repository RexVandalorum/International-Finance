import { priced } from '../../sim/rail/prices';
import { useState, type ReactNode } from 'react';
import { OFFICE_TITLE, officialsOf } from '../../sim/rail/charters';
import { CAMPAIGN_TIERS, campaignCost, campaignLift, campaignProblem, nextElection, PRESIDENTS, raceCost, raceOdds, raceProblem } from '../../sim/rail/elections';
import { HOUSE, railwayMembers, yourMembers } from '../../sim/rail/railwayMembers';
import { BILLS } from '../../sim/rail/federal';
import { opinionWord } from '../../sim/rail/opinion';
import { homeState, officeTitle, runCost, runProblem, winChance, type OfficeKind } from '../../sim/rail/office';
import { isBritain, inNation, nationOf, isGermany, isInterest, isJapan, isWorldMap } from '../../sim/rail/era';
import { BOSSES, bossesNow } from '../../sim/rail/bosses';
import { BossRow } from './BossesPanel';
import { iousIn } from '../../sim/rail/favours';
import { GAIN_ORDER, gainLeft, GAINS, influence } from '../../sim/rail/lobbying';
import { debates, hired, isTarget, lobbySpend } from '../../sim/rail/lobbyist';
import type { Network } from '../../sim/rail/network';
import { BUY_NOTORIETY, CONGRESS, SESSION_MONTHS, effectiveMood, GRANGER_CAP, LEGISLATURES, moodWord, politicsProblem } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { milesInAll, partyControl, peopleIn, roadsIn, STATE_FACTS } from '../../sim/rail/states';
import { formatDollars, formatDollarsCompact } from '../format';
import { ENDORSERS, hasEndorsements } from '../../sim/rail/endorsements';
import { leasesConvicts } from '../../sim/rail/convicts';
import { ConvictLeaseDesk, StateAid } from './StateAid';
import { FederalBills, influenceWord, StateBills } from './LegislaturesPanel';
import { ProjectOrder } from './LobbyPanel';
import { Swatch } from './RailDetail';
import { BlocPie, HousePie } from './StatePies';
import { ShareBars } from './CityPanel';
import { statePeople } from '../../sim/rail/statePeople';
import { populationNow } from '../../sim/rail/growth';
import { MembersList } from './MembersPanel';
import { hasBlocs } from '../../sim/rail/blocs';
import { houseOf, PARTIES } from '../../sim/rail/parties';
import { baronColor, type Controllers, type Selection } from './selection';
import { onMapCities } from '../../sim/rail/edgeTowns';

interface StateTileProps { label: string; value: ReactNode; sub?: ReactNode | undefined; tone?: 'up' | 'down' | undefined; tip?: string | undefined }

/** One figure of a state, laid out like the city tiles. */
function StateTile({ label, value, sub, tone, tip }: StateTileProps) {
  return (
    <div className="city-tile static" data-tip={tip}>
      <span className="city-tile-label">{label}</span>
      <strong className={tone ?? ''}>{value}</strong>
      {sub && <span className="quiet">{sub}</span>}
    </div>
  );
}

/** The state's people, which opens on where they were born, what they do and how well off they are. */
function StatePopulation({ game, name }: { game: RailGameState; name: string }) {
  const facts = STATE_FACTS[name];
  const p = statePeople(game, name);
  if (!facts && !p) return null;
  const people = facts ? peopleIn(name, game.year) : p!.people;
  return (
    <details className="city-pop">
      <summary>
        <span className="label">Population</span> <strong>{people.toLocaleString('en-US')}</strong>
        {facts && <span className="quiet small">about {facts.towns} in 100 in towns</span>}
      </summary>
      <div className="city-pop-body">
        {facts && (
          <table className="kv report-sheet city-census">
            <tbody>
              <tr><th scope="row">Born abroad</th><td className="num">about {facts.foreign} in 100</td></tr>
              <tr><th scope="row">Lives by</th><td>{facts.trades}</td></tr>
              {p && <tr><th scope="row" data-tip="The towns of the state on the map">In the towns shown</th><td className="num">{p.inTowns.toLocaleString('en-US')}</td></tr>}
            </tbody>
          </table>
        )}
        {p && (
          <>
            <ShareBars title="Where They Were Born" tip="The town figures weighed by the size of each town, with the country people counted as farm folk of the state" rows={p.origins} />
            <ShareBars title="How They Earn a Living" tip="Working people by their trade, from the towns and the countryside" rows={p.occupations} />
            <ShareBars title="How Well Off" tip="Families by their means. Hard times and works towns mean more poor" rows={p.wealth} />
          </>
        )}
      </div>
    </details>
  );
}

const HOLD = { narrow: 'by a few seats', fair: 'by a fair majority', safe: 'by a wide majority' } as const;

/** A state, or Congress, in full: its people, who runs it, what is before it and what your money can do there. */
export function StateDetail({ network, game, name, act, onSelect, controllers }: {
  network: Network; game: RailGameState; name: string; act: (a: RailAction) => void; onSelect: (s: Selection) => void;
  controllers: Controllers;
}) {
  const [lobbying, setLobbying] = useState<number | null>(null);
  const info = LEGISLATURES[name];
  const l = game.legislatures?.[name];
  if (!info || !l) return <section className="panel rail-detail"><p className="quiet">Nothing is known of {name}.</p></section>;
  const federal = name === CONGRESS;
  const mood = effectiveMood(game, name);
  const inf = influence(game, name);
  const party = partyControl(game, name);
  const house = houseOf(game, name);
  const next = nextElection(game);
  const up = debates(game).filter((d) => d.body === name);
  // Where the house has named members, the Speaker and the chairman are listed among them.
  const officials = federal ? [] : officialsOf(name, game).filter((o) => !hasBlocs(game, name) || o.office === 'governor');
  const roads = federal ? [] : roadsIn(game, name);
  const cities = federal ? [] : onMapCities(network.cities.values()).filter((c) => c.state === name).sort((a, b) => b.population - a.population);
  const gains = GAIN_ORDER.filter((k) => gainLeft(game, name, k) > 0);
  const warrant = game.legal?.warrants.find((w) => w.state === name);
  const suits = (game.legal?.suits ?? []).filter((s) => (s.state ?? inNation(game.scenarioId, 'New York', 'England', 'Prussia', 'Tokyo')) === name);
  const lobbyist = hired(game);
  const working = isTarget(game, name);
  const president = [1880, 1876, 1872, 1868].find((y) => game.year > y);
  const directors = federal && isInterest(game.scenarioId);
  const roll = game.taxRolls?.findLast((r) => r.states[name] !== undefined);
  const housePie = house && !(isGermany(game.scenarioId) && !house);
  const houseTitle = isBritain(game.scenarioId) ? 'The Members' : federal ? 'The House' : 'State House';
  const miles = federal ? milesInAll(game) : roads.reduce((s, r) => s + r.miles, 0);
  const given = game.campaigns?.[name] ?? 0;
  const tiles: StateTileProps[] = [
    ...(!house && !isGermany(game.scenarioId) ? [{ label: 'In Control', value: party ? party.party : 'Not known', sub: party ? `${federal || name === 'Canada' ? '' : `${HOLD[party.hold]}, `}since ${party.since}` : undefined }] : []),
    ...(federal && nationOf(game.scenarioId) === 'us' && !isWorldMap(game.scenarioId) ? [{ label: 'President', value: president ? PRESIDENTS[president]!.name : 'Andrew Johnson' }] : []),
    ...(directors ? [{ label: 'Railway Directors', value: railwayMembers(game), sub: yourMembers(game) ? `${yourMembers(game)} of them yours` : 'members', tip: `Members who sit on railway boards, of ${HOUSE}. The more of them, the kinder the House.${yourMembers(game) ? ` You put in ${yourMembers(game)}, who vote for your bills.` : ' Men you back in a close seat vote for your bills.'}` }] : []),
    { label: 'Toward Railroads', value: moodWord(mood), tone: mood < -0.2 ? 'down' : undefined, tip: 'How the house leans on railroad bills and charters' },
    ...(game.opinion?.[name] !== undefined ? [{ label: 'The Public', value: opinionWord(game.opinion[name]!), tone: game.opinion[name]! < -0.15 ? 'down' as const : undefined, tip: 'Your rates, wrecks, strikes and name, and the legislature leans its way' }] : []),
    { label: 'Your Influence', value: <span className="influence-row"><span className="influence"><span style={{ width: `${Math.min(100, inf * 50)}%` }} /></span></span>, sub: influenceWord(inf), tip: 'Built by your lobbyist and the favors owed you. It carries your bills and charters' },
    ...(iousIn(game, name) ? [{ label: 'Owed Favors', value: iousIn(game, name), tip: 'Men here who owe you a vote' }] : []),
    ...(isGermany(game.scenarioId) && !(house || name === 'Prussia') ? [] : [{ label: 'Next Election', value: nationOf(game.scenarioId) !== 'us' ? String(next.year) : `Nov. ${next.year}` }]),
    ...(given > 0 ? [{ label: 'Campaign Money', value: formatDollarsCompact(given), sub: `+${Math.round(campaignLift(game, name) * 100)} mood after the vote`, tip: 'What you have given friendly candidates before the next election' }] : []),
    ...(roll ? [{ label: 'Taxable Property', value: formatDollarsCompact(roll.states[name]!), sub: `assessed ${roll.year}`, tip: `What the assessors could find to tax at the end of ${roll.year}, in farms, town property, railroads and works` }] : []),
    ...(info.aid ? [{ label: 'Town Aid', value: `${formatDollarsCompact(info.aid)}/mi`, sub: mood >= 0 ? 'for new track' : 'withheld', tone: mood >= 0 ? undefined : 'down' as const, tip: mood >= 0 ? 'What the towns here pay toward each mile of new track' : `Withheld while the ${inNation(game.scenarioId, 'legislature', 'legislature', 'government', 'governor')} is against you` }] : []),
  ];
  const boss = bossesNow(game).filter((id) => BOSSES[id]!.body === name);
  const races = (game.races ?? []).map((r, i) => [r, i] as const).filter(([r]) => r.body === name);
  const blocked = (why: string | null | undefined) => (why ? ` (${why})` : '');
  return (
    <section className="panel rail-detail state-detail" aria-label={`${name} details`}>
      <p className="label">{federal ? inNation(game.scenarioId, 'The national legislature', 'The national legislature', game.germany?.stage ? 'The parliament of the Reich' : 'The league of governments', game.japan?.diet ? 'The parliament of the Empire' : 'The ministers of the Empire') : info.name}</p>
      <h2>{federal ? CONGRESS.replace(/^the /, 'The ') : name}</h2>
      {l.bought > 0 && <p className="small">You have bought this session, for {l.bought} more month{l.bought === 1 ? '' : 's'}: your charters pass and your rivals' do not.</p>}
      {l.granger ? <p className="small down">A Granger law holds rates here to {Math.round(GRANGER_CAP * 100)}% of the tariff.</p>
        : info.granger && game.year < info.granger ? <p className="small quiet">The Grange is organizing among the farmers, so expect a rate bill from {info.granger}.</p> : null}
      {warrant && <p className="small down">There is a warrant for your arrest here, for {warrant.cause}. You cannot lobby, campaign or buy the session until it is lifted.</p>}
      {suits.length > 0 && <p className="small">{suits.length === 1 ? 'A suit against you is' : `${suits.length} suits against you are`} before the courts here.</p>}

      <StatePopulation game={game} name={name} />

      {(housePie || hasBlocs(game, name)) && (
        <div className="state-pies">
          {housePie && <HousePie house={house} title={houseTitle} />}
          {hasBlocs(game, name) && <BlocPie game={game} body={name} />}
        </div>
      )}

      <div className="city-tiles state-tiles" role="group" aria-label={`${name} at a glance`}>
        {tiles.map((t) => <StateTile key={t.label} {...t} />)}
      </div>

      <h3>Actions</h3>
      <div className="state-actions" role="group" aria-label={`What you can do in ${name}`}>
        <button className={`state-action${working ? ' on' : ''}`} aria-pressed={working} onClick={() => act({ type: 'lobbyTarget', body: name, on: !working })}
          data-tip={`${working ? 'Your lobbyist works here. Click to send him elsewhere.' : 'Send your lobbyist to work here.'} Each month he spends here he raises your influence and the house's mood toward the railroads, and works the bills you want.${lobbyist ? '' : ' Hire one in the Agents drawer first.'}${working && lobbySpend(game, name) ? ` Now ${formatDollars(lobbySpend(game, name))} a month.` : ''}`}>
          {working ? 'Lobbying Here' : 'Lobby Here'}
        </button>
        {CAMPAIGN_TIERS.map((t) => {
          const why = campaignProblem(game, name, t);
          return (
            <button key={t} className="state-action" disabled={!!why} onClick={() => act({ type: 'campaign', legislature: name, share: t })}
              data-tip={`Give ${formatDollars(campaignCost(game, name, t))} to friendly candidates. About +${Math.round(t * 80)} to the house's mood toward the railroads after the next election, up to +60 in all.${t >= 0.5 ? ' A gift this size gets noticed, notoriety +3.' : ''}${blocked(why)}`}>
              Give {formatDollarsCompact(campaignCost(game, name, t))}
            </button>
          );
        })}
        {!federal && (['senator', 'governor'] as OfficeKind[]).filter((k) => k === 'senator' || homeState(game) === name).map((k) => {
          const why = runProblem(game, k, name);
          const mine = game.office?.body === name && game.office.kind === k;
          const standing = game.candidacy?.body === name && game.candidacy.kind === k;
          if (mine) return <span key={k} className="state-action tag mine">{officeTitle(game, game.office!)} to {game.office!.until}</span>;
          if (standing) return <span key={k} className="state-action tag" data-tip={`${Math.round(winChance(game, k, name) * 100)} in 100, as things stand`}>Standing, {game.candidacy!.month === 1 ? 'Jan.' : 'Nov.'} {game.candidacy!.year}</span>;
          const label = k === 'senator' ? inNation(game.scenarioId, 'Run for the Senate', 'Stand for Parliament', 'Stand for the Chamber', 'Stand for the Diet') : 'Run for Governor';
          const perk = k === 'senator' ? 'In office your moves in the national body go a quarter further and your vote leans every bill your way.' : 'In office you sign or veto every railroad bill in the state yourself.';
          return (
            <button key={k} className="state-action" disabled={!!why} data-tip={`${label} for ${formatDollars(runCost(game, k, name))}, about ${Math.round(winChance(game, k, name) * 100)} in 100 to win. ${perk} The papers watch an officeholder closer.${blocked(why)}`}
              onClick={() => act({ type: 'runForOffice', kind: k, body: name })}>{label}</button>
          );
        })}
        {!federal && l.bought === 0 && (
          <button className="state-action danger" disabled={!!politicsProblem(game, 'buy', name)} onClick={() => act({ type: 'buyLegislature', legislature: name })}
            data-tip={`Pay ${formatDollars(priced(game, info.price))} and for ${SESSION_MONTHS} months your charters pass here and your rivals' do not. Notoriety +${BUY_NOTORIETY}.${blocked(politicsProblem(game, 'buy', name))}`}>
            Buy the Session
          </button>
        )}
      </div>
      {gains.length > 0 && (
        <p className="state-gains small">
          {gains.map((k) => <span key={k} className="tag mine" data-tip={`For ${gainLeft(game, name, k)} more month${gainLeft(game, name, k) === 1 ? '' : 's'}`}>{GAINS[k].label}</span>)}
        </p>
      )}
      {races.length > 0 && (
        <ul className="plain races">
          {races.map(([r, i]) => (
            <li key={i}>
              <span data-tip={`${r.friend}${r.friendParty ? ` (${PARTIES[r.friendParty]?.name})` : ''}, friendly to the railroads, against ${r.foe}${r.foeParty ? ` (${PARTIES[r.foeParty]?.name})` : ''}. A man you put in owes you a favor, and his seat counts for his party.`}>{r.seat.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase())}: <strong>{r.friend}</strong></span>{' '}
              <span className="quiet small">{Math.round(raceOdds(game, r) * 100)}%</span>{' '}
              {r.backed ? <span className="tag mine">Backed</span> : (
                <button className="bill-move" disabled={!!raceProblem(game, i)} data-tip={`Back him for ${formatDollars(raceCost(game, name))}. If he wins he owes you a favor and votes your way.${blocked(raceProblem(game, i))}`} onClick={() => act({ type: 'backRace', index: i })}>Back {formatDollarsCompact(raceCost(game, name))}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {boss.length > 0 && (
        <ul className="plain bosses">
          {boss.map((id) => <BossRow key={id} game={game} act={act} id={id} />)}
        </ul>
      )}

      <h3>Coming Up</h3>
      {up.length === 0 ? <p className="quiet small">No charter or law that matters to you is before {federal ? CONGRESS : isGermany(game.scenarioId) ? (name === 'Prussia' ? 'the chamber' : 'the government') : isJapan(game.scenarioId) ? 'the governor' : 'the legislature'}.</p> : (
        <ul className="plain coming-list">
          {up.map((d, i) => (
            <li key={i}>
              <strong>{d.title}</strong> <span className="quiet small">{d.detail}</span>{' '}
              <button className="bill-move" aria-expanded={lobbying === i} onClick={() => setLobbying(lobbying === i ? null : i)}
                data-tip="Order your lobbyist to work for this, and set what he may spend on it">Lobby for It</button>
              {lobbying === i && <ProjectOrder network={network} game={game} act={act} onDone={() => setLobbying(null)}
                start={{ body: d.body, kind: d.project, ...(d.projectId ? { project: d.projectId } : {}), ...(d.bill ? { bill: d.bill, side: BILLS[d.bill].good ? 1 : -1 } : {}) }} />}
            </li>
          ))}
        </ul>
      )}
      {federal ? <FederalBills game={game} act={act} /> : <StateBills game={game} act={act} body={name} />}

      {ENDORSERS[name] && hasEndorsements(game) && (
        <>
          <h3>Endorsed Bonds</h3>
          <StateAid network={network} game={game} act={act} st={name} />
        </>
      )}
      {leasesConvicts(game, name) && (
        <>
          <h3>Convict Lease</h3>
          <ConvictLeaseDesk game={game} act={act} st={name} />
        </>
      )}

      {officials.length > 0 && (
        <>
          <h3>In Office</h3>
          <ul className="plain">
            {officials.map((o) => <li key={o.id}><strong>{o.name}</strong> <span className="quiet small">{OFFICE_TITLE[o.office]}, {o.temper}{o.party && PARTIES[o.party] ? `, ${PARTIES[o.party]!.name}` : ''}</span></li>)}
          </ul>
        </>
      )}

      <MembersList game={game} body={name} />

      {(roads.length > 0 || federal) && (
        <details className="city-pop state-list">
          <summary><span className="label">Railroads</span> <strong>{federal ? '' : roads.length}</strong> <span className="quiet small">{miles.toLocaleString('en-US')} miles{federal ? ' in the game' : ''}</span></summary>
          {roads.length > 0 && (
            <ul className="plain state-roads">
              {roads.map((r) => (
                <li key={r.id}>
                  <Swatch color={baronColor(network, controllers[r.id])} />
                  <button className="link" onClick={() => onSelect({ kind: 'railroad', id: r.id })}>{network.railroads.get(r.id)!.name}</button>
                  <span className="quiet small"> {r.miles.toLocaleString('en-US')} miles here</span>
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
      {cities.length > 0 && (
        <details className="city-pop state-list">
          <summary><span className="label">Cities and Towns</span> <strong>{cities.length}</strong></summary>
          <ul className="plain state-towns">
            {cities.map((c) => (
              <li key={c.id}><button className="link" onClick={() => onSelect({ kind: 'city', id: c.id })}>{c.name}</button> <span className="quiet small num">{populationNow(game, c).toLocaleString('en-US')}</span></li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
