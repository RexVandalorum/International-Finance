import { assignKey, DIGITS, keyOf, useHotkeys, type KeyTarget } from './hotkeys';

/** Which of the number keys, if any, calls this railroad's window or this view. */
export function KeyPicker({ target }: { target: KeyTarget }) {
  const all = useHotkeys();
  const mine = keyOf(all, target);
  return (
    <label className="small key-picker" data-tip="A number key along the top row that brings this up from anywhere">
      Key{' '}
      <select value={mine} onChange={(e) => assignKey(e.target.value || mine, e.target.value ? target : null)}>
        <option value="">None</option>
        {DIGITS.map((d) => <option key={d} value={d}>{d}{all[d] && d !== mine ? ' (in use)' : ''}</option>)}
      </select>
    </label>
  );
}
