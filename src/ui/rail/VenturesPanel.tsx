import { useMemo, useState } from 'react';
import { ABROAD, abroadBook, abroadBuyAt, abroadHeld, abroadIds, abroadLot, abroadMost, abroadOpen, abroadPays, abroadProblem, abroadQuote, abroadSellAt, abroadWorth, allotmentProblem, concessionProblem, DRAWN, FOUND, FRIEND_COST, FRIEND_ODDS, CONCESSIONS, giftCost, stageOfIssue, TERMS, termsOdds, type AbroadId, type ConcessionAnswer } from '../../sim/rail/abroad';
import { PLAYER } from '../../sim/rail/control';
import { isGermany, isJapan } from '../../sim/rail/era';
import { calendarNow, historyOn } from '../../sim/rail/datedHistory';
import { germanNow } from '../../sim/rail/germany';
import { depositVotes, HOUSES, HOUSES_FROM, HOUSE_IDS, houseFee, houseProblem, houseOfRoad, PATIENCE, REST, type HouseHelp } from '../../sim/rail/greatBanks';
import { FIRST_CLAIM, lightAid, lightFrom, lightLines, LIGHT_MILES, lightProblem, lightQuote, LIGHT_RESALE, lightSale, MADE_GOOD, MADE_GOOD_FROM, madeGoodMonths, type LightGauge } from '../../sim/rail/lightRailways';
import { railroadsAt, type Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { CARTELS, cartelProblem, leavesAt, membership, MORE_QUOTA, moreQuotaOdds, OFFICE_PRICE, OUTSIDE_GOOD, OUTSIDE_POOR, quotaOffered, yearly, type CartelAnswer, type CartelId } from '../../sim/rail/syndicate';
import { worksOf, type Works } from '../../sim/rail/industry';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Tile } from './FinanceTab';
import { Help } from './Icons';

// The four doors of the private age in Germany. A works has its syndicate, a
// road has its house bank, and the light railways and the shares abroad have
// a card each in the Industry drawer. Japan has the last two of them.

interface Props { game: RailGameState; act: (a: RailAction) => void }

const tons = (n: number) => `${Math.round(n / 100) * 100 >= 1000 ? (Math.round(n / 100) * 100).toLocaleString('en-US') : Math.round(n)} t`;
const when = (game: RailGameState, t: number) => `${MONTH_NAMES[t % 12]} ${Math.floor(t / 12) + (game.sandbox?.shift ?? 0)}`;
const over = (x: number) => `${Math.abs(Math.round((x - 1) * 100))}% ${x < 1 ? 'below' : 'above'}`;

const joinTip = (game: RailGameState, id: CartelId) => {
  const next = leavesAt(game, id);
  return bullets(`About ${over(OFFICE_PRICE)} the usual price, and steadier`, 'It may sell no more than its quota, and less when trade is slack', next === null ? 'Bound for good' : `Bound until ${when(game, next)}`);
};

/** The syndicate's invitation to your works, in the window that brings it: a button for each. */
export function SyndicateOffer({ game, act, works }: Props & { works: Works }) {
  const id = membership(game, works)?.id;
  if (!id) return null;
  const asked = worksOf(game).filter((w) => membership(game, w)?.id === id && w.building <= 0);
  const out = asked.filter((w) => !membership(game, w)?.member);
  const signed = asked.filter((w) => !out.includes(w));
  return (
    <div className="defect">
      {out.length > 0 && (
        <div className="defect-bids" role="group" aria-label={`Join ${CARTELS[id].the}`}>
          {out.map((w) => <button key={w.id} type="button" className="bevel" data-tip={joinTip(game, id)} onClick={() => act({ type: 'cartel', id: w.id, answer: 'join' })}>{asked.length > 1 ? `${w.name}, ` : 'Join with '}{tons(quotaOffered(game, w))}</button>)}
        </div>
      )}
      {signed.length > 0 && <p className="defect-result good">{signed.map((w) => w.name).join(' and ')} {signed.length > 1 ? 'are members' : 'is a member'}.</p>}
    </div>
  );
}

