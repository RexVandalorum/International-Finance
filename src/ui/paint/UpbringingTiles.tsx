import { portraitTitle } from './PortraitPickerUi';

// Original painted thumbnails, bundled locally for the offline build.
const art = import.meta.glob<string>('./art/upbringing/*.webp', { eager: true, query: '?url', import: 'default' });
type Choice<T extends string> = { id: T; label: string; effects: string };
export function UpbringingTiles<T extends string>({ label, choices, value, onChange }: {
  label: string; choices: Choice<T>[]; value: T | ''; onChange: (value: T | '') => void;
}) {
  const selected = choices.find(c => c.id === value);
  return <div className="upbringing-choice-field">
    <div className="upbringing-choice-heading"><strong>{label}</strong><span className="small quiet">{selected ? portraitTitle(selected.label) : 'Not Chosen'}</span></div>
    <div className="upbringing-tiles" role="group" aria-label={label}>
      <button type="button" className="upbringing-tile upbringing-unset" aria-label={'Not Chosen: ' + label} title="Not Chosen — no upbringing effects"
        data-tip="Not Chosen — no upbringing effects" aria-pressed={!value} onClick={() => onChange('')}><span aria-hidden="true">∅</span></button>
      {choices.map(({ id, label: name, effects }) => {
        const title = portraitTitle(name), tip = title + '\n' + effects;
        return <button key={id} type="button" className="upbringing-tile" data-choice={id} aria-label={title} title={tip}
          data-tip={tip} aria-pressed={value === id} onClick={() => onChange(id)}>
          <img src={art['./art/upbringing/' + id + '.webp']} alt="" />
        </button>;
      })}
    </div>
  </div>;
}
