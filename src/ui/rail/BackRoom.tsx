import { PLAYER, controllerName } from '../../sim/rail/control';
import { DARK_ARTS, darkArtProblem, injunctionTarget, PRINT_SHARE, WATER_PRICE, WATER_SHARE, type DarkArt } from '../../sim/rail/darkArts';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { cur } from '../../sim/rail/money';
import { hasWrecking, Wrecking } from './Wrecking';
import { useState } from 'react';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import {
  DRAWBACK, dealsOf, estimateRebate, exposureOdds, REBATE_CUTS, rebateLine, rebateProblem, rebatesUnlawful, shippersFor, worksFor, type RebateOffer,
} from '../../sim/rail/rebates';

interface Props {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

/** One dark art: a button with its price in money and reputation. */
function Art({ game, art, label, detail, notoriety, act }: { game: RailGameState; art: DarkArt; label: string; detail: string; notoriety: number; act: (a: RailAction) => void }) {
  const problem = darkArtProblem(game, art);
  return (
    <div className="art">
      <button className="secondary danger" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act(art)}>{label}</button>
      <p className="quiet small">{detail} Notoriety +{notoriety}.{problem ? ` ${problem}` : ''}</p>
    </div>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** Monthly odds as a rough yearly chance. */
const yearly = (p: number) => pct(1 - Math.pow(1 - p, 12));

/** Secret rebates: the road's deals with great shippers, and the shippers it could make them with. */
function Rebates({ network, game, railroad, act }: Props) {
  const [drawback, setDrawback] = useState(false);
  const deals = dealsOf(game).filter((d) => d.railroad === railroad);
  const shippers = shippersFor(game, railroad, 4).filter((s) => !deals.some((d) => d.works === undefined && d.city === s.city && d.freight === s.freight));
  const works = worksFor(game, railroad).filter((w) => !dealsOf(game).some((d) => d.works === w.id));
  const unlawful = rebatesUnlawful(game);
  const offerButtons = (base: Omit<RebateOffer, 'cut'>) => (
    <div className="cuts">
      {REBATE_CUTS.map((cut) => {
        const offer = { ...base, cut };
        const problem = rebateProblem(game, offer);
        return (
          <button key={cut} className="secondary danger small" disabled={!!problem} data-tip={problem ?? undefined}
            onClick={() => act({ type: 'rebate', ...offer })}>{pct(cut)} back</button>
        );
      })}
    </div>
  );
  return (
    <div className="rebates">
      <h4 data-tip={`Pay a great shipper back part of what he pays, in cash and in private, and he sends his freight by your road wherever it goes his way. The posted tariff stays the same for everyone else. If it comes out, the papers and the Grange will have it${unlawful ? ', and since the Interstate Commerce Act it is a crime' : ''}.`}>Secret rebates</h4>
      {deals.map((d) => (
        <div className="art" key={d.id}>
          <p className="small"><strong>{rebateLine(game, d)}</strong></p>
          <p className="quiet small">
            {d.last ? `Last month the road kept ${formatDollars(d.last.kept)} of their freight and paid back ${formatDollars(d.last.paid)}${d.works !== undefined ? ', to you' : ''}. ` : 'Agreed this month. '}
            In all, {formatDollars(d.paid)} paid out. About a {yearly(exposureOdds(game, d))} chance a year it comes out.
          </p>
          <button className="secondary small" onClick={() => act({ type: 'endRebate', id: d.id })}>End the arrangement</button>
        </div>
      ))}
      {shippers.map((s) => {
        const e = estimateRebate(game, railroad, s.city, s.freight, 0.2);
        return (
          <div className="art" key={`${s.city}|${s.freight}`}>
            <p className="small"><strong>{s.name.replace(/^./, (m) => m.toUpperCase())}</strong>: {FREIGHT_LABEL[s.freight].toLowerCase()}, {s.tons.toLocaleString('en-US')} thousand tons a year by rail{s.contested ? ', some of it by your rivals' : ', nearly all of it yours already'}.</p>
            <p className="quiet small" data-tip={`The road earns about ${formatDollars(e.before)} a year on their freight now. At 20% back it would carry ${pct(e.shareAfter)} of it, against ${pct(e.shareBefore)}, pay back ${formatDollars(e.paid)}, and come out ${e.gain >= 0 ? `about ${formatDollars(e.gain)} a year ahead` : `about ${formatDollars(-e.gain)} a year behind`} after hauling it.`}>
              At 20% back: <span className={e.gain >= 0 ? 'up' : 'down'}>{e.gain >= 0 ? '+' : '−'}{formatDollars(Math.abs(e.gain))}</span> a year.
            </p>
            {offerButtons({ railroad, city: s.city, freight: s.freight })}
          </div>
        );
      })}
      {works.length > 0 && (
        <label className="small">
          <input type="checkbox" checked={drawback} onChange={(e) => setDrawback(e.target.checked)} /> With a drawback: your works also takes {pct(DRAWBACK)} of what every other shipper of its kind pays the road from the town
        </label>
      )}
      {works.map((w) => (
        <div className="art" key={w.id}>
          <p className="small" data-tip={`The road pays the rebate${drawback ? ' and the drawback' : ''} to the works, and so to you, out of its own earnings. Its other shareholders would call it robbery, and may sue if they find out.`}><strong>{w.name}</strong>, your works at {network.cities.get(w.city)?.name ?? w.city}</p>
          {offerButtons({ railroad, city: w.city, freight: w.freight, works: w.id, ...(drawback ? { drawback: true } : {}) })}
        </div>
      ))}
      {!deals.length && !shippers.length && !works.length && <p className="quiet small">There is no great shipper in the towns this road serves.</p>}
    </div>
  );
}

/** Whether a line has anything for the back room: its own tab shows only then. */
export function hasBackRoom(network: Network, game: RailGameState, railroad: string): boolean {
  const c = game.companies[railroad];
  if (!c) return false;
  if (c.receivership > 0) return hasWrecking(game, railroad) && (!!c.sale || !!game.bondsHeld?.[railroad]);
  if (c.controller === PLAYER) return true;
  return !!injunctionTarget(game, railroad) || network.railroads.get(railroad)!.segments.length > 0
    || game.projects.some((p) => p.railroad === railroad && p.stage === 'charter' && (p.owner ?? PLAYER) !== PLAYER);
}

/** The back room tab: the tricks of the trade for a line, yours or a rival's. */
export function BackRoom({ network, game, railroad, act }: Props) {
  const c = game.companies[railroad]!;
  const mine = c.controller === PLAYER;
  const scenario = network.scenario;
  const target = injunctionTarget(game, railroad);
  const who = target ? controllerName(scenario, target) : '';
  const rivalProjects = game.projects.filter((p) => p.railroad === railroad && p.stage === 'charter' && (p.owner ?? PLAYER) !== PLAYER);
  const city = (id: string) => network.cities.get(id)!.name;
  const status: string[] = [];
  if (c.injunction && c.injunction.months > 0) {
    status.push(c.injunction.against === PLAYER
      ? `Your shares are enjoined from voting for ${c.injunction.months} more months.`
      : `${controllerName(scenario, c.injunction.against).replace(/^./, (m) => m.toUpperCase())} is enjoined for ${c.injunction.months} more months.`);
  }
  if (mine && (c.cooked ?? 0) > 0) status.push(`The books are cooked for ${c.cooked} more months. Each month carries a risk of exposure.`);

  if (!hasBackRoom(network, game, railroad)) return null;
  return (
    <section className="back-room">
      <h3 data-tip="The tricks of the trade. Each one is quicker than the honest way, and the papers keep count.">The Back Room</h3>
      {status.map((s) => <p key={s} className="small down">{s}</p>)}
      {c.receivership > 0 && <Wrecking game={game} railroad={railroad} act={act} />}
      {mine && (c.strike ?? 0) > 0 && (
        <Art game={game} act={act} art={{ type: 'breakStrike', railroad }} notoriety={DARK_ARTS.breakStrike.notoriety}
          label={`Send in Pinkertons to break the strike (${formatDollars(DARK_ARTS.breakStrike.cash)})`}
          detail="The strike ends at once, and the papers hear of it." />
      )}
      {mine && (
        <>
          <Art game={game} act={act} art={{ type: 'waterStock', railroad }} notoriety={DARK_ARTS.waterStock.notoriety}
            label={`Water the stock: take ${Math.round(c.shares * WATER_SHARE).toLocaleString('en-US')} shares at ${cur()}${WATER_PRICE}`}
            detail="More votes for you and a quick profit, paid for by every other holder." />
          <Art game={game} act={act} art={{ type: 'printShares', railroad }} notoriety={DARK_ARTS.printShares.notoriety}
            label={`Print ${Math.round(c.shares * PRINT_SHARE).toLocaleString('en-US')} shares and sell them`}
            detail="Cash for the treasury, and a raider needs a quarter more stock to win." />
          <Art game={game} act={act} art={{ type: 'cookBooks', railroad }} notoriety={DARK_ARTS.cookBooks.notoriety}
            label="Cook the books for six months"
            detail={`Published earnings rise 40%, and so do the shares and the dividend you must pay. Costs ${formatDollars(DARK_ARTS.cookBooks.cash)} for the accountants.`} />
          <Rebates network={network} game={game} railroad={railroad} act={act} />
        </>
      )}
      {target && (
        <Art game={game} act={act} art={{ type: 'injunction', railroad }} notoriety={DARK_ARTS.injunction.notoriety}
          label={`Buy an injunction against ${who === 'its board' ? 'the board' : who}`}
          detail={`${mine ? 'Stops them buying more and bars their shares from the meeting' : 'Bars the management\'s own shares from the next meeting'} for six months. ${formatDollars(DARK_ARTS.injunction.cash)} to the judge.`} />
      )}
      {rivalProjects.map((p) => (
        <Art key={p.id} game={game} act={act} art={{ type: 'bribe', project: p.id }} notoriety={DARK_ARTS.bribeBlock.notoriety}
          label={`Pay the legislature to refuse its ${city(p.from)}–${city(p.to)} charter`}
          detail={`${formatDollars(DARK_ARTS.bribeBlock.cash)}. They may still be outbid.`} />
      ))}
      {!mine && c.receivership === 0 && network.railroads.get(railroad)!.segments.length > 0 && (
        <Art game={game} act={act} art={{ type: 'sabotage', railroad }} notoriety={DARK_ARTS.sabotage.notoriety}
          label="Send men to wreck a bridge"
          detail={`Wears out the line and costs it $100,000. ${formatDollars(DARK_ARTS.sabotage.cash)}, and a one in four chance someone talks.`} />
      )}
      {c.receivership === 0 && <Wrecking game={game} railroad={railroad} act={act} />}
    </section>
  );
}