/** The syndicate a works belongs under, its quota, and your answers. */
function SyndicatePart({ game, act, works }: Props & { works: Works }) {
  const m = membership(game, works);
  if (!m) return null;
  const spec = CARTELS[m.id];
  const full = yearly(works);
  const say = (answer: CartelAnswer, label: string, tip: string) => {
    const why = cartelProblem(game, works.id, answer);
    return <button key={answer} type="button" className="secondary" disabled={!!why} data-tip={why ?? tip} onClick={() => act({ type: 'cartel', id: works.id, answer })}>{label}</button>;
  };
  const next = leavesAt(game, m.id);
  return (
    <div className="sale-letter">
      {m.member ? (
        <dl className="fin-tiles">
          <Tile label="Quota" value={tons(m.member.quota)} sub={`a year, ${formatPct(m.member.quota / Math.max(1, full), 0)} of what it can make`} tip="Coal or steel for a works of your own is outside the quota" />
          <Tile label="Called for" value={formatPct(m.cartel.call, 0)} sub="of the quota" tip="The office sets it each quarter, by the state of trade" />
          <Tile label="Bound until" value={next === null ? 'After 1914' : when(game, next)} />
        </dl>
      ) : (
        <dl className="fin-tiles">
          <Tile label="Outside" value={over(game.economy < 0.98 ? OUTSIDE_POOR : OUTSIDE_GOOD)} sub="the open price" tip="The office undersells it when trade is poor. When trade is good it does better outside" />
          <Tile label="Quota offered" value={tons(quotaOffered(game, works))} sub={`a year, ${formatPct(quotaOffered(game, works) / Math.max(1, full), 0)} of what it can make`} />
        </dl>
      )}
      <div className="control-actions" role="group" aria-label={spec.name}>
        {m.member ? (
          <>
            {say('more', 'Ask for a bigger quota', bullets(`${Math.round(moreQuotaOdds(game, works) * 100)}% the commission adds ${formatPct(MORE_QUOTA, 0)}`, 'Once a year'))}
            {say('leave', 'Leave', bullets('It sells what it can make, for itself', `About ${over(OUTSIDE_POOR)} the open price in poor trade, and ${over(OUTSIDE_GOOD)} it in good`))}
          </>
        ) : say('join', `Join with ${tons(quotaOffered(game, works))}`, joinTip(game, m.id))}
      </div>
    </div>
  );
}

/** The syndicate's part of a works' Trade tab. */
export function SyndicateSection({ game, act, works }: Props & { works: Works }) {
  const m = membership(game, works);
  if (!m) return null;
  return (
    <>
      <h4 className="label">{CARTELS[m.id].name}<Help topic="syndicates" /></h4>
      <SyndicatePart game={game} act={act} works={works} />
    </>
  );
}

/** Shares that everybody has asked for, so that what you get of them is drawn. */
function Drawing({ game, act, id }: Props & { id: AbroadId }) {
  const held = abroadHeld(game, id);
  if (game.japan?.done.includes('allotted')) return <p className={`defect-result ${held ? 'good' : 'bad'}`}>{held ? `You have ${formatDollars(held)} of them.` : 'You have none of them.'}</p>;
  const [name, friend] = [allotmentProblem(game, 'name'), allotmentProblem(game, 'friend')];
  return (
    <div className="defect">
      <div className="defect-bids" role="group" aria-label={`Ask for ${ABROAD[id].name} shares`}>
        <button type="button" className="bevel" disabled={!!name} data-tip={name ?? `You will be given about ${formatDollars(DRAWN)}, at the price of issue`} onClick={() => act({ type: 'allotment', how: 'name' })}>Ask with everybody else</button>
        <button type="button" className="bevel" disabled={!!friend} data-tip={friend ?? bullets(`${formatDollars(FRIEND_COST)} for him, whatever comes of it`, `${formatPct(FRIEND_ODDS, 0)} he finds you ${formatDollars(FOUND)}`)} onClick={() => act({ type: 'allotment', how: 'friend' })}>See a friend on the committee</button>
      </div>
    </div>
  );
}

