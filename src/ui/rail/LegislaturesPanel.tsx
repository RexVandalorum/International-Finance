import { useState } from 'react';
import { Help } from './Icons';
import { CAMPAIGN_TIERS, campaignCost, campaignLift, campaignProblem, nextElection } from '../../sim/rail/elections';
import { BILL_ORDER, BILLS, federalProblem, MOVES, movePush, passed, type FederalMove } from '../../sim/rail/federal';
import { BUY_NOTORIETY, CONGRESS, effectiveMood, GRANGER_CAP, LEGISLATURES, moodWord, politicsProblem } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { legislatureAnchor } from './LobbyPanel';

/** The state houses and Congress: their moods, and what it costs to change them. */
export function LegislaturesPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const states = Object.keys(LEGISLATURES).filter((s) => s !== CONGRESS);
  const next = nextElection(game);
  return (
    <section className="panel legislatures" aria-labelledby="legislatures-title">
      <h2 id="legislatures-title">The Legislatures<Help topic="legislatures" /></h2>
      <p className="small"><strong>Next election: November {next.year}</strong>: legislatures and Congress{next.governor ? ', and governors' : ''}{next.president ? ', and the President' : ''}. Money given to friendly candidates before then moves the new legislature's mood; members bought in the old session go home. A notorious name brings out the reformers.</p>
      <p className="quiet small">A friendly legislature passes charters and, in the West, its towns vote aid bonds for new track. In the Granger states a hostile one caps rates at {Math.round(GRANGER_CAP * 100)}% of the tariff. Your lobbyist lifts the mood where he works. Buying the session passes your charters and blocks your rivals', at a price in notoriety.</p>
      <ul className="plain">
        {states.map((name) => {
          const info = LEGISLATURES[name]!;
          const l = game.legislatures?.[name];
          if (!l) return null;
          const mood = effectiveMood(game, name);
          return (
            <li key={name} id={legislatureAnchor(name)} className="legislature">
              <div className="project-head">
                <span><strong>{name}</strong> <span className={mood < 0 ? 'down' : 'quiet'}>· {moodWord(mood)}</span></span>
                <span className="quiet small">{info.aid ? `aid ${formatDollars(info.aid)} a mile` : ''}</span>
              </div>
              <p className="small quiet">
                {l.bought > 0 ? `Bought for ${l.bought} more month${l.bought === 1 ? '' : 's'}. ` : ''}
                {l.granger ? <span className="down">A Granger law caps rates. </span> : info.granger && game.year < info.granger ? `The Grange is organizing; expect trouble from ${info.granger}. ` : ''}
              </p>
              <div className="pool-actions campaign">
                <span className="quiet small">Campaign:</span>
                {CAMPAIGN_TIERS.map((t) => (
                  <button key={t} className="link small" disabled={!!campaignProblem(game, name, t)} onClick={() => act({ type: 'campaign', legislature: name, share: t })}>
                    {formatDollars(campaignCost(name, t))}
                  </button>
                ))}
                {(game.campaigns?.[name] ?? 0) > 0 && <span className="small">given {formatDollars(game.campaigns![name]!)}, worth about +{Math.round(campaignLift(game, name) * 100)} in mood</span>}
              </div>
              {l.bought === 0 && (
                <div className="pool-actions">
                  <button className="link small danger" disabled={!!politicsProblem(game, 'buy', name)} onClick={() => act({ type: 'buyLegislature', legislature: name })}>
                    Buy the session ({formatDollars(info.price)}, notoriety +{BUY_NOTORIETY})
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <h3>Congress<Help topic="congress" /></h3>
      <p className="small">Congress is <strong>{moodWord(effectiveMood(game, CONGRESS))}</strong> toward the railroads.</p>
      <div className="pool-actions campaign">
        <span className="quiet small">Campaign:</span>
        {CAMPAIGN_TIERS.map((t) => (
          <button key={t} className="link small" disabled={!!campaignProblem(game, CONGRESS, t)} onClick={() => act({ type: 'campaign', legislature: CONGRESS, share: t })}>
            {formatDollars(campaignCost(CONGRESS, t))}
          </button>
        ))}
      </div>
      <FederalBills game={game} act={act} />
    </section>
  );
}

const BILL_MOVES: FederalMove[] = ['testify', 'press', 'dinners', 'senator'];

/** Bills before Congress, with what you can do to push each one. */
function FederalBills({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const f = game.federal;
  const bills = f?.bills ?? [];
  const laws = BILL_ORDER.filter((id) => passed(game, id));
  const [side, setSide] = useState<Record<string, 1 | -1>>({});
  return (
    <div className="federal">
      {bills.length === 0 && <p className="quiet small">No bill that matters to the railroads is before Congress just now.</p>}
      <ul className="plain bills">
        {bills.map((b) => {
          const spec = BILLS[b.id];
          const way = side[b.id] ?? (spec.good ? 1 : -1);
          const pct = Math.round(((b.support + 1) / 2) * 100);
          return (
            <li key={b.id} className="bill">
              <div className="project-head">
                <strong>{spec.title}</strong>
                <span className="quiet small">vote in {b.monthsLeft} month{b.monthsLeft === 1 ? '' : 's'}</span>
              </div>
              <p className="small">{spec.blurb} <em>If it passes: {spec.ifPassed}</em></p>
              <div className="bill-meter" role="meter" aria-label={`Votes for ${spec.title}`} aria-valuemin={-1} aria-valuemax={1} aria-valuenow={Math.round(b.support * 100) / 100}>
                <span className="against">Against</span>
                <div className="track"><span className={b.support >= 0 ? 'for' : 'against'} style={b.support >= 0 ? { left: '50%', width: `${pct - 50}%` } : { left: `${pct}%`, width: `${50 - pct}%` }} /></div>
                <span className="for">For</span>
              </div>
              <p className="quiet small">
                {b.support > 0.15 ? 'Likely to pass.' : b.support < -0.15 ? 'Likely to fail.' : 'Too close to call.'}{' '}
                {spec.lobby.map((l) => `${l.who} ${l.push > 0 ? 'push for it' : 'work against it'}`).join('; ')}.
              </p>
              <div className="bill-side segmented" role="radiogroup" aria-label={`Your side on ${spec.title}`}>
                <button role="radio" aria-checked={way === 1} className={way === 1 ? 'active' : ''} onClick={() => setSide({ ...side, [b.id]: 1 })}>Push for it</button>
                <button role="radio" aria-checked={way === -1} className={way === -1 ? 'active' : ''} onClick={() => setSide({ ...side, [b.id]: -1 })}>Fight it</button>
              </div>
              <div className="pool-actions">
                {BILL_MOVES.map((m) => {
                  const problem = federalProblem(game, b.id, m);
                  const push = movePush(game, m);
                  return (
                    <button key={m} className={`link small${MOVES[m].exposure >= 0.1 ? ' danger' : ''}`} disabled={!!problem} title={problem ?? MOVES[m].blurb}
                      onClick={() => act({ type: 'federal', bill: b.id, move: m, side: way })}>
                      {MOVES[m].label} ({MOVES[m].cost ? formatDollars(MOVES[m].cost) : 'free'}{MOVES[m].notoriety ? `, notoriety +${MOVES[m].notoriety}` : ''}{push < 0 ? ', backfires' : ''})
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      {(f?.senators ?? 0) > 0 && <p className="small">A senator is on your retainer for {f!.senators} more months: he leans every bill your way.</p>}
      <h3>Federal Law</h3>
      {laws.length === 0 ? <p className="quiet small">Nothing passed yet. The duty on railroad iron is at the war rate.</p> : (
        <ul className="plain small">
          {laws.map((id) => <li key={id}><strong>{BILLS[id].title}.</strong> {BILLS[id].ifPassed}</li>)}
        </ul>
      )}
    </div>
  );
}
