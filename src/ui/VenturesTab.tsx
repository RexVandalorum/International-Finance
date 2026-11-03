import {
  AGENT_MONTHLY_FEE,
  CORNER,
  PROMOTION,
  canBuild,
  canPromote,
  canSpringCorner,
  ownership,
  rivalDef,
  rivalWorth,
  squeezePrice,
} from '../sim/game';
import type { ReactNode } from 'react';
import type { Action, GameState } from '../sim/types';
import { formatPounds } from './format';

export function VenturesTab({ game, act }: { game: GameState; act: (a: Action) => void }) {
  return (
    <section className="ventures">
      <PromotionCard game={game} act={act} />
      <CornerCard game={game} act={act} />
      <AgentCard game={game} act={act} />
      <RivalsCard game={game} />
    </section>
  );
}

function PromotionCard({ game, act }: { game: GameState; act: (a: Action) => void }) {
  const v = game.venture;
  let body: ReactNode;
  if (!v) {
    body = (
      <>
        <p>
          Lodge a bill in Parliament for the {PROMOTION.name}. Surveyors, engineers and lawyers cost{' '}
          {formatPounds(PROMOTION.cost)}. In about {PROMOTION.actMonths} months Parliament decides; the better the
          market mood and your reputation, the likelier it passes.
        </p>
        <p className="quiet">
          If it passes you receive {PROMOTION.founderShares.toLocaleString('en-GB')} founder's shares free. Then you
          either build the line, or sell your shares to the public and let it fail. Promotions close after{' '}
          {PROMOTION.lastYear}.
        </p>
        <button className="secondary" disabled={!canPromote(game)} onClick={() => act({ type: 'promote' })}>
          Promote the line ({formatPounds(PROMOTION.cost)})
        </button>
      </>
    );
  } else if (v.stage === 'seeking-act') {
    body = <p>Your bill is before Parliament. A decision is expected in {v.monthsLeft} month{v.monthsLeft === 1 ? '' : 's'}.</p>;
  } else if (v.stage === 'rejected') {
    body = <p>Parliament threw out your bill. The money is gone.</p>;
  } else if (v.stage === 'floated') {
    body = (
      <>
        <p>
          The line is floated and its shares trade on the Exchange. You have {v.monthsLeft} month
          {v.monthsLeft === 1 ? '' : 's'} to decide. Build it, and the line pays a dividend once trains run. Leave it
          unbuilt, and it will be abandoned and its shares become nearly worthless.
        </p>
        <p className="quiet">Selling most of your founder's shares and then letting the line fail will not go unnoticed.</p>
        <button className="secondary" disabled={!canBuild(game)} onClick={() => act({ type: 'build' })}>
          Build the line ({formatPounds(PROMOTION.buildCost)})
        </button>
      </>
    );
  } else if (v.stage === 'building') {
    body = <p>Navvies are at work. Trains should run in {v.monthsLeft} months.</p>;
  } else if (v.stage === 'complete') {
    body = <p>The line is open and paying a dividend.</p>;
  } else {
    body = <p>The line was abandoned unbuilt.</p>;
  }
  return (
    <article className="card">
      <h2>Promote a railway</h2>
      {body}
    </article>
  );
}

function CornerCard({ game, act }: { game: GameState; act: (a: Action) => void }) {
  const id = 'fenland';
  const market = game.markets[id];
  if (!market) return null;
  const share = ownership(game, id);
  const c = game.corner;

  let status: string;
  if (c?.sprung) status = 'You sprang the corner. The bears paid up, and they will not forget it.';
  else if (c?.exposed) status = 'The Exchange found you out and the bears covered. The chance has passed.';
  else if (market.shortInterest === 0) status = 'No one is short any more.';
  else if (share >= CORNER.springShare) status = `You hold enough. The bears would have to settle at ${formatPounds(squeezePrice(game, id))} a share.`;
  else if (share >= CORNER.watchShare) status = 'People are starting to notice your buying. Every month you wait, the risk grows.';
  else status = 'Nobody suspects anything yet.';

  return (
    <article className="card">
      <h2>Corner the Fenland Junction</h2>
      <p>
        The bears have sold {market.shortInterest.toLocaleString('en-GB')} Fenland Junction shares they do not own. Buy up{' '}
        {Math.round(CORNER.springShare * 100)}% of the {market.float.toLocaleString('en-GB')} shares in public hands, then
        force them to buy from you at your price.
      </p>
      <Meter value={share} marks={[CORNER.watchShare, CORNER.springShare]} label={`You hold ${Math.round(share * 100)}% of the float`} />
      <p className="quiet">{status}</p>
      <p className="quiet">
        Risks: the Exchange may find you out once you pass {Math.round(CORNER.watchShare * 100)}%, a rival may water the
        stock, and ruined bears may sue.
      </p>
      <button className="secondary danger" disabled={!canSpringCorner(game)} onClick={() => act({ type: 'springCorner' })}>
        Spring the corner
      </button>
    </article>
  );
}

function AgentCard({ game, act }: { game: GameState; act: (a: Action) => void }) {
  return (
    <article className="card">
      <h2>An agent in the coffee houses</h2>
      <p>
        For {formatPounds(AGENT_MONTHLY_FEE)} a month, a well-connected clerk tells you which rumours to believe. He is
        right about four times in five.
      </p>
      <button className="secondary" disabled={game.finished} onClick={() => act({ type: 'toggleAgent' })}>
        {game.hasAgent ? 'Dismiss your agent' : 'Hire an agent'}
      </button>
    </article>
  );
}

function RivalsCard({ game }: { game: GameState }) {
  return (
    <article className="card">
      <h2>Rivals</h2>
      {game.rivals.map((r) => {
        const def = rivalDef(game, r.id);
        return (
          <p key={r.id}>
            <strong>{def.name}</strong>, {def.title}:{' '}
            {r.active ? `worth about ${formatPounds(rivalWorth(game, r))}` : 'disgraced and out of the game'}
          </p>
        );
      })}
    </article>
  );
}

function Meter({ value, marks, label }: { value: number; marks: number[]; label: string }) {
  return (
    <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-label={label}>
      <div className="meter-fill" style={{ width: `${Math.min(100, value * 100)}%` }} />
      {marks.map((m) => (
        <div key={m} className="meter-mark" style={{ left: `${m * 100}%` }} />
      ))}
      <span className="meter-label">{label}</span>
    </div>
  );
}
