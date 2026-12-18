import { useState } from 'react';
import { bioOf, bogusProblem, joinProblem, knownFor, MIN_JOIN, specDoing, specEquity, STYLES, styleLabel, temperOf, type Speculator } from '../../sim/rail/speculators';
import { TEMPERS } from '../../sim/rail/plungerCharacter';
import { Likeness } from '../paint/Likeness';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { plungerFaces } from '../paint/plungerFaces';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { targetOf } from '../../sim/rail/schemes';
import { StreetMoves } from './SchemeDesk';
import { cur } from '../../sim/rail/money';
import { formatDollars } from '../format';
import { Help, Icon } from './Icons';
import { useTradeSize } from './TradeSize';

const STAKES = [5_000, 10_000, 25_000, 50_000, 100_000, 250_000];
const stakeLabel = (n: number) => (n >= 1e6 ? `${cur()}${n / 1e6}M` : `${cur()}${n / 1e3}k`);
const about = (n: number) => formatDollars(Math.round(n / 10_000) * 10_000);

/** The plungers on the Street, the pools that ask you in, and the companies floated on nothing. */
export function StreetPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const list = game.speculators ?? [];
  const faces = plungerFaces(game, list);
  const bogus = game.bogus ?? [];
  return (
    <>
      <StreetMoves game={game} act={act} />
      <section className="panel street">
        <h2><Icon name="mask" /> The Plungers<Help topic="speculators" /></h2>
        {list.length === 0 ? <p className="quiet small">Nobody is working the Street just now. They come in with the next month&apos;s trading.</p> : (
          <ul className="plain plunger-list">
            {list.map((s) => <Plunger key={s.id} game={game} act={act} s={s} face={faces.get(s.id)} />)}
          </ul>
        )}
      </section>
      {bogus.length > 0 && (
        <section className="panel flotations">
          <h2><Icon name="newspaper" /> New Flotations</h2>
          <ul className="plain plunger-list">
            {bogus.map((b) => <Flotation key={b.id} game={game} act={act} id={b.id} />)}
          </ul>
        </section>
      )}
    </>
  );
}

function Plunger({ game, act, s, face }: { game: RailGameState; act: (a: RailAction) => void; s: Speculator; face?: string }) {
  const [stake, setStake] = useState(25_000);
  const known = knownFor(game, s);
  const op = s.op;
  const opName = op ? targetOf(game, op.market, op.asset)?.name : undefined;
  const why = joinProblem(game, s.id, stake);
  const bio = bioOf(game, s);
  const temper = TEMPERS[temperOf(s)];
  const ini = s.name.replace(/^(Mr\.|Captain) /, '').split(/\s+/).filter((w) => /^[A-Z][a-z]/.test(w)).map((w) => w[0]);
  const initials = [ini[0], ini.length > 1 ? ini[ini.length - 1] : ''].join('');
  return (
    <li className="plunger with-face">
      <span className="plunger-face" data-tip={bio}>
        {face ? <Likeness p={{ ...DEFAULT_PORTRAIT, photo: { src: face, zoom: 1, x: 0, y: 0 } }} size={44} mount={false} label={s.name} /> : <span className="bio-photo-empty" aria-label={s.name}>{initials}</span>}
      </span>
      <div className="plunger-body">
        <div className="plunger-head">
          <strong data-tip={bio}>{s.name}</strong>
          <span className={`tag${known && !STYLES[s.style].honest ? ' crooked' : ''}`} data-tip={known ? STYLES[s.style].blurb : 'Nobody is sure what game he plays.'}>{styleLabel(game, s)}{s.exposed ? ', named in the papers' : ''}</span>
          <span className="tag temper" data-tip={temper.tip}>{temper.label}</span>
          {s.grudge && temperOf(s) === 'vengeful' && <span className="tag crooked" data-tip="You have cost him money, and he means to be paid back. He goes after what you hold and will not ask you into a pool.">Grudge</span>}
          <span className="quiet small">about {about(specEquity(game, s))}</span>
        </div>
        <p className="small">Just now, {specDoing(game, s)}.</p>
      {op?.kind === 'pool' && op.invite && !op.yourStake && <p className="quiet small">He asks you into a pool in {opName}. At least {formatDollars(MIN_JOIN)}.</p>}
      {op?.kind === 'pool' && op.invite && !op.yourStake && (
        <div className="scheme-row">
          <span className="chips" role="group" aria-label="Your stake in his pool">
            {STAKES.map((n) => <button key={n} type="button" className={`chip${stake === n ? ' active' : ''}`} aria-pressed={stake === n} disabled={n > game.cash} onClick={() => setStake(n)}>{stakeLabel(n)}</button>)}
          </span>
          <button type="button" className="secondary small" disabled={!!why} data-tip={why ?? `Put ${formatDollars(stake)} into his pool in ${opName}. He may sell out ahead of you.`} onClick={() => act({ type: 'joinSpecPool', spec: s.id, stake })}>Come in</button>
        </div>
      )}
      {op?.yourStake ? <p className="small">You are in his pool in {opName} for {formatDollars(op.yourStake)}, {op.left} {op.left === 1 ? 'month' : 'months'} to go.</p> : null}
      </div>
    </li>
  );
}

function Flotation({ game, act, id }: { game: RailGameState; act: (a: RailAction) => void; id: number }) {
  const n = useTradeSize();
  const b = game.bogus!.find((x) => x.id === id)!;
  const buyWhy = n > 0 ? bogusProblem(game, id, n, 'buy') : 'Set how many at the top first';
  const sellWhy = b.held > 0 ? bogusProblem(game, id, Math.min(n || b.held, b.held), 'sell') : 'You hold none';
  const rise = b.price / b.offered - 1;
  return (
    <li className="plunger">
      <div className="plunger-head">
        <strong>The {b.name}</strong>
        <span className="quiet small">{cur()}{b.price.toFixed(2)} a share, {rise >= 0 ? 'up' : 'down'} {Math.round(Math.abs(rise) * 100)}% since {b.promoter} brought it out</span>
      </div>
      {b.held > 0 && <p className="small">You hold {b.held.toLocaleString('en-US')} shares, which cost {formatDollars(b.cost)} and would fetch about {formatDollars(b.held * b.price * 0.95)}.</p>}
      <div className="scheme-row">
        <button type="button" className="secondary small" disabled={!!buyWhy} data-tip={buyWhy ?? `Subscribe for ${n.toLocaleString('en-US')} shares at ${cur()}${b.price.toFixed(2)}`} onClick={() => act({ type: 'tradeBogus', id, shares: n, side: 'buy' })}>Subscribe {n > 0 ? n.toLocaleString('en-US') : ''}</button>
        <button type="button" className="secondary small" disabled={!!sellWhy} data-tip={sellWhy ?? 'Sell to the promoter\'s friends, a little under the quote'} onClick={() => act({ type: 'tradeBogus', id, shares: Math.min(n || b.held, b.held), side: 'sell' })}>Sell {Math.min(n || b.held, b.held).toLocaleString('en-US')}</button>
        <button type="button" className="link small" disabled={b.held <= 0} onClick={() => act({ type: 'tradeBogus', id, shares: b.held, side: 'sell' })}>Sell all</button>
      </div>
    </li>
  );
}
