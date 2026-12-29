import { BLOCS, blocShares, blocTip, rankedBlocs } from '../../sim/rail/blocs';
import { control, houseOf, PARTIES, ranked, type House } from '../../sim/rail/parties';
import type { RailGameState } from '../../sim/rail/railGame';
import { feelCauses, feelOf, feelWord } from '../../sim/rail/blocTimes';
import { PieChart } from './PieChart';

/** A house's seats by party, as a ring. */
export function HousePie({ house, title }: { house: House; title: string }) {
  const r = ranked(house.seats);
  const of = r.reduce((a, [, n]) => a + n, 0);
  const c = control(house);
  const lead = PARTIES[c.party];
  const slices = r.map(([k, n], i) => {
    const p = PARTIES[k];
    const black = i === 0 || k === 'R' ? house.black ?? 0 : 0;
    const ownBlack = black && (k === 'R' || (!r.some(([x]) => x === 'R') && i === 0)) ? Math.min(black, n) : 0;
    return { key: k, label: p?.name ?? k, value: n, color: p?.color ?? '#9a9a9a', tip: `${n} ${p?.name ?? k}${ownBlack ? `, ${ownBlack} of them Black` : ''}. ${p?.tip ?? ''}` };
  });
  return (
    <PieChart title={title} titleTip="Seats by party. More than half the seats carries a vote" slices={slices} label={slices.map((s) => `${s.value} ${s.label}`).join(', ')}
      center={<strong>{of}</strong>}
      caption={<span data-tip={c.plurality ? 'No party has half the seats, so the smaller parties decide' : `Since ${c.since}`}>{c.plurality ? 'No majority' : `${lead?.name ?? c.party} majority`}</span>} />
  );
}

/** The interests a house's members answer to, as a ring. Only where the house has blocs (hasBlocs). */
export function BlocPie({ game, body }: { game: RailGameState; body: string }) {
  const r = rankedBlocs(blocShares(game, body)).filter(([, s]) => s >= 0.005);
  const house = houseOf(game, body);
  const seats = house ? Object.values(house.seats).reduce((a, b) => a + b, 0) : 100;
  const why = feelCauses(game, body);
  const mood = (b: (typeof r)[number][0]) => {
    const w = feelWord(feelOf(game, body, b));
    const say = why[b].map(([t]) => t.charAt(0).toLowerCase() + t.slice(1)).join(' and ');
    return `They are ${w}.${say ? ` Just now ${say}.` : ''}`;
  };
  // The bloc in the worst temper, if any is out of sorts.
  const sore = r.map(([b]) => [b, feelOf(game, body, b)] as const).filter(([, f]) => f <= -0.15).sort((a, b) => a[1] - b[1])[0];
  const slices = r.map(([b, s]) => ({
    key: b, label: BLOCS[b].plural, value: Math.round(s * seats), color: BLOCS[b].color,
    tip: `About ${Math.round(s * seats)} ${Math.round(s * seats) === 1 ? 'seat answers' : 'seats answer'} to ${BLOCS[b].plural === 'Labor' ? '' : 'the '}${BLOCS[b].plural.toLowerCase()}. ${b === 'reform' || b === 'rail' ? '' : `${mood(b)} `}${blocTip(game, b)}`,
  }));
  return (
    <PieChart title="Voting Blocs" titleTip="The interests the members answer to between elections. Parties say how they were elected" slices={slices}
      label={slices.map((s) => `${s.value} ${s.label}`).join(', ')} center={<strong>{seats}</strong>}
      caption={sore ? <span data-tip={`${mood(sore[0])} An angry bloc leans against the railroads and sends more of its own at the next election`}>{BLOCS[sore[0]].plural} {feelWord(sore[1])}</span> : r[0] ? <span data-tip={blocTip(game, r[0][0])}>{BLOCS[r[0][0]].plural} the largest</span> : null} />
  );
}
