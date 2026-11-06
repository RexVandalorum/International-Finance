import { CAMPAIGN_TIERS, campaignCost, campaignLift, campaignProblem, nextElection } from '../../sim/rail/elections';
import {
  BUY_NOTORIETY, CONGRESS, effectiveMood, GRANGER_CAP, LEGISLATURES, lobbyCost, moodWord, politicsProblem, TARIFF_FACTOR, TARIFF_LOBBY_COST,
} from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { legislatureAnchor } from './LobbyPanel';

/** The state houses and Congress: their moods, and what it costs to change them. */
export function LegislaturesPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const states = Object.keys(LEGISLATURES).filter((s) => s !== CONGRESS);
  const next = nextElection(game);
  return (
    <section className="panel legislatures" aria-labelledby="legislatures-title">
      <h2 id="legislatures-title">The legislatures</h2>
      <p className="small"><strong>Next election: November {next.year}</strong>: legislatures and Congress{next.governor ? ', and governors' : ''}{next.president ? ', and the President' : ''}. Money given to friendly candidates before then moves the new legislature's mood; members bought in the old session go home. A notorious name brings out the reformers.</p>
      <p className="quiet small">A friendly legislature passes charters and, in the West, its towns vote aid bonds for new track. In the Granger states a hostile one caps rates at {Math.round(GRANGER_CAP * 100)}% of the tariff. Lobbyists lift the mood for a year. Buying the session passes your charters and blocks your rivals', at a price in notoriety.</p>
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
                {l.lobbied > 0 && l.bought === 0 ? `Your lobbyists are on retainer for ${l.lobbied} more month${l.lobbied === 1 ? '' : 's'}. ` : ''}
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
                  <button className="link small" disabled={!!politicsProblem(game, 'lobby', name)} onClick={() => act({ type: 'lobby', legislature: name })}>
                    Lobby ({formatDollars(lobbyCost(name))})
                  </button>
                  <button className="link small danger" disabled={!!politicsProblem(game, 'buy', name)} onClick={() => act({ type: 'buyLegislature', legislature: name })}>
                    Buy the session ({formatDollars(info.price)}, notoriety +{BUY_NOTORIETY})
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <h3>Congress</h3>
      <p className="small">Congress is <strong>{moodWord(effectiveMood(game, CONGRESS))}</strong> toward the railroads.</p>
      <div className="pool-actions campaign">
        <span className="quiet small">Campaign:</span>
        {CAMPAIGN_TIERS.map((t) => (
          <button key={t} className="link small" disabled={!!campaignProblem(game, CONGRESS, t)} onClick={() => act({ type: 'campaign', legislature: CONGRESS, share: t })}>
            {formatDollars(campaignCost(CONGRESS, t))}
          </button>
        ))}
      </div>
      <p className="small">
        The duty on railroad iron is <strong>{game.tariff === 'reduced' ? 'reduced' : 'at the war rate'}</strong>.
        {game.tariff === 'reduced' ? ` New track costs ${Math.round((1 - TARIFF_FACTOR.reduced) * 100)}% less than under the war tariff.` : ' The Pennsylvania ironmasters like it that way.'}
      </p>
      {game.tariff !== 'reduced' && (
        <button className="secondary" disabled={!!politicsProblem(game, 'tariff', '')} onClick={() => act({ type: 'lobbyTariff' })}>
          Work on Congress for a lower tariff ({formatDollars(TARIFF_LOBBY_COST)}, even odds)
        </button>
      )}
    </section>
  );
}
