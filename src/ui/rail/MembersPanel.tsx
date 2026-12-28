import { BLOCS, blocShares, rankedBlocs } from '../../sim/rail/blocs';
import { leanCount, leanWord, memberLean, membersOf, ROLE_TITLE } from '../../sim/rail/members';
import { houseOf, PARTIES } from '../../sim/rail/parties';
import type { RailGameState } from '../../sim/rail/railGame';

const TEMPER_TIP = {
  venal: 'Takes money and stays bought',
  ambitious: 'Goes where the public goes, and where his career goes',
  principled: 'Not for sale. Votes his mind and his district',
} as const;

const LEAN_TIP = { friendly: 'Leans toward the railroads', open: 'Could go either way', hostile: 'Leans against the railroads' } as const;

/** A house's voting blocs as one strip, widest first, like the party strip beside it. */
export function BlocStrip({ game, body }: { game: RailGameState; body: string }) {
  const r = rankedBlocs(blocShares(game, body)).filter(([, s]) => s >= 0.005);
  const house = houseOf(game, body);
  const of = house ? Object.values(house.seats).reduce((a, b) => a + b, 0) : 100;
  return (
    <span className="party-row">
      <span className="party-strip" role="img" aria-label={r.map(([b, s]) => `${Math.round(s * of)} ${BLOCS[b].plural}`).join(', ')}>
        {r.map(([b, s]) => (
          <span key={b} className="party-band" style={{ width: `${s * 100}%`, background: BLOCS[b].color }}
            data-tip={`About ${Math.round(s * of)} seats answer to the ${BLOCS[b].plural.toLowerCase()}. ${BLOCS[b].tip}`} />
        ))}
      </span>{' '}
      <span className="small" data-tip="The interests the members answer to between elections. Parties say how they were elected">{BLOCS[r[0]![0]].plural}</span>
    </span>
  );
}

/** The dozen members who matter in a house, with how each leans. Shown only for now. */
export function MembersList({ game, body }: { game: RailGameState; body: string }) {
  const list = membersOf(game, body);
  if (!list.length) return null;
  const count = leanCount(game, body);
  return (
    <>
      <h3 data-tip="The members whose names matter. Everyone else is counted by party and bloc">
        The Members <span className="quiet small">{count.friendly} friendly, {count.open} open, {count.hostile} hostile</span>
      </h3>
      <ul className="plain coming-list member-list">
        {list.map((m) => {
          const w = leanWord(memberLean(game, body, m));
          const p = PARTIES[m.party];
          return (
            <li key={m.id} className="member-row">
              <i className="member-party" style={{ background: p?.color ?? '#9a9a9a' }} data-tip={p?.name ?? m.party} />
              <strong data-tip={`${TEMPER_TIP[m.temper]}${m.home !== body ? `. Sits for ${m.home}` : ''}${m.since ? `, since ${m.since}` : ''}`}>{m.name}</strong>{' '}
              <span className="quiet small">{m.role === 'member' ? BLOCS[m.bloc].one : ROLE_TITLE[m.role]}</span>{' '}
              <span className={`small member-lean ${w}`} data-tip={`${LEAN_TIP[w]}. ${m.role === 'member' ? '' : `A ${BLOCS[m.bloc].one.toLowerCase()}. `}${m.temper[0]!.toUpperCase()}${m.temper.slice(1)}`}>{w}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
