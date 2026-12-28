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
import { BUY_NOTORIETY, CONGRESS, effectiveMood, GRANGER_CAP, LEGISLATURES, moodWord, politicsProblem } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { milesInAll, partyControl, peopleIn, roadsIn, STATE_FACTS } from '../../sim/rail/states';
import { formatDollars, formatDollarsCompact } from '../format';
import { ENDORSERS, hasEndorsements } from '../../sim/rail/endorsements';
import { leasesConvicts } from '../../sim/rail/convicts';
import { ConvictLeaseDesk, StateAid } from './StateAid';
import { FederalBills, influenceWord, StateBills } from './LegislaturesPanel';
import { ProjectOrder } from './LobbyPanel';
import { Swatch } from './RailDetail';
import { PartyStrip } from './PartyStrip';
import { BlocStrip, MembersList } from './MembersPanel';
import { hasBlocs } from '../../sim/rail/blocs';
import { houseOf, PARTIES } from '../../sim/rail/parties';
import { baronColor, type Controllers, type Selection } from './selection';
import { onMapCities } from '../../sim/rail/edgeTowns';

const HOLD = { narrow: 'by a few seats', fair: 'by a fair majority', safe: 'by a wide majority' } as const;

/** A state, or Congress, in full: its people, who runs it, what is before it and what your money can do there. */
export function StateDetail({ network, game, name, act, onSelect, controllers }: {
  network: Network; game: RailGameState; name: string; act: (a: RailAction) => void; onSelect: (s: Selection) => void;
  controllers: Controllers;
}) {
  const [lobbying, setLobbying] = useState<number | null>(null);
  const info = LEGISLATURES[name];
  const l = game.legislatures?.[name];
  const facts = STATE_FACTS[name];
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
  const rows: [string, ReactNode][] = [
    ...(isGermany(game.scenarioId) && !house ? [] : house && !isBritain(game.scenarioId) ? [['The house', <PartyStrip house={house} />] as [string, ReactNode]]
      : [['Party in control', party ? `${party.party}${federal || name === 'Canada' ? '' : `, ${HOLD[party.hold]}`}, since ${party.since}` : 'Not known'] as [string, ReactNode]]),
    ...(house && isBritain(game.scenarioId) ? [['The members', <PartyStrip house={house} />] as [string, ReactNode]] : []),
    ...(hasBlocs(game, name) ? [['The blocs', <BlocStrip game={game} body={name} />] as [string, ReactNode]] : []),
    ...(federal && nationOf(game.scenarioId) === 'us' && !isWorldMap(game.scenarioId) ? [['President', president ? PRESIDENTS[president]!.name : 'Andrew Johnson'] as [string, ReactNode]] : []),
    ...(federal && isInterest(game.scenarioId) ? [['Railway directors', <span data-tip={`Members who sit on railway boards, of ${HOUSE}. The more of them, the kinder the House.${yourMembers(game) ? ` You put in ${yourMembers(game)}, who vote for your bills.` : ' Men you back in a close seat vote for your bills.'}`}>{railwayMembers(game)} members{yourMembers(game) ? `, ${yourMembers(game)} of them yours` : ''}</span>] as [string, ReactNode]] : []),
    ['Toward the railroads', <span className={mood < -0.2 ? 'down' : ''}>{moodWord(mood)}</span>],
    ...(game.opinion?.[name] !== undefined ? [['The public', <span className={game.opinion[name]! < -0.15 ? 'down' : ''} data-tip="Your rates, wrecks, strikes and name, and the legislature leans its way">{opinionWord(game.opinion[name]!)}</span>] as [string, ReactNode]] : []),
    ...(iousIn(game, name) ? [['Owed favors', iousIn(game, name)] as [string, ReactNode]] : []),
    ['Your influence', <span className="influence-row"><span className="influence"><span style={{ width: `${Math.min(100, inf * 50)}%` }} /></span> {influenceWord(inf)}</span>],
    ...(isGermany(game.scenarioId) ? (house || name === 'Prussia' ? [['Next election', String(next.year)] as [string, ReactNode]] : []) : [['Next election', nationOf(game.scenarioId) !== 'us' ? String(next.year) : `November ${next.year}`] as [string, ReactNode]]),
  ];
  const roll = game.taxRolls?.findLast((r) => r.states[name] !== undefined);
  const people: [string, ReactNode][] = facts ? [
    [`People, about ${game.year}`, peopleIn(name, game.year).toLocaleString('en-US')],
    ['Born abroad', `about ${facts.foreign} in 100`],
    ['Living in towns', `about ${facts.towns} in 100`],
    ['Lives by', facts.trades],
    ...(roll ? [['Taxable property', <span data-tip={`What the assessors could find to tax at the end of ${roll.year}, in farms, town property, railroads and works`}>about {formatDollarsCompact(roll.states[name]!)}</span>] as [string, ReactNode]] : []),
    ['Railroad', federal ? `${milesInAll(game).toLocaleString('en-US')} miles in the game` : `${roads.reduce((s, r) => s + r.miles, 0).toLocaleString('en-US')} miles on ${roads.length} road${roads.length === 1 ? '' : 's'}`],
    ...(info.aid ? [['Town aid for new track', mood >= 0 ? `${formatDollars(info.aid)} a mile` : `${formatDollars(info.aid)} a mile, withheld while the ${inNation(game.scenarioId, 'legislature', 'legislature', 'government', 'governor')} is against you`] as [string, ReactNode]] : []),
  ] : [];
  return (
    <section className="panel rail-detail state-detail" aria-label={`${name} details`}>
      <p className="label">{federal ? inNation(game.scenarioId, 'The national legislature', 'The national legislature', game.germany?.stage ? 'The parliament of the Reich' : 'The league of governments', game.japan?.diet ? 'The parliament of the Empire' : 'The ministers of the Empire') : info.name}</p>
      <h2>{federal ? CONGRESS.replace(/^the /, 'The ') : name}</h2>
      <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {l.bought > 0 && <p className="small">You have bought this session, for {l.bought} more month{l.bought === 1 ? '' : 's'}: your charters pass and your rivals' do not.</p>}
      {l.granger ? <p className="small down">A Granger law holds rates here to {Math.round(GRANGER_CAP * 100)}% of the tariff.</p>
        : info.granger && game.year < info.granger ? <p className="small quiet">The Grange is organizing among the farmers, so expect a rate bill from {info.granger}.</p> : null}
      {warrant && <p className="small down">There is a warrant for your arrest here, for {warrant.cause}. You cannot lobby, campaign or buy the session until it is lifted.</p>}
      {suits.length > 0 && <p className="small">{suits.length === 1 ? 'A suit against you is' : `${suits.length} suits against you are`} before the courts here.</p>}

      <h3>The People</h3>
      <dl className="facts">{people.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

      <h3>Coming Up</h3>
      {up.length === 0 ? <p className="quiet small">No charter or law that matters to you is before {federal ? CONGRESS : isGermany(game.scenarioId) ? (name === 'Prussia' ? 'the chamber' : 'the government') : isJapan(game.scenarioId) ? 'the governor' : 'the legislature'}.</p> : (
        <ul className="plain coming-list">
          {up.map((d, i) => (
            <li key={i}>
              <strong>{d.title}</strong> <span className="quiet small">{d.detail}</span>{' '}
              <button className="link small" aria-expanded={lobbying === i} onClick={() => setLobbying(lobbying === i ? null : i)}>Put your lobbyist on it</button>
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

      <h3>Your Money</h3>
      <label className="check small">
        <input type="checkbox" checked={working} onChange={(e) => act({ type: 'lobbyTarget', body: name, on: e.target.checked })} />
        {lobbyist ? `${lobbyist.name} works here` : 'Your lobbyist works here, once you hire one'}{working && lobbySpend(game, name) ? ` (${formatDollars(lobbySpend(game, name))} a month)` : ''}
      </label>
      {gains.length > 0 && (
        <ul className="plain small">
          {gains.map((k) => <li key={k}><strong>{GAINS[k].label}</strong> <span className="quiet">for {gainLeft(game, name, k)} more month{gainLeft(game, name, k) === 1 ? '' : 's'}</span></li>)}
        </ul>
      )}
      <div className="pool-actions campaign">
        <span className="quiet small">Give to friendly candidates</span>
        {CAMPAIGN_TIERS.map((t) => (
          <button key={t} className="link small" disabled={!!campaignProblem(game, name, t)} data-tip={campaignProblem(game, name, t) ?? undefined} onClick={() => act({ type: 'campaign', legislature: name, share: t })}>
            {formatDollars(campaignCost(game, name, t))}
          </button>
        ))}
      </div>
      {(game.races ?? []).some((r) => r.body === name) && (
        <ul className="plain races">
          {(game.races ?? []).map((r, i) => r.body !== name ? null : (
            <li key={i}>
              <span data-tip={`${r.friend}${r.friendParty ? ` (${PARTIES[r.friendParty]?.name})` : ''}, friendly to the railroads, against ${r.foe}${r.foeParty ? ` (${PARTIES[r.foeParty]?.name})` : ''}. A man you put in owes you a favor, and his seat counts for his party.`}>{r.seat.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase())}: <strong>{r.friend}</strong></span>{' '}
              <span className="quiet small">{Math.round(raceOdds(game, r) * 100)}%</span>{' '}
              {r.backed ? <span className="tag mine">backed</span> : (
                <button className="link small" disabled={!!raceProblem(game, i)} data-tip={raceProblem(game, i) ?? `Back him for ${formatDollars(raceCost(game, name))}`} onClick={() => act({ type: 'backRace', index: i })}>Back {formatDollars(raceCost(game, name))}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {bossesNow(game).some((id) => BOSSES[id]!.body === name) && (
        <ul className="plain bosses">
          {bossesNow(game).filter((id) => BOSSES[id]!.body === name).map((id) => <BossRow key={id} game={game} act={act} id={id} />)}
        </ul>
      )}
      {(game.campaigns?.[name] ?? 0) > 0 && <p className="small">Given {formatDollars(game.campaigns![name]!)} so far, worth about +{Math.round(campaignLift(game, name) * 100)} in mood after the election.</p>}
      {!federal && (
        <div className="pool-actions office-run">
          {(['senator', 'governor'] as OfficeKind[]).filter((k) => k === 'senator' || homeState(game) === name).map((k) => {
            const why = runProblem(game, k, name);
            const mine = game.office?.body === name && game.office.kind === k;
            const standing = game.candidacy?.body === name && game.candidacy.kind === k;
            if (mine) return <span key={k} className="tag mine">{officeTitle(game, game.office!)} to {game.office!.until}</span>;
            if (standing) return <span key={k} className="tag" data-tip={`${Math.round(winChance(game, k, name) * 100)} in 100, as things stand`}>Standing, {game.candidacy!.month === 1 ? 'Jan.' : 'Nov.'} {game.candidacy!.year}</span>;
            const label = k === 'senator' ? inNation(game.scenarioId, 'Run for the Senate', 'Stand for Parliament', 'Stand for the chamber', 'Stand for the Diet') : 'Run for governor';
            const perk = k === 'senator' ? 'In office your moves in the national body go a quarter further and your vote leans every bill your way.' : 'In office you sign or veto every railroad bill in the state yourself.';
            return (
              <button key={k} className="link small" disabled={!!why} data-tip={`${label} for ${formatDollars(runCost(game, k, name))}, about ${Math.round(winChance(game, k, name) * 100)} in 100 to win. ${perk} The papers watch an officeholder closer.${why ? ` (${why})` : ''}`}
                onClick={() => act({ type: 'runForOffice', kind: k, body: name })}>{label}</button>
            );
          })}
        </div>
      )}
      {!federal && l.bought === 0 && (
        <div className="pool-actions">
          <button className="link small danger" disabled={!!politicsProblem(game, 'buy', name)} data-tip={politicsProblem(game, 'buy', name) ?? undefined} onClick={() => act({ type: 'buyLegislature', legislature: name })}>
            Buy the session ({formatDollars(priced(game, info.price))}, notoriety +{BUY_NOTORIETY})
          </button>
        </div>
      )}

      {roads.length > 0 && (
        <>
          <h3>Railroads</h3>
          <ul className="plain state-roads">
            {roads.map((r) => (
              <li key={r.id}>
                <Swatch color={baronColor(network, controllers[r.id])} />
                <button className="link" onClick={() => onSelect({ kind: 'railroad', id: r.id })}>{network.railroads.get(r.id)!.name}</button>
                <span className="quiet small"> {r.miles.toLocaleString('en-US')} miles here</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {cities.length > 0 && (
        <>
          <h3>Cities and Towns</h3>
          <p className="small city-links">
            {cities.map((c, i) => <span key={c.id}>{i > 0 && ', '}<button className="link" onClick={() => onSelect({ kind: 'city', id: c.id })}>{c.name}</button></span>)}
          </p>
        </>
      )}
    </section>
  );
}