/** The offer to subscribe, in the window that brings the shares out. */
export function AbroadOffer({ game, act, id }: Props & { id: AbroadId }) {
  const held = abroadHeld(game, id);
  if (ABROAD[id].drawn) return <Drawing game={game} act={act} id={id} />;
  const most = abroadMost(game, id);
  const at = abroadBuyAt(game, id);
  const lots = [0.1, 0.25, 0.5, 1].map((p) => Math.round((most * p) / abroadLot(game)) * abroadLot(game));
  return (
    <div className="defect">
      <div className="defect-bids" role="group" aria-label={`Subscribe for ${ABROAD[id].name} shares`}>
        {lots.map((face) => {
          const why = abroadProblem(game, id, face);
          return (
            <button key={face} type="button" className="bevel" disabled={!!why} data-tip={why ?? bullets(`${formatDollars((face * at) / 100)} at ${at}`, `Pays about ${formatDollars((face * abroadPays(game, id)) / 100)} a year now`)} onClick={() => act({ type: 'tradeAbroad', id, face })}>
              {formatDollarsCompact(face)}
            </button>
          );
        })}
      </div>
      {held > 0 && <p className="defect-result good">You have {formatDollars(held)} of them.</p>}
    </div>
  );
}

/** The Sultan's terms, and your word on them. */
export function SultanTerms({ game, act, popup }: Props & { popup?: boolean }) {
  const open = game.germany?.abroad?.open;
  if (!open) return popup ? <p className="defect-result">It is signed.</p> : null;
  const say = (answer: ConcessionAnswer, label: string, tip: string) => {
    const why = concessionProblem(game, answer);
    return <button key={answer} type="button" className={popup ? 'bevel' : 'secondary'} disabled={!!why} data-tip={why ?? tip} onClick={() => act({ type: 'concession', answer })}>{label}</button>;
  };
  const odds = (a: ConcessionAnswer) => `${Math.round(termsOdds(game, a) * 100)}% it adds ${TERMS.won}% to the dividend`;
  return (
    <div className={popup ? 'defect' : 'sale-letter'}>
      {!popup && <p className="small">The Sultan's terms for {CONCESSIONS[open.id].name} wait for your word until {when(game, open.until)}.</p>}
      <div className={popup ? 'defect-bids' : 'control-actions'} role="group" aria-label="Answer the Sultan">
        {say('take', 'Sign', bullets(`Adds ${TERMS.take}% to the dividend`))}
        {say('press', 'Send the ambassador', bullets(odds('press'), 'Otherwise nothing'))}
        {say('gift', `A gift of ${formatDollarsCompact(giftCost(game))}`, bullets(odds('gift'), 'If it comes out, the papers have it'))}
      </div>
      {!popup && <p className="quiet small">No answer signs them.</p>}
    </div>
  );
}

/** The railroads abroad whose shares are dealt in at Berlin. */
export function AbroadDesk({ game, act }: Props) {
  const [lot, setLot] = useState<Partial<Record<AbroadId, number>>>({});
  const lots = abroadLot(game);
  const jp = isJapan(game.scenarioId);
  const book = abroadBook(game);
  const out = abroadIds(game).filter((id) => stageOfIssue(game, id) !== 'none');
  const paid = abroadIds(game).reduce((s, id) => s + (book?.held[id]?.paid ?? 0), 0);
  // The form speaks in marks in Germany, which are three to the thaler of the books.
  const by = jp ? 1 : 3;
  return (
    <div className="company-desk ventures">
      <h3>{jp ? 'The Empire\'s Railroads' : 'Railroads Abroad'}<Help topic="abroad" /></h3>
      <SultanTerms game={game} act={act} />
      <dl className="fin-tiles">
        <Tile label="Worth" value={formatDollarsCompact(abroadWorth(game))} tip="What they would fetch today" />
        <Tile label="Paid you" value={formatDollarsCompact(paid)} />
      </dl>
      {out.map((id) => {
        const spec = ABROAD[id];
        const held = abroadHeld(game, id);
        const h = book?.held[id];
        const face = Math.max(lots, Math.round((lot[id] ?? (jp ? 10_000 : 100_000)) / lots) * lots);
        const buy = abroadProblem(game, id, face);
        const sell = Math.min(face, held);
        const at = abroadBuyAt(game, id);
        return (
          <section key={id} className="venture">
            <h4 data-tip={spec.blurb}>{spec.name}{stageOfIssue(game, id) === 'issue' && <span className="tag"> New issue</span>}</h4>
            <dl className="fin-tiles">
              <Tile label="Price" value={abroadQuote(game, id)} sub="for each 100" tip={`You pay ${at} and get ${abroadSellAt(game, id)}`} />
              <Tile label="Pays" value={`${abroadPays(game, id)}%`} sub={`${formatPct(abroadPays(game, id) / Math.max(1, at), 1)} on the price`} tip={bullets(spec.promise, 'Paid in January and July')} />
              <Tile label="Yours" value={held ? formatDollarsCompact(held) : 'None'} sub={h && held ? `Cost ${formatDollarsCompact(h.cost)}` : undefined} tip={`No more than ${formatDollars(abroadMost(game, id))}`} />
            </dl>
            <div className="control-actions">
              <label className="sale-lot small">{jp ? '¥' : 'ℳ'}<input type="number" min={lots * by} step={lots * by} value={face * by} aria-label={`Amount of ${spec.name} shares, in ${jp ? 'yen' : 'marks'}`} onChange={(e) => setLot({ ...lot, [id]: Math.max(0, Number(e.target.value) || 0) / by })} /></label>
              <button type="button" className="secondary" disabled={!!buy} data-tip={buy ?? `${formatDollars((face * at) / 100)}`} onClick={() => act({ type: 'tradeAbroad', id, face })}>Buy</button>
              <button type="button" className="secondary" disabled={!sell || game.finished} data-tip={sell ? formatDollars((sell * abroadSellAt(game, id)) / 100) : 'You hold none'} onClick={() => act({ type: 'tradeAbroad', id, face: -sell })}>Sell</button>
            </div>
          </section>
        );
      })}
    </div>
  );
}

const GAUGES: { id: LightGauge; label: string; tip: string }[] = [
  { id: 'standard', label: 'Standard gauge', tip: 'Main-line wagons run straight on to it' },
  { id: 'narrow', label: 'Narrow gauge', tip: 'Costs little more than half as much. Its goods are shoveled over at the junction, so it feeds the main line less' },
];

const JAPANESE_GAUGES: Record<LightGauge, string> = { standard: 'Common gauge', narrow: 'Two foot six' };

/** The light railways: the ones you have, and the form to lay out another. */
export function LightDesk({ network, game, act, city, setCity }: Props & { network: Network; city: string; setCity: (c: string) => void }) {
  const [miles, setMiles] = useState(LIGHT_MILES[1]!);
  const [gauge, setGauge] = useState<LightGauge>('standard');
  const lines = lightLines(game);
  const jp = isJapan(game.scenarioId);
  const aid = lightAid(game, city || undefined);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const mine = (id: string) => railroadsAt(network, id).filter((r) => game.companies[r.id]?.controller === PLAYER);
  const places = useMemo(() => {
    const all = [...network.cities.values()].filter((c) => !c.edge && !lightProblem(game, c.id)).map((c) => ({ id: c.id, mine: mine(c.id).length > 0, ...lightQuote(game, c.id, miles, gauge) }));
    return all.sort((a, b) => Number(b.mine) - Number(a.mine) || b.pays - a.pays);
    // The whole list is priced again only when the month or the line changes.
  }, [network, game.year, game.month, lines.length, miles, gauge]);
  const shown = places.slice(0, 8);
  const picked = city ? places.find((p) => p.id === city) : undefined;
  if (picked && !shown.includes(picked)) shown.push(picked);
  const problem = city ? lightProblem(game, city, miles, gauge) : null;
  const parts = jp ? 'The landowners of the valley, who take more of it where the prefecture is friendly' : bullets(`The district ${formatPct(aid.district, 0)}`, `The province ${formatPct(aid.province, 0)}`, aid.fund > 0 && `The state's fund ${formatPct(aid.fund, 0)}`, aid.bank > 0 && `Your bank ${formatPct(aid.bank, 0)}`);
  return (
    <div className="company-desk ventures">
      <h3>Light Railways<Help topic="lightRailways" /></h3>
      {!game.finished && (
        <>
          <h4 className="label">Lay one out</h4>
          <div className="segmented" role="radiogroup" aria-label="Length">
            {LIGHT_MILES.map((m) => <button key={m} type="button" role="radio" aria-checked={miles === m} className={miles === m ? 'active' : ''} onClick={() => setMiles(m)}>{m} miles</button>)}
          </div>
          <div className="segmented" role="radiogroup" aria-label="Gauge">
            {GAUGES.map((g) => <button key={g.id} type="button" role="radio" aria-checked={gauge === g.id} data-tip={g.tip} className={gauge === g.id ? 'active' : ''} onClick={() => setGauge(g.id)}>{jp ? JAPANESE_GAUGES[g.id] : g.label}</button>)}
          </div>
          {shown.length === 0 ? <p className="quiet small">{lightProblem(game, city || [...network.cities.keys()][0]!) ?? 'There is no town for one.'}</p> : (
            <table className="accounts report-table works-sites">
              <thead><tr><th>Town</th><th data-tip="Your railroads there, which get its trade">Feeds</th><th className="num" data-tip={parts}>You pay</th><th className="num" data-tip={jp ? `A year on your part, in ordinary trade${calendarNow(game) >= MADE_GOOD_FROM ? `. The state makes it up to ${formatPct(MADE_GOOD, 0)} of the cost for ${madeGoodMonths(game) / 12} years` : ''}` : `A year on your part, in ordinary trade. You have the first ${formatPct(FIRST_CLAIM, 0)}, and the public shares what is over`}>Pays</th></tr></thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.id} className={p.id === city ? 'picked' : undefined} onClick={() => setCity(p.id)}>
                    <td><button type="button" className="link" onClick={() => setCity(p.id)}>{name(p.id)}</button></td>
                    <td>{mine(p.id).map((r) => r.short).join(', ')}</td>
                    <td className="num">{formatDollarsCompact(p.yours)}</td>
                    <td className="num">{formatPct(p.pays, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!city ? <p className="quiet small">Pick a town here or on the map.</p> : picked ? (
            <>
              <dl className="fin-tiles">
                <Tile label={name(city)} value={formatDollarsCompact(picked.cost)} sub={`${miles} miles`} />
                <Tile label={jp ? 'Landowners' : 'The public'} value={formatDollarsCompact(picked.aid)} sub={formatPct(aid.part, 0)} tip={parts} />
                <Tile label="You" value={formatDollarsCompact(picked.yours)} sub={`${picked.months} months to build`} />
                <Tile label="Trade" value={formatDollarsCompact(picked.feeds)} sub={mine(city).length ? `a year, for the ${mine(city).map((r) => r.short).join(' and ')}` : 'a year, for other men\'s railroads'} tip={bullets('What it brings the railroads at the town, once it is known', railroadsAt(network, city).length > 1 && 'They share it')} />
              </dl>
              <div className="control-actions"><button type="button" className="primary" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act({ type: 'buildLight', city, miles, gauge })}>Build it</button></div>
            </>
          ) : <p className="small down">{lightProblem(game, city)}</p>}
        </>
      )}
      {lines.length > 0 && (
        <>
          <h4 className="label">Yours, {lines.reduce((s, l) => s + l.miles, 0)} miles</h4>
          <table className="accounts report-table">
            <thead><tr><th>From</th><th className="num">Miles</th><th className="num" data-tip="What you put in">Yours</th><th className="num" data-tip="A year, at last month's rate">Pays</th><th /></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td data-tip={l.gauge === 'narrow' ? 'Narrow gauge' : jp ? 'Common gauge' : 'Standard gauge'}>{name(l.city)}</td>
                  <td className="num">{l.miles}</td>
                  <td className="num">{formatDollarsCompact(l.yours)}</td>
                  <td className="num">{l.building > 0 ? `Opens in ${l.building} mo` : formatPct(((l.last ?? 0) * 12) / Math.max(1, l.yours), 1)}</td>
                  <td className="num">{l.building <= 0 && !game.finished && <button type="button" className="link small" data-tip={`The ${jp ? 'landowners pay' : 'district pays'} ${formatPct(LIGHT_RESALE, 0)} of what you put in`} onClick={() => act({ type: 'sellLight', id: l.id })}>Sell for {formatDollarsCompact(lightSale(l))}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

/** Whether each of the two cards belongs in the drawer. */
export const showsLight = (game: RailGameState): boolean => (isGermany(game.scenarioId) || (isJapan(game.scenarioId) && historyOn(game))) && calendarNow(game) >= lightFrom(game);
export const showsAbroad = (game: RailGameState): boolean => abroadOpen(game);

const HELPS: Record<HouseHelp, string> = {
  anatolia: 'Shares in the Anatolian and Baghdad railways below the issue price, and more of them',
  overseas: 'Shares in the Venezuela and Shantung railways below the issue price, and more of them',
  light: 'Puts money into your light railways',
  syndicate: 'A word for you when the syndicates measure quotas',
};

/** The house bank of one of your roads, or the five that would like to be. */
export function HouseBankSection({ game, act, railroad }: Props & { railroad: string }) {
  if (!isGermany(game.scenarioId) || germanNow(game) < HOUSES_FROM || game.companies[railroad]?.controller !== PLAYER) return null;
  const h = houseOfRoad(game, railroad);
  const against = game.germany?.houses?.[railroad];
  const shut = houseProblem(game, railroad, h ? null : HOUSE_IDS[0]!);
  const about = (id: (typeof HOUSE_IDS)[number]) => bullets(
    HOUSES[id].blurb,
    `New bonds at ${(HOUSES[id].rate * 100).toFixed(2).replace(/0$/, '')} points less`,
    `Votes ${formatPct(HOUSES[id].votes, 0)} of the public's shares with you`,
    HOUSES[id].helps && HELPS[HOUSES[id].helps],
    `Wants ${formatPct(HOUSES[id].wants, 1)} a year for the shareholders, and gives you up after ${PATIENCE} poor halves`,
  );
  return (
    <>
      <h3>House Bank<Help topic="houseBanks" /></h3>
      {h ? (
        <>
          <dl className="fin-tiles">
            <Tile label={HOUSES[h.id].city} value={HOUSES[h.id].short} sub={`since ${Math.floor(h.since / 12) + (game.sandbox?.shift ?? 0)}`} tip={about(h.id)} />
            <Tile label="Votes" value={formatPct(depositVotes(game, railroad)?.part ?? 0, 0)} sub="of the public's shares" />
            <Tile label="Fee" value={formatDollarsCompact(houseFee(game, railroad, h.id))} sub="a year" />
            <Tile label="Dividends" value={h.poor ? `${h.poor} poor` : 'Content'} tone={h.poor ? 'down' : undefined} tip={`It looks for ${formatPct(HOUSES[h.id].wants, 1)} a year`} />
          </dl>
          <div className="control-actions"><button type="button" className="secondary" data-tip={bullets('Its customers\' votes go free', `No other bank for ${REST / 12} years`)} onClick={() => act({ type: 'houseBank', railroad, bank: null })}>Part from it</button></div>
        </>
      ) : against ? <p className="small down">The {HOUSES[against.id].name} votes against you until {when(game, against.against!)}.</p>
        : shut ? <p className="quiet small">{shut}</p> : (
          <table className="accounts report-table house-banks">
            <thead><tr><th>Bank</th><th className="num" data-tip="Off the interest on new bonds, in points">Interest</th><th className="num" data-tip="Of the public's shares, cast for you">Votes</th><th className="num" data-tip="The dividend it looks for, a year">Wants</th><th className="num" data-tip="A year">Fee</th><th /></tr></thead>
            <tbody>
              {HOUSE_IDS.map((id) => (
                <tr key={id}>
                  <td data-tip={about(id)}>{HOUSES[id].short}</td>
                  <td className="num">−{(HOUSES[id].rate * 100).toFixed(2)}</td>
                  <td className="num">{formatPct(HOUSES[id].votes, 0)}</td>
                  <td className="num">{formatPct(HOUSES[id].wants, 1)}</td>
                  <td className="num">{formatDollarsCompact(houseFee(game, railroad, id))}</td>
                  <td className="num"><button type="button" className="link small" onClick={() => act({ type: 'houseBank', railroad, bank: id })}>Take</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
    </>
  );
}
