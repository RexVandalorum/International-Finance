import { inNation } from '../../sim/rail/era';
import { priced } from '../../sim/rail/prices';
import { darkArtCash } from '../../sim/rail/darkArts';
import { PLAYER, controllerName } from '../../sim/rail/control';
import { DARK_ARTS, darkArtProblem, DIV_ENJOIN_DROP, DIV_ENJOIN_MONTHS, injunctionTarget, PRINT_SHARE, WATER_PRICE, WATER_SHARE, type DarkArt } from '../../sim/rail/darkArts';
import { SCHEMES, squeezeOptions, squeezeProblem } from '../../sim/rail/schemes';
import { instrument } from '../../sim/rail/exchange';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { coin } from '../../sim/rail/money';
import { hasWrecking, wreckingTiles } from './Wrecking';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import { associationOf, associationRules, caughtOdds } from '../../sim/rail/association';
import type { IconName } from './Icons';
import { useState } from 'react';
import { asksOf } from '../../sim/rail/freightSchemes';
import { RoadFreight } from './FreightTerms';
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

/** One dark art as a tile: its price in the corner, what it does in the tooltip, the button underneath. */
function art(game: RailGameState, act: (a: RailAction) => void, o: { id: string; a: DarkArt; icon: IconName; title: string; button: string; notoriety: number; cost?: number; lines: string[] }): ActionTile {
  const problem = darkArtProblem(game, o.a);
  return {
    id: o.id, icon: o.icon, title: o.title, off: !!problem,
    sub: problem ? <span className="quiet">Not now</span> : o.cost ? formatDollars(o.cost) : `Notoriety +${o.notoriety}`,
    tip: bullets(...o.lines, `Notoriety +${o.notoriety}`, problem),
    body: <button className="secondary danger" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act(o.a)}>{o.button}</button>,
  };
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
      <RoadFreight network={network} game={game} act={act} railroad={railroad} />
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
              At 20% back, <span className={e.gain >= 0 ? 'up' : 'down'}>{e.gain >= 0 ? '+' : '−'}{formatDollars(Math.abs(e.gain))}</span> a year.
            </p>
            {offerButtons({ railroad, city: s.city, freight: s.freight })}
          </div>
        );
      })}
      {works.length > 0 && (
        <label className="small">
          <input type="checkbox" checked={drawback} onChange={(e) => setDrawback(e.target.checked)} /> With a drawback, your works also takes {pct(DRAWBACK)} of what every other shipper of its kind pays the road from the town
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

/** A rate squeeze or flood on a staple the road carries to market. */
function Squeeze({ game, railroad, act }: Omit<Props, 'network'>) {
  const opts = squeezeOptions(game, railroad);
  const going = (game.schemes ?? []).find((s) => s.railroad === railroad);
  if (going) return <p className="small">{SCHEMES[going.kind].label} on {going.freight}: {going.left} months to go. <button className="link small" onClick={() => act({ type: 'endScheme', id: going.id })}>Call it off</button></p>;
  if (!opts.length) return <p className="quiet small">The road carries no staple dealt in on the Exchange.</p>;
  return (
    <div className="rebates">
      {opts.map((o) => o.staples.map((asset) => (
        <div className="art" key={`${o.freight}-${asset}`}>
          <p className="small" data-tip={`The road earns about ${formatDollars(o.earnings)} a year on it. About ${pct(o.push)} a month on the price, for three months.`}><strong>{instrument(asset)?.short}</strong>, by {FREIGHT_LABEL[o.freight].toLowerCase()}</p>
          <div className="cuts">
            {(['squeeze', 'flood'] as const).map((kind) => {
              const why = squeezeProblem(game, kind, railroad, o.freight, asset);
              return <button key={kind} className="secondary danger small" disabled={!!why} data-tip={why ?? SCHEMES[kind].blurb} onClick={() => act({ type: 'startSqueeze', kind, railroad, freight: o.freight, asset })}>{kind === 'squeeze' ? 'Squeeze ▲' : 'Flood ▼'}</button>;
            })}
          </div>
        </div>
      )))}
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

/** The back room tab: the tricks of the trade for a line, yours or a rival's, as tiles. */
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
  const wrecking = wreckingTiles({ game, railroad, act });
  const tiles: ActionTile[] = [];
  if (c.receivership > 0) tiles.push(...wrecking);
  if (mine && (c.strike ?? 0) > 0) {
    tiles.push(art(game, act, { id: 'strike', a: { type: 'breakStrike', railroad }, icon: 'shield', title: 'Break the strike', notoriety: DARK_ARTS.breakStrike.notoriety, cost: darkArtCash(game, 'breakStrike'),
      button: `Send in ${inNation(game.scenarioId, 'Pinkertons', 'constables', 'watchmen', 'watchmen')} (${formatDollars(darkArtCash(game, 'breakStrike'))})`, lines: ['They end the strike at once', 'The papers hear of it'] }));
  }
  if (mine) {
    const water = Math.round(c.shares * WATER_SHARE);
    const print = Math.round(c.shares * PRINT_SHARE);
    tiles.push(art(game, act, { id: 'water', a: { type: 'waterStock', railroad }, icon: 'stock', title: 'Water the stock', notoriety: DARK_ARTS.waterStock.notoriety,
      button: `Take ${water.toLocaleString('en-US')} shares at ${coin(WATER_PRICE)}`, lines: [`You take ${water.toLocaleString('en-US')} new shares at ${coin(WATER_PRICE)}`, 'More votes for you and a quick profit', 'Every other holder pays for it'] }));
    tiles.push(art(game, act, { id: 'print', a: { type: 'printShares', railroad }, icon: 'newspaper', title: 'Print shares', notoriety: DARK_ARTS.printShares.notoriety,
      button: `Print ${print.toLocaleString('en-US')} shares and sell them`, lines: [`${print.toLocaleString('en-US')} new shares sold for the treasury`, 'A raider needs a quarter more stock to win'] }));
    tiles.push(art(game, act, { id: 'cook', a: { type: 'cookBooks', railroad }, icon: 'ledger', title: 'Cook the books', notoriety: DARK_ARTS.cookBooks.notoriety, cost: darkArtCash(game, 'cookBooks'),
      button: `Cook them for six months (${formatDollars(darkArtCash(game, 'cookBooks'))})`, lines: ['Published earnings rise 40% for six months', 'So do the shares, and the dividend you must pay', `${formatDollars(darkArtCash(game, 'cookBooks'))} for the accountants`, 'Each month carries a risk of exposure'] }));
    if (game.railCorner?.railroad === railroad) {
      const n = Math.round(c.shares * PRINT_SHARE);
      tiles.push({ ...art(game, act, { id: 'breakCorner', a: { type: 'breakCorner', railroad }, icon: 'newspaper', title: 'Break the corner', notoriety: DARK_ARTS.breakCorner.notoriety,
        button: `Print ${n.toLocaleString('en-US')} shares into his buying`, lines: ['A baron is cornering your stock', `Sell him ${n.toLocaleString('en-US')} new shares at his own price`, 'The treasury takes his money', 'The corner breaks and the price falls 30%'] }), flag: 'Your stock is being cornered' });
    }
    const squeezing = (game.schemes ?? []).some((s) => s.railroad === railroad);
    tiles.push({
      id: 'squeeze', icon: 'wheat', title: 'Rate squeeze', done: squeezing, off: !squeezeOptions(game, railroad).length, sub: squeezing ? 'Running' : `Notoriety +${SCHEMES.squeeze.notoriety}`,
      tip: bullets('Buy or sell the staple on the Exchange first', 'Squeeze, with rates up threefold and the staple rising', 'Flood, carrying it for nothing so the staple falls', 'The road loses its earnings on it meanwhile', 'The Grange may take you to law'),
      body: <Squeeze game={game} railroad={railroad} act={act} />,
    });
    const deals = dealsOf(game).filter((d) => d.railroad === railroad).length + (game.freight?.deals ?? []).filter((d) => d.railroad === railroad).length;
    const asked = asksOf(game, railroad).filter((a) => !a.even).length;
    tiles.push({
      id: 'rebates', icon: 'pay', title: 'Secret rebates', done: deals > 0, sub: asked ? `${asked} asking` : deals ? `${deals} deal${deals === 1 ? '' : 's'}` : 'None',
      tip: bullets('Pay a great shipper back part of what he pays, in cash and in private', 'He sends his freight by your road wherever it goes his way', 'The posted tariff stays the same for everyone else', 'If it comes out, the papers and the Grange will have it', rebatesUnlawful(game) && 'Since the Interstate Commerce Act it is a crime',
        associationOf(game)?.members.includes(railroad) && `The pool's inspectors read the waybills. ${deals ? `The odds they find you out are ${pct(caughtOdds(game, railroad))} a month` : 'If they find you out, you are put out of it'}`),
      flag: deals && associationOf(game)?.members.includes(railroad) ? `Cheating the ${associationRules(game)?.short ?? 'pool'}` : null,
      body: <Rebates network={network} game={game} railroad={railroad} act={act} />,
    });
  }
  if (target) {
    const whom = who === 'its board' ? 'the board' : who;
    tiles.push(art(game, act, { id: 'injunction', a: { type: 'injunction', railroad }, icon: 'law', title: 'Buy an injunction', notoriety: DARK_ARTS.injunction.notoriety, cost: darkArtCash(game, 'injunction'),
      button: `Enjoin ${whom} (${formatDollars(darkArtCash(game, 'injunction'))})`,
      lines: [`Against ${whom}, for six months`, mine ? 'Stops them buying more and bars their shares from the meeting' : 'Bars the management\'s own shares from the next meeting', `${formatDollars(darkArtCash(game, 'injunction'))} to the judge`] }));
  }
  for (const p of rivalProjects) {
    tiles.push(art(game, act, { id: `bribe-${p.id}`, a: { type: 'bribe', project: p.id }, icon: 'bribe', title: `Block ${city(p.from)}–${city(p.to)}`, notoriety: DARK_ARTS.bribeBlock.notoriety, cost: darkArtCash(game, 'bribeBlock'),
      button: `Pay the legislature (${formatDollars(darkArtCash(game, 'bribeBlock'))})`, lines: [`Pay the legislature to refuse the ${city(p.from)}–${city(p.to)} charter`, 'They may still be outbid'] }));
  }
  if (!mine && c.receivership === 0 && c.dividend > 0) {
    tiles.push(art(game, act, { id: 'enjoinDividend', a: { type: 'enjoinDividend', railroad }, icon: 'law', title: 'Enjoin its dividend', notoriety: DARK_ARTS.enjoinDividend.notoriety, cost: darkArtCash(game, 'enjoinDividend'),
      button: `Have its dividend stopped (${formatDollars(darkArtCash(game, 'enjoinDividend'))})`, lines: ['Sell it short first', `A judge stops its dividend for ${DIV_ENJOIN_MONTHS} months`, `The shares fall ${pct(DIV_ENJOIN_DROP)} when the Street hears, next month`, 'A higher court may set it aside'] }));
  }
  if (c.divEnjoined && c.divEnjoined.months > 0) status.push(`Its dividend is enjoined for ${c.divEnjoined.months} more months.`);
  if (!mine && c.receivership === 0 && network.railroads.get(railroad)!.segments.length > 0) {
    tiles.push(art(game, act, { id: 'sabotage', a: { type: 'sabotage', railroad }, icon: 'flame', title: 'Wreck a bridge', notoriety: DARK_ARTS.sabotage.notoriety, cost: darkArtCash(game, 'sabotage'),
      button: `Send men to wreck a bridge (${formatDollars(darkArtCash(game, 'sabotage'))})`, lines: [`Wears out the line and costs it ${formatDollars(priced(game, 100_000))}`, 'A one in four chance someone talks'] }));
  }
  if (c.receivership === 0) tiles.push(...wrecking);
  return (
    <section className="back-room">
      <h3 data-tip={bullets('The tricks of the trade', 'Each one is quicker than the honest way', 'The papers keep count')}>The Back Room</h3>
      {status.map((s) => <p key={s} className="small down">{s}</p>)}
      <ActionTiles label="The back room" key={railroad} tiles={tiles} />
    </section>
  );
}
