import { PLAYER } from '../../sim/rail/control';
import { leaseRental } from '../../sim/rail/leases';
import { roadIn, type Network } from '../../sim/rail/network';
import { parOf, throughOf, trailing, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { bidProblem, breakProblem, contractProblem, EMBARGO_MONTHS, GATEWAY_TRUNKS, nextBid, takeBidProblem, topBid } from '../../sim/rail/trunks';
import { cur } from '../../sim/rail/money';
import { formatDollars } from '../format';

/** A rental a share, to the cent. */
const rate = (n: number) => `${cur()}${n.toFixed(2)}`;

const yearOf = (ym: number) => Math.floor((ym - 1) / 12);

/**
 * Gateway to Chicago: what the trunk lines want of a road. The bids for its
 * lease, the traffic contracts offered and signed, and, for a trunk of yours,
 * the bidding it can join. Nothing shows where the trunks have no business.
 */
export function TrunkDesk({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const ts = game.trunks;
  if (!ts) return null;
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const c = game.companies[railroad];
  if (!c) return null;
  const mine = c.controller === PLAYER;
  const contest = ts.contests.find((x) => x.road === railroad);
  const contract = ts.contracts.find((k) => k.road === railroad);
  const offers = mine ? ts.offers.filter((o) => o.road === railroad) : [];
  const embargoes = ts.embargoes.filter((e) => e.road === railroad);
  // A trunk of yours may bid for the roads the others are after.
  const bidding = mine && GATEWAY_TRUNKS.includes(railroad) ? ts.contests.filter((x) => x.road !== railroad && !bidProblem(game, x.road, railroad)) : [];
  if (!contest && !contract && !offers.length && !embargoes.length && !bidding.length) return null;
  const par = parOf(c);
  return (
    <div className="lease-desk trunk-desk">
      {contest && (
        <>
          <h3 data-tip="The trunk lines bid a yearly rental for a 999-year lease of this line. The rental is paid to its shareholders as a guaranteed dividend, whatever the line earns. They raise each other while the line is worth more to them.">Bids for its lease</h3>
          <ul className="plain small">
            {Object.entries(contest.bids).sort(([, a], [, b]) => b - a).map(([t, bid]) => {
              const why = mine ? takeBidProblem(game, railroad, t) : 'Only its owner can take a bid.';
              return (
                <li key={t}>
                  <strong>{short(t)}</strong> {rate(bid)}/share <span className="quiet">({Math.round((bid / par) * 1000) / 10}% on par, {formatDollars(leaseRental(game, railroad, bid))}/yr)</span>{' '}
                  {mine && t !== railroad && <button className="link small" disabled={!!why} data-tip={why ?? 'Lease the line to this trunk for 999 years at this rental. You keep your shares and their guaranteed dividend, and the trunk runs the line.'} onClick={() => act({ type: 'takeLeaseBid', road: railroad, trunk: t })}>Take it</button>}
                </li>
              );
            })}
          </ul>
          {GATEWAY_TRUNKS.filter((t) => game.companies[t]?.controller === PLAYER).map((t) => {
            const why = bidProblem(game, railroad, t);
            return why === 'Your line does not meet it.' ? null : (
              <button key={t} className="small" disabled={!!why} data-tip={why ?? `Raise the bidding with the ${short(t)}`} onClick={() => act({ type: 'raiseLeaseBid', road: railroad, trunk: t })}>Bid {rate(nextBid(game, railroad))} with the {short(t)}</button>
            );
          })}
        </>
      )}
      {bidding.length > 0 && (
        <>
          <h3 data-tip="Roads the other trunk lines are bidding to lease, which meet your line. The best bid when the bidding goes quiet takes the lease.">Leases in play</h3>
          <ul className="plain small">
            {bidding.map((x) => {
              const top = topBid(x)!;
              return (
                <li key={x.road}>
                  <strong>{short(x.road)}</strong> <span className="quiet">{short(top.trunk)} bids {rate(top.bid)}/share</span>{' '}
                  <button className="link small" data-tip={`Raise the bidding to ${rate(nextBid(game, x.road))} a share a year, ${formatDollars(leaseRental(game, x.road, nextBid(game, x.road)))} a year`} onClick={() => act({ type: 'raiseLeaseBid', road: x.road, trunk: railroad })}>Bid {rate(nextBid(game, x.road))}</button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {contract && (
        <>
          <h3 data-tip="All the road's through freight goes by one trunk line, which pays it each month a share of what the trunk earns on that freight.">Traffic contract</h3>
          <p className="small">
            With the {short(contract.trunk)}, {Math.round(contract.share * 100)}% {contract.on === 'through' ? 'of what the trunk earns on its through freight' : 'of gross'} a month, to {yearOf(contract.until)}.
            {contract.paid !== undefined && <span className="quiet"> Paid {formatDollars(contract.paid)} last month.</span>}
          </p>
          {mine && <button className="link small" disabled={!!breakProblem(game, railroad)} data-tip={`Send the freight where it pays best. The ${short(contract.trunk)} will take none of this road's cars for ${EMBARGO_MONTHS / 12} years.`} onClick={() => act({ type: 'breakContract', road: railroad })}>Break it</button>}
        </>
      )}
      {offers.length > 0 && (
        <>
          <h3 data-tip="A trunk line offers the road a share of what it earns on every through car the road sends that way, for ten years. The other trunks will find it costly to take the road's freight.">Contracts offered</h3>
          <ul className="plain small">
            {offers.map((o) => {
              const why = contractProblem(game, railroad, o.trunk);
              return (
                <li key={o.trunk}>
                  <strong>{short(o.trunk)}</strong> {Math.round(o.share * 100)}% of its take <span className="quiet" data-tip="If all the through freight the road handed the trunk lines last month had gone this way, for a year">(about {formatDollars(o.share * 12 * Object.values(c.handed ?? {}).reduce((s, v) => s + v, 0))}/yr)</span>{' '}
                  <button className="link small" disabled={!!why} data-tip={why ?? 'Sign for ten years'} onClick={() => act({ type: 'answerContract', road: railroad, trunk: o.trunk, sign: true })}>Sign</button>{' '}
                  <button className="link small" data-tip="Turn it down" onClick={() => act({ type: 'answerContract', road: railroad, trunk: o.trunk, sign: false })}>Decline</button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {embargoes.map((e) => (
        <p key={e.trunk} className="small quiet" data-tip="The road broke its contract with this trunk line, which takes none of its cars.">Cut off by the {short(e.trunk)} until {yearOf(e.until)}.</p>
      ))}
    </div>
  );
}

/**
 * Gateway to Chicago: what the road earned on freight to and from the seaboard,
 * by the trunk line that carried it over the edge of the map. For the Traffic tab.
 */
export function ThroughTraffic({ network, game, railroad }: { network: Network; game: RailGameState; railroad: string }) {
  const c = game.companies[railroad];
  const rows = c ? throughOf(c).filter((r) => r.road !== railroad && r.year > 0) : [];
  if (!c || !rows.length) return null;
  const gross = trailing(c.results, 12).gross;
  const contract = game.trunks?.contracts.find((k) => k.road === railroad);
  return (
    <>
      <h3 data-tip="What this road earned on its own miles of freight and passengers going to or from the seaboard, by the trunk line that carried them over the edge of the map. A road that meets no trunk line has none.">Through Traffic by Connecting Trunk</h3>
      <div className="table-scroll sheet-scroll">
        <table className="sheet">
          <thead>
            <tr>
              <th scope="col">Trunk line</th>
              <th scope="col" className="num">Last month</th>
              <th scope="col" className="num">Last 12 months</th>
              <th scope="col" className="num" data-tip="Of the road's gross over the last twelve months">Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.road}>
                <td>{roadIn(network, r.road)?.short ?? r.road}{contract?.trunk === r.road && <span className="quiet small"> (contract)</span>}</td>
                <td className="num">{formatDollars(r.month)}</td>
                <td className="num">{formatDollars(r.year)}</td>
                <td className="num">{gross > 0 ? `${Math.round((r.year / gross) * 100)}%` : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
